# RomiTasks Multi-Family

## מערכת תגמול משימות לילדים - גרסת SaaS רב-משפחתית

A multi-family SaaS platform for managing children's chores and rewards with Robux currency. Each family gets their own isolated environment with customizable tasks, children, and settings.

![React](https://img.shields.io/badge/Frontend-React_18-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?logo=node.js)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?logo=sqlite)
![Tailwind](https://img.shields.io/badge/Styling-Tailwind_CSS-38B2AC?logo=tailwind-css)
![Hebrew](https://img.shields.io/badge/Language-Hebrew_RTL-blue)

---

## Features

### For Children
- Daily task list with status tracking (complete/partial/pending)
- Balance tracking (available + bonus bank)
- Streak system for consecutive days
- 9 unlockable achievements
- Withdrawal requests (Robux or cash conversion)
- Theme customization (Roblox/Fortnite/Minecraft)
- PIN-protected account

### For Parents
- Task approval workflow (approve/reject/partial)
- Withdrawal management with completion tracking
- Weekly/monthly reports with charts
- Family settings management
- Bonus giving for special occasions
- Holiday/vacation period configuration
- Child theme control and locking
- Multi-child support

### For Admins
- System statistics dashboard
- Family management (search/view/delete)
- User PIN reset capability
- System-wide withdrawal monitoring
- Activity logging

### Theme System
| Theme | Primary | Success | Background |
|-------|---------|---------|------------|
| Roblox (default) | `#0066FF` | `#00D26A` | `#1A1A1A` |
| Fortnite | `#00D4FF` | `#00FF87` | `#0F1923` |
| Minecraft | `#5D9C59` | `#7CFC00` | `#2D2D2D` |

Parents can lock a child's theme to prevent changes.

---

## Quick Start

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Clone/extract the project
cd /opt/romi-tasks-multi

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install

# Build the client
npm run build

# Start with pm2
cd ../server
pm2 start index.js --name romi-multi-server
pm2 save
```

### Default Credentials

**Admin Panel:**
- URL: `/admin`
- Username: `admin`
- PIN: `123456`

**Family Registration:**
1. Go to the login page
2. Click "Create Family"
3. Enter family name, parent name, and PIN
4. Receive your 6-character family code
5. Share the code with family members

---

## Architecture

### Directory Structure
```
/opt/romi-tasks-multi/
├── client/
│   ├── src/
│   │   ├── App.jsx              # Main router
│   │   ├── main.jsx             # Entry point
│   │   ├── index.css            # Global styles + CSS variables
│   │   ├── themes.js            # Theme configurations
│   │   ├── components/
│   │   │   ├── Layout.jsx       # Header + nav + theme selector
│   │   │   └── LoadingScreen.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx  # Family + user auth
│   │   │   ├── ThemeContext.jsx # Theme management
│   │   │   └── AdminContext.jsx # Admin auth
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── child/           # Child pages (5)
│   │   │   ├── parent/          # Parent pages (5)
│   │   │   └── admin/           # Admin pages (2)
│   │   └── utils/
│   │       └── api.js           # API client
│   └── vite.config.js
├── server/
│   ├── index.js                 # Express API (50+ endpoints)
│   ├── db.js                    # SQLite schema + init
│   └── israeliCalendar.js       # Hebrew calendar utilities
├── database/
│   └── romi-multi.db            # SQLite database
└── docs/
    ├── TUTORIAL-PARENT.md       # Parent guide (Hebrew)
    ├── TUTORIAL-CHILD.md        # Child guide (Hebrew)
    └── TUTORIAL-ADMIN.md        # Admin guide (Hebrew)
```

### Database Schema
All tables include `family_id` for multi-tenant isolation:

| Table | Purpose |
|-------|---------|
| `families` | Family accounts (name, code, currency) |
| `users` | Users with theme preferences |
| `tasks` | Task templates per family |
| `daily_tasks` | Task instances per day |
| `balance` | User balances (available, pending, bonus) |
| `withdrawals` | Withdrawal requests with status |
| `achievements` | Achievement definitions |
| `user_achievements` | Earned achievements |
| `streaks` | Streak tracking |
| `settings` | Per-family settings |
| `room_cleanup_levels` | Room cleanup options |
| `special_periods` | Holiday/vacation periods |
| `manual_bonuses` | Parent-given bonuses |
| `admins` | System administrators |
| `audit_log` | Activity logging |

### Multi-Tenancy
- Every API endpoint filters by `family_id`
- Family code required for login (6-char alphanumeric)
- Login flow: family_code → user_select → PIN verification
- Complete data isolation between families

---

## API Reference

### Public Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/families` | Register new family |
| GET | `/api/families/code/:code` | Validate family code |
| GET | `/api/families/:familyId/users` | Get users for login |

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | User login (returns theme) |
| PUT | `/api/users/:id/pin` | Change user PIN |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/date/:date` | Get tasks for date |
| PUT | `/api/tasks/:id/status` | Update task status |
| PUT | `/api/tasks/:id/approve` | Parent approves task |
| POST | `/api/tasks/approve-date` | Bulk approve |

### Balance & Withdrawals
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/balance/:userId` | Get balance/streak |
| POST | `/api/withdrawals` | Create withdrawal request |
| PUT | `/api/withdrawals/:id/approve` | Approve/reject |
| PUT | `/api/withdrawals/:id/complete` | Mark completed |

### Theme
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/:userId/theme` | Get user theme |
| PUT | `/api/users/:userId/theme` | Child changes theme |
| PUT | `/api/parent/child/:childId/theme` | Parent sets/locks |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/login` | Admin login |
| GET | `/api/admin/stats` | System statistics |
| GET | `/api/admin/families` | List all families |
| GET | `/api/admin/families/:id` | Family details |
| DELETE | `/api/admin/families/:id` | Delete family |
| PUT | `/api/admin/users/:id/reset-pin` | Reset user PIN |
| GET | `/api/admin/withdrawals` | All withdrawals |
| PUT | `/api/admin/change-pin` | Change admin PIN |

---

## Development

### Commands
```bash
# Check server status
pm2 status

# View server logs
pm2 logs romi-multi-server

# Restart server
pm2 restart romi-multi-server

# Rebuild client after changes
cd /opt/romi-tasks-multi/client && npm run build

# View recent logs
pm2 logs romi-multi-server --lines 50
```

### Environment
| Component | Port | Service |
|-----------|------|---------|
| API Server | 3001 | `pm2: romi-multi-server` |
| Database | - | `/opt/romi-tasks-multi/database/romi-multi.db` |

### Testing API
```bash
# Health check
curl http://localhost:3001/api/admin/stats

# Create test family
curl -X POST http://localhost:3001/api/families \
  -H "Content-Type: application/json" \
  -d '{"familyName":"Test","parentName":"Parent","parentPin":"1234"}'

# Admin login
curl -X POST http://localhost:3001/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","pin":"123456"}'
```

---

## Default Task Configuration

### Weekdays (Sun-Thu) - 10 tasks
1. Getting ready for school on time
2. After shower: towel + clothes to basket
3. Empty bag: food/containers + wrappers
4. Bag in designated spot
5. Shoes in place
6. Socks to laundry basket
7. Clean clothes to place
8. 5 minutes room pickup
9. Fold 10 items
10. Put folded items in closet

**Daily bonus:** +10 R$ (if all completed)

### Friday - 5 base tasks + Room cleanup
- 5 base tasks (subset of weekday)
- Room cleanup levels: Small (20) / Medium (30) / Large (40) R$
- **Bonus:** +10 R$

### Saturday - 3 tasks
- Reduced task set
- **Bonus:** +5 R$

---

## Achievements

| Achievement | Description | Icon |
|-------------|-------------|------|
| First Start | Complete first task | Star |
| Small Streak | 3 consecutive days | Fire |
| Perfect Week | 7 consecutive days | Star |
| Full Month | 30 consecutive days | Trophy |
| 100% Week | All tasks in a week | Medal |
| First Owner | First withdrawal | Coins |
| Thousand! | Earn 1000 R$ | Gamepad |
| Robux Monster | Earn 5000 R$ | Ghost |
| Legend | Earn 10000 R$ | Crown |

---

## Troubleshooting

### Server won't start
```bash
# Check if port is in use
lsof -i :3001

# Kill existing process
kill -9 <PID>

# Check pm2 status
pm2 status
pm2 logs romi-multi-server --err
```

### Database issues
```bash
# Backup current database
cp /opt/romi-tasks-multi/database/romi-multi.db /opt/romi-tasks-multi/database/romi-multi.db.bak

# Delete and recreate (WARNING: loses all data)
rm /opt/romi-tasks-multi/database/romi-multi.db
pm2 restart romi-multi-server
```

### Build issues
```bash
# Clear node_modules and reinstall
cd /opt/romi-tasks-multi/client
rm -rf node_modules
npm install
npm run build
```

### Browser issues
- Clear cache: `Ctrl+Shift+R`
- Check browser console for errors
- Verify API is running: `curl http://localhost:3001/api/admin/stats`

---

## Backup

### Database location
```
/opt/romi-tasks-multi/database/romi-multi.db
```

### Recommended backup
```bash
# Daily backup script
cp /opt/romi-tasks-multi/database/romi-multi.db \
   /backup/romi-multi-$(date +%Y%m%d).db
```

---

## Documentation

- [Parent Tutorial (Hebrew)](docs/TUTORIAL-PARENT.md)
- [Child Tutorial (Hebrew)](docs/TUTORIAL-CHILD.md)
- [Admin Tutorial (Hebrew)](docs/TUTORIAL-ADMIN.md)

---

## License

Private use only.

---

Built with love for family task management.
