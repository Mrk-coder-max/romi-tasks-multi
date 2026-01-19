#!/bin/bash
# RomiTasks Backup Script
# Backs up database and config files

set -e

BACKUP_DIR="/var/backups/romi-tasks"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="romi-tasks_${TIMESTAMP}"
RETENTION_DAYS=14

# Create timestamped backup directory
mkdir -p "${BACKUP_DIR}/${BACKUP_NAME}"

# Backup SQLite database (using .backup for consistency)
sqlite3 /opt/romi-tasks/database/romi.db ".backup '${BACKUP_DIR}/${BACKUP_NAME}/romi.db'"

# Backup config files
cp /etc/nginx/sites-available/romi-tasks "${BACKUP_DIR}/${BACKUP_NAME}/nginx-romi-tasks.conf"
cp /etc/nginx/.htpasswd "${BACKUP_DIR}/${BACKUP_NAME}/htpasswd"
cp /etc/systemd/system/romi-tasks.service "${BACKUP_DIR}/${BACKUP_NAME}/romi-tasks.service"

# Create compressed archive
tar -czf "${BACKUP_DIR}/${BACKUP_NAME}.tar.gz" -C "${BACKUP_DIR}" "${BACKUP_NAME}"

# Remove uncompressed backup directory
rm -rf "${BACKUP_DIR}/${BACKUP_NAME}"

# Delete backups older than retention period
find "${BACKUP_DIR}" -name "romi-tasks_*.tar.gz" -type f -mtime +${RETENTION_DAYS} -delete

echo "Backup completed: ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"
