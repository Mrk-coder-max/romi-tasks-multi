# RomiTasks Multi-Family - Project Documentation

## Overview
Multi-family SaaS version of RomiTasks. Each family gets their own isolated environment with customizable tasks, children, and settings. Includes admin panel for system management and theme personalization.

## Tech Stack
- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Express.js
- **Database:** SQLite (better-sqlite3) - single DB with family_id isolation
- **Auth:** Family code + PIN-based authentication
- **Admin:** Separate admin authentication system
- **Themes:** Roblox/Fortnite/Minecraft visual themes
- **Language:** Hebrew (RTL)

## Development Environment
| Component | Port | Service |
|-----------|------|---------|
| API Server | 3001 | `pm2: romi-multi-server` |
| Database | - | `/opt/romi-tasks-multi/database/romi-multi.db` |

### Commands
```bash
# Restart server
pm2 restart romi-multi-server

# View logs
pm2 logs romi-multi-server

# Rebuild client after frontend changes
cd /opt/romi-tasks-multi/client && npm run build

# Check server status
pm2 status
```

## Directory Structure
```
/opt/romi-tasks-multi/
├── client/
│   ├── src/
│   │   ├── App.jsx              # Main router with protected routes
│   │   ├── main.jsx             # Entry with providers
│   │   ├── index.css            # Styles + CSS variables
│   │   ├── themes.js            # Theme configurations
│   │   ├── components/
│   │   │   ├── Layout.jsx       # Header + nav + theme selector
│   │   │   └── LoadingScreen.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx  # Family + user auth state
│   │   │   ├── ThemeContext.jsx # Theme management
│   │   │   └── AdminContext.jsx # Admin auth state
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx    # Family login flow
│   │   │   ├── child/           # Child user pages
│   │   │   │   ├── ChildHome.jsx
│   │   │   │   ├── ChildTasks.jsx
│   │   │   │   ├── ChildHistory.jsx
│   │   │   │   ├── ChildAchievements.jsx
│   │   │   │   └── ChildWithdraw.jsx
│   │   │   ├── parent/          # Parent user pages
│   │   │   │   ├── ParentHome.jsx
│   │   │   │   ├── ParentApprove.jsx
│   │   │   │   ├── ParentWithdrawals.jsx
│   │   │   │   ├── ParentReports.jsx
│   │   │   │   └── ParentSettings.jsx
│   │   │   └── admin/           # Admin panel
│   │   │       ├── AdminLogin.jsx
│   │   │       └── AdminDashboard.jsx
│   │   └── utils/
│   │       └── api.js           # API client
│   └── vite.config.js
├── server/
│   ├── index.js                 # API endpoints
│   ├── db.js                    # Multi-tenant schema
│   └── israeliCalendar.js       # Hebrew calendar
└── database/
    └── romi-multi.db            # SQLite database
```

## Theme System

### Available Themes
| Theme | Primary | Success | Background |
|-------|---------|---------|------------|
| Roblox (default) | `#0066FF` | `#00D26A` | `#1A1A1A` |
| Fortnite | `#00D4FF` | `#00FF87` | `#0F1923` |
| Minecraft | `#5D9C59` | `#7CFC00` | `#2D2D2D` |

### Theme Features
- Child can select theme (if not locked by parent)
- Parent can view/change/lock child's theme
- CSS variables applied dynamically
- Theme persists in database per user

### Theme Database Columns (users table)
- `theme` - TEXT, default 'roblox'
- `theme_locked` - INTEGER, default 0

## Multi-Tenancy Architecture

### Database Schema
All tables include `family_id` for isolation:
- `families` - Family accounts (name, code, currency_name, currency_icon)
- `users` - Users with theme preferences (family_id, name, pin_hash, role, theme, theme_locked)
- `tasks` - Task templates per family
- `daily_tasks` - Task instances per day
- `balance` - User balances (available, pending, bonus_bank)
- `withdrawals` - Withdrawal requests with status workflow
- `achievements` - Global achievement definitions
- `user_achievements` - Earned achievements per user
- `streaks` - Streak tracking per user
- `settings` - Per-family settings
- `room_cleanup_levels` - Room cleanup options per family
- `special_periods` - Holiday/vacation periods
- `manual_bonuses` - Parent-given bonuses
- `admins` - System administrators (separate from family users)
- `audit_log` - Activity logging

### Family Isolation
- Every API endpoint filters by `family_id`
- Family code required for login (6-char alphanumeric)
- Users authenticate with: family_code → user_select → PIN

## Admin Panel

### Access
- URL: `/admin`
- Default credentials: `admin` / `123456`

### Features
- System statistics (families, users, recent signups)
- Family management (list, search, details, delete)
- User PIN reset (any user in system)
- Withdrawals overview with status filters
- Admin PIN change

### Admin Database Table
- `admins` - id, username, pin_hash, created_at

## API Endpoints

### Public
- `POST /api/families` - Register new family
- `GET /api/families/code/:code` - Validate family code
- `GET /api/families/:familyId/users` - Get users for login

### Authentication
- `POST /api/auth/login` - Login (returns user with theme)
- `PUT /api/users/:id/pin` - Change PIN

### Tasks
- `GET /api/tasks/date/:date` - Get tasks for date
- `PUT /api/tasks/:id/status` - Update task status
- `PUT /api/tasks/:id/approve` - Parent approves task
- `POST /api/tasks/approve-date` - Bulk approve

### Balance & Withdrawals
- `GET /api/balance/:userId` - Get balance/streak
- `POST /api/withdrawals` - Create withdrawal request
- `PUT /api/withdrawals/:id/approve` - Approve/reject
- `PUT /api/withdrawals/:id/complete` - Mark completed

### Theme Management
- `GET /api/users/:userId/theme` - Get user theme
- `PUT /api/users/:userId/theme` - Child changes theme
- `PUT /api/parent/child/:childId/theme` - Parent sets/locks theme
- `GET /api/family/children/themes` - Get children themes

### Admin
- `POST /api/admin/login` - Admin login
- `GET /api/admin/stats` - System statistics
- `GET /api/admin/families` - List all families
- `GET /api/admin/families/:id` - Family details
- `DELETE /api/admin/families/:id` - Delete family (cascade)
- `PUT /api/admin/users/:id/reset-pin` - Reset user PIN
- `GET /api/admin/withdrawals` - All withdrawals with filters
- `PUT /api/admin/change-pin` - Change admin PIN

## Routes

### Child Routes
- `/` - Home (balance, streak, today's progress)
- `/tasks` - Daily task management
- `/history` - Weekly history
- `/achievements` - Achievement gallery
- `/withdraw` - Withdrawal requests

### Parent Routes
- `/` - Home (children overview)
- `/approve` - Approve child tasks
- `/withdrawals` - Manage withdrawals
- `/reports` - Weekly/monthly reports
- `/settings` - Family settings, users, themes

### Admin Routes
- `/admin` - Admin login
- `/admin/dashboard` - Admin panel

## Default Data per Family
When a family registers:
- 10 weekday tasks, 5 Friday tasks, 3 Saturday tasks
- 3 room cleanup levels (small/medium/large)
- Default settings (weekly_cap: 250, daily_bonus: 10/5)
- 9 achievement definitions

## Testing
```bash
# Test API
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
