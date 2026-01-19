# 🎮 RomiTasks - התקנה על LXC

מדריך מפורט להתקנת RomiTasks על LXC container ב-Proxmox.

---

## 📋 דרישות

### Proxmox
- Proxmox VE 7.x / 8.x
- Storage זמין (לפחות 4GB)
- Network bridge מוגדר

### LXC Container
- **Template:** Ubuntu 24.04 או Debian 12
- **CPU:** 1-2 cores
- **RAM:** 512MB-1GB
- **Disk:** 4GB+
- **Network:** DHCP או Static IP

---

## 🚀 התקנה צעד אחר צעד

### שלב 1: יצירת LXC ב-Proxmox

```bash
# ב-Proxmox Shell (או GUI)
pct create 200 local:vztmpl/ubuntu-24.04-standard_24.04-2_amd64.tar.zst \
  --hostname romi-tasks \
  --cores 2 \
  --memory 1024 \
  --swap 512 \
  --rootfs local-lvm:4 \
  --net0 name=eth0,bridge=vmbr0,ip=dhcp \
  --unprivileged 1 \
  --features nesting=1 \
  --start 1
```

או דרך ה-GUI:
1. Create CT
2. בחר Ubuntu 24.04
3. הגדר hostname: `romi-tasks`
4. Resources: 2 cores, 1GB RAM, 4GB disk
5. Network: DHCP
6. Start after creation ✓

### שלב 2: כניסה ל-Container

```bash
# מ-Proxmox
pct enter 200

# או SSH
ssh root@<container-ip>
```

### שלב 3: העלאת הקבצים

**אפשרות א - SCP:**
```bash
# מהמחשב שלך
scp romi-tasks.zip root@<container-ip>:/opt/
```

**אפשרות ב - מ-Proxmox host:**
```bash
# ב-Proxmox host
pct push 200 /path/to/romi-tasks.zip /opt/romi-tasks.zip
```

### שלב 4: התקנה

```bash
# ב-Container
cd /opt
unzip romi-tasks.zip
cd romi-tasks/scripts

# הפוך לניתן להרצה
chmod +x *.sh

# הרץ setup
./setup-lxc.sh
```

### שלב 5: התקנת האפליקציה

```bash
cd /opt/romi-tasks/scripts
./install-app.sh
```

### שלב 6: הגדרת Service

```bash
# עם domain/hostname
./setup-service.sh romi.local

# או עם IP
./setup-service.sh 192.168.1.100
```

### שלב 7 (אופציונלי): Cloudflare Tunnel

```bash
./setup-cloudflare.sh

# הרץ tunnel
cloudflared tunnel --url http://localhost:80
```

---

## 🔧 הגדרות רשת

### גישה מקומית בלבד
אם ה-Container ברשת הפנימית, פשוט גשו לכתובת ה-IP:
```
http://192.168.1.X
```

### גישה עם DNS מקומי
הוסיפו ל-Pi-hole / AdGuard / Router:
```
romi.local -> 192.168.1.X
```

### גישה מבחוץ (Cloudflare Tunnel)
```bash
# הגדרה חד-פעמית
cloudflared tunnel login
cloudflared tunnel create romi-tasks
cloudflared tunnel route dns romi-tasks romi.yourdomain.com

# הרצה
cloudflared tunnel run romi-tasks
```

---

## 📁 מבנה קבצים בשרת

```
/opt/romi-tasks/
├── romi-tasks/
│   ├── server/
│   │   ├── index.js
│   │   └── db.js
│   ├── client/
│   │   ├── dist/          # Built React app
│   │   └── src/
│   ├── database/
│   │   └── romi.db        # SQLite database
│   └── scripts/
├── backups/               # Database backups
└── romi-tasks.zip         # Original archive
```

---

## 🔄 ניהול השירות

```bash
# סטטוס
systemctl status romi-tasks

# הפעלה מחדש
systemctl restart romi-tasks

# עצירה
systemctl stop romi-tasks

# לוגים
journalctl -u romi-tasks -f

# לוגים של nginx
tail -f /var/log/nginx/error.log
```

---

## 💾 גיבויים

### גיבוי ידני
```bash
/opt/romi-tasks/scripts/backup-db.sh
```

### גיבוי אוטומטי (cron)
```bash
# פתח crontab
crontab -e

# הוסף שורה (גיבוי יומי ב-03:00)
0 3 * * * /opt/romi-tasks/scripts/backup-db.sh >> /var/log/romi-backup.log 2>&1
```

### שחזור מגיבוי
```bash
# עצור את השירות
systemctl stop romi-tasks

# שחזר
gunzip -c /opt/romi-tasks/backups/romi_YYYYMMDD_HHMMSS.db.gz > /opt/romi-tasks/romi-tasks/database/romi.db

# הפעל מחדש
systemctl start romi-tasks
```

---

## 🐛 פתרון בעיות

### האפליקציה לא עולה
```bash
# בדוק לוגים
journalctl -u romi-tasks -n 50

# בדוק שהפורט פנוי
ss -tlnp | grep 3001

# בדוק הרשאות
ls -la /opt/romi-tasks/romi-tasks/database/
```

### בעיות בגישה מהדפדפן
```bash
# בדוק nginx
nginx -t
systemctl status nginx

# בדוק firewall
ufw status
```

### איפוס מלא
```bash
# עצור הכל
systemctl stop romi-tasks nginx

# מחק database (יאבדו כל הנתונים!)
rm /opt/romi-tasks/romi-tasks/database/romi.db

# הפעל מחדש (יווצר DB חדש)
systemctl start romi-tasks nginx
```

---

## 🔐 אבטחה

### החלפת קודי PIN
כרגע צריך לעשות ישירות ב-database:
```bash
sqlite3 /opt/romi-tasks/romi-tasks/database/romi.db

-- צפה במשתמשים
SELECT id, name, role FROM users;

-- החלף PIN (צריך hash של bcrypt)
-- מומלץ לעשות דרך ה-API או להוסיף endpoint
```

### הגבלת גישה
```bash
# רק מהרשת המקומית
ufw allow from 192.168.1.0/24 to any port 80
ufw deny 80
```

---

## 📱 התקנת PWA על הטלפון של רומי

1. פתח את האתר ב-Chrome (Android) או Safari (iOS)
2. לחץ על ⋮ (תפריט) → "Add to Home screen"
3. האפליקציה תופיע כאייקון

---

## 📞 תמיכה

- לוגים: `journalctl -u romi-tasks -f`
- Database: `/opt/romi-tasks/romi-tasks/database/romi.db`
- Config: `/etc/nginx/sites-available/romi-tasks`
