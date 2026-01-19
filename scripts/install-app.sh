#!/bin/bash

#############################################
# RomiTasks - App Installation Script
# Run this after setup-lxc.sh
#############################################

set -e

APP_DIR="/opt/romi-tasks"
APP_USER="romi"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

cd $APP_DIR

#############################################
# 1. Extract if needed
#############################################
if [ -f "romi-tasks.zip" ] && [ ! -d "romi-tasks" ]; then
    echo -e "${YELLOW}[1/5] Extracting files...${NC}"
    unzip romi-tasks.zip
fi

cd $APP_DIR/romi-tasks

#############################################
# 2. Install Server Dependencies
#############################################
echo -e "${YELLOW}[2/5] Installing server dependencies...${NC}"
cd server
npm install
cd ..

#############################################
# 3. Install Client Dependencies & Build
#############################################
echo -e "${YELLOW}[3/5] Installing client dependencies...${NC}"
cd client
npm install

echo -e "${YELLOW}[4/5] Building client for production...${NC}"
npm run build
cd ..

#############################################
# 5. Set Permissions
#############################################
echo -e "${YELLOW}[5/5] Setting permissions...${NC}"
chown -R $APP_USER:$APP_USER $APP_DIR

#############################################
# Done!
#############################################
echo ""
echo -e "${GREEN}✅ App installed!${NC}"
echo ""
echo "Next steps:"
echo "1. Run: ./start-app.sh"
echo "2. Or setup as service: ./setup-service.sh"
echo ""
