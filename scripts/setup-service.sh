#!/bin/bash

#############################################
# RomiTasks - Service Setup Script
# Creates systemd service + nginx config
#############################################

set -e

APP_DIR="/opt/romi-tasks/romi-tasks"
APP_USER="romi"
DOMAIN="${1:-romi.local}"  # Pass domain as argument or use default

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

#############################################
# 1. Create Systemd Service for API
#############################################
echo -e "${YELLOW}[1/4] Creating systemd service...${NC}"

cat > /etc/systemd/system/romi-tasks.service << EOF
[Unit]
Description=RomiTasks API Server
After=network.target

[Service]
Type=simple
User=$APP_USER
WorkingDirectory=$APP_DIR/server
ExecStart=/usr/bin/node index.js
Restart=on-failure
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=romi-tasks
Environment=NODE_ENV=production
Environment=PORT=3001

[Install]
WantedBy=multi-user.target
EOF

#############################################
# 2. Create Nginx Config
#############################################
echo -e "${YELLOW}[2/4] Creating nginx config...${NC}"

cat > /etc/nginx/sites-available/romi-tasks << EOF
server {
    listen 80;
    server_name $DOMAIN;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    
    # Serve static files (built React app)
    root $APP_DIR/client/dist;
    index index.html;
    
    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
    
    # API proxy
    location /api {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_cache_bypass \$http_upgrade;
    }
    
    # React Router - serve index.html for all routes
    location / {
        try_files \$uri \$uri/ /index.html;
    }
    
    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# Enable site
ln -sf /etc/nginx/sites-available/romi-tasks /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test nginx config
nginx -t

#############################################
# 3. Enable and Start Services
#############################################
echo -e "${YELLOW}[3/4] Starting services...${NC}"

systemctl daemon-reload
systemctl enable romi-tasks
systemctl start romi-tasks
systemctl restart nginx

#############################################
# 4. Show Status
#############################################
echo -e "${YELLOW}[4/4] Checking status...${NC}"

sleep 2

echo ""
echo "API Status:"
systemctl status romi-tasks --no-pager -l | head -15

echo ""
echo "Nginx Status:"
systemctl status nginx --no-pager -l | head -10

#############################################
# Done!
#############################################
echo ""
echo -e "${GREEN}✅ Services configured!${NC}"
echo ""
echo "Access the app at: http://$DOMAIN"
echo ""
echo "Useful commands:"
echo "  systemctl status romi-tasks   # Check API status"
echo "  systemctl restart romi-tasks  # Restart API"
echo "  journalctl -u romi-tasks -f   # View API logs"
echo ""
