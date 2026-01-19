#!/bin/bash

#############################################
# RomiTasks - LXC Setup Script
# Ubuntu 24.04 / Debian 12
#############################################

set -e

echo "🎮 RomiTasks LXC Setup"
echo "======================"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_USER="romi"
APP_DIR="/opt/romi-tasks"
NODE_VERSION="20"

#############################################
# 1. System Update
#############################################
echo -e "${YELLOW}[1/7] Updating system...${NC}"
apt update && apt upgrade -y

#############################################
# 2. Install Dependencies
#############################################
echo -e "${YELLOW}[2/7] Installing dependencies...${NC}"
apt install -y \
    curl \
    wget \
    git \
    unzip \
    build-essential \
    python3 \
    sqlite3 \
    nginx \
    certbot \
    python3-certbot-nginx

#############################################
# 3. Install Node.js
#############################################
echo -e "${YELLOW}[3/7] Installing Node.js ${NODE_VERSION}...${NC}"
curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
apt install -y nodejs

echo "Node version: $(node -v)"
echo "NPM version: $(npm -v)"

#############################################
# 4. Create App User
#############################################
echo -e "${YELLOW}[4/7] Creating app user...${NC}"
if id "$APP_USER" &>/dev/null; then
    echo "User $APP_USER already exists"
else
    useradd -m -s /bin/bash $APP_USER
    echo "User $APP_USER created"
fi

#############################################
# 5. Create Directory Structure
#############################################
echo -e "${YELLOW}[5/7] Creating directories...${NC}"
mkdir -p $APP_DIR
mkdir -p $APP_DIR/database
mkdir -p /var/log/romi-tasks

chown -R $APP_USER:$APP_USER $APP_DIR
chown -R $APP_USER:$APP_USER /var/log/romi-tasks

#############################################
# 6. Install PM2 (Process Manager)
#############################################
echo -e "${YELLOW}[6/7] Installing PM2...${NC}"
npm install -g pm2

#############################################
# 7. Setup Firewall (if ufw installed)
#############################################
echo -e "${YELLOW}[7/7] Configuring firewall...${NC}"
if command -v ufw &> /dev/null; then
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 3000/tcp
    ufw allow 3001/tcp
    echo "Firewall configured"
else
    echo "UFW not installed, skipping firewall setup"
fi

#############################################
# Done!
#############################################
echo ""
echo -e "${GREEN}✅ System ready!${NC}"
echo ""
echo "Next steps:"
echo "1. Upload romi-tasks.zip to $APP_DIR"
echo "2. Run: cd $APP_DIR && unzip romi-tasks.zip"
echo "3. Run: ./install-app.sh"
echo ""
