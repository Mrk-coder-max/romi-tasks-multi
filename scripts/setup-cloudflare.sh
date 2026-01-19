#!/bin/bash

#############################################
# RomiTasks - Cloudflare Tunnel Setup
# For external access without port forwarding
#############################################

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

#############################################
# 1. Install Cloudflared
#############################################
echo -e "${YELLOW}[1/3] Installing cloudflared...${NC}"

# Detect architecture
ARCH=$(dpkg --print-architecture)
if [ "$ARCH" = "amd64" ]; then
    CLOUDFLARED_URL="https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb"
elif [ "$ARCH" = "arm64" ]; then
    CLOUDFLARED_URL="https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64.deb"
else
    echo "Unsupported architecture: $ARCH"
    exit 1
fi

wget -O /tmp/cloudflared.deb $CLOUDFLARED_URL
dpkg -i /tmp/cloudflared.deb
rm /tmp/cloudflared.deb

echo "Cloudflared version: $(cloudflared --version)"

#############################################
# 2. Create Quick Tunnel Service (Optional)
#############################################
echo -e "${YELLOW}[2/3] Creating tunnel service...${NC}"

cat > /etc/systemd/system/cloudflare-tunnel.service << EOF
[Unit]
Description=Cloudflare Tunnel for RomiTasks
After=network.target romi-tasks.service

[Service]
Type=simple
ExecStart=/usr/bin/cloudflared tunnel --url http://localhost:80
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

#############################################
# 3. Instructions
#############################################
echo ""
echo -e "${GREEN}✅ Cloudflared installed!${NC}"
echo ""
echo "Option 1 - Quick Tunnel (temporary URL):"
echo "  cloudflared tunnel --url http://localhost:80"
echo ""
echo "Option 2 - Named Tunnel (permanent URL):"
echo "  1. Login: cloudflared tunnel login"
echo "  2. Create: cloudflared tunnel create romi-tasks"
echo "  3. Configure DNS in Cloudflare dashboard"
echo "  4. Run: cloudflared tunnel run romi-tasks"
echo ""
echo "Option 3 - Auto-start service:"
echo "  systemctl enable cloudflare-tunnel"
echo "  systemctl start cloudflare-tunnel"
echo ""
