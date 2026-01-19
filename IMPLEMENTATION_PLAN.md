# Multi-Family Implementation Plan

## Phase 1: Database Schema (Multi-Tenancy)

### 1.1 New Tables
- `families` - Family accounts with unique codes

### 1.2 Modified Tables (add family_id)
- `users` - Add family_id FK
- `tasks` - Add family_id FK (task templates per family)
- `room_cleanup_levels` - Add family_id FK
- `settings` - Add family_id FK (per-family settings)
- `daily_tasks` - Inherits family via task_id
- `balance` - Inherits family via user_id
- `withdrawals` - Inherits family via user_id
- `manual_bonuses` - Inherits family via user_id
- `special_periods` - Add family_id FK
- `streaks` - Inherits family via user_id
- `user_achievements` - Inherits family via user_id

### 1.3 Global Tables (no family_id)
- `achievements` - Same achievements for all families

---

## Phase 2: API Endpoints

### 2.1 New Endpoints (Public)
- `POST /api/families` - Register new family
- `GET /api/families/code/:code` - Validate family code
- `GET /api/families/:familyId/users` - Get users for login screen

### 2.2 Modified Auth
- `POST /api/auth/login` - Add familyId to request/response
- `GET /api/users` - Filter by family_id

### 2.3 All Other Endpoints
- Add family_id filtering to all queries
- Pass family_id from request body or derive from user

---

## Phase 3: Frontend Auth Flow

### 3.1 New Pages
- `FamilyLogin.jsx` - Enter family code
- `FamilyRegister.jsx` - Create new family
- `FamilySetup.jsx` - Add first parent + children

### 3.2 Modified Components
- `AuthContext.jsx` - Store family + user
- `api.js` - Include family_id in requests

---

## Phase 4: Default Data Per Family

When family registers:
1. Create family record with unique 6-char code
2. Create first parent user
3. Copy default tasks, room levels, settings
4. Initialize balance, streaks tables

---

## Execution Order

1. Stop services
2. Delete old database
3. Update db.js with new schema
4. Update index.js with new endpoints
5. Update frontend auth
6. Rebuild and test
7. Iterate on UI
