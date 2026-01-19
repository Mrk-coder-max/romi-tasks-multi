#!/bin/bash

#############################################
# RomiTasks - Database Backup Script
# Run daily via cron
#############################################

APP_DIR="/opt/romi-tasks/romi-tasks"
BACKUP_DIR="/opt/romi-tasks/backups"
DB_FILE="$APP_DIR/database/romi.db"
KEEP_DAYS=30

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup filename with date
BACKUP_FILE="$BACKUP_DIR/romi_$(date +%Y%m%d_%H%M%S).db"

# Create backup using sqlite3 backup command (safe for live db)
if [ -f "$DB_FILE" ]; then
    sqlite3 "$DB_FILE" ".backup '$BACKUP_FILE'"
    
    # Compress
    gzip "$BACKUP_FILE"
    
    echo "Backup created: ${BACKUP_FILE}.gz"
    
    # Delete old backups
    find $BACKUP_DIR -name "romi_*.db.gz" -mtime +$KEEP_DAYS -delete
    echo "Old backups cleaned (keeping last $KEEP_DAYS days)"
else
    echo "Error: Database file not found at $DB_FILE"
    exit 1
fi

# Show backup stats
echo ""
echo "Current backups:"
ls -lh $BACKUP_DIR/*.gz 2>/dev/null | tail -5
echo ""
echo "Total backup size: $(du -sh $BACKUP_DIR | cut -f1)"
