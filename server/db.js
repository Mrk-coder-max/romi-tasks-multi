import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, '../database/romi-multi.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables with multi-tenancy support
db.exec(`
  -- Families table (new for multi-tenancy)
  CREATE TABLE IF NOT EXISTS families (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    currency_name TEXT DEFAULT 'R$',
    currency_icon TEXT DEFAULT '🎮',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Users table (with family_id)
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    pin_hash TEXT NOT NULL,
    role TEXT CHECK(role IN ('child', 'parent')) NOT NULL,
    avatar TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (family_id) REFERENCES families(id)
  );

  -- Task templates (per family)
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    base_value INTEGER NOT NULL DEFAULT 4,
    partial_value INTEGER NOT NULL DEFAULT 2,
    day_type TEXT CHECK(day_type IN ('weekday', 'friday', 'saturday')) NOT NULL,
    category TEXT CHECK(category IN ('daily', 'room_cleanup', 'special')) DEFAULT 'daily',
    is_graduated INTEGER DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (family_id) REFERENCES families(id)
  );

  -- Room cleanup options (per family)
  CREATE TABLE IF NOT EXISTS room_cleanup_levels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id INTEGER NOT NULL,
    level TEXT CHECK(level IN ('small', 'medium', 'large')) NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    value INTEGER NOT NULL,
    sort_order INTEGER DEFAULT 0,
    FOREIGN KEY (family_id) REFERENCES families(id),
    UNIQUE(family_id, level)
  );

  -- Daily task instances (linked to task which has family_id)
  CREATE TABLE IF NOT EXISTS daily_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    date DATE NOT NULL,
    status TEXT CHECK(status IN ('pending', 'partial', 'complete', 'skipped')) DEFAULT 'pending',
    earned_value INTEGER DEFAULT 0,
    completed_at DATETIME,
    approved_by INTEGER,
    approved_at DATETIME,
    notes TEXT,
    FOREIGN KEY (task_id) REFERENCES tasks(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id),
    UNIQUE(task_id, user_id, date)
  );

  -- Balance tracking (per user, user has family)
  CREATE TABLE IF NOT EXISTS balance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    available INTEGER DEFAULT 0,
    pending INTEGER DEFAULT 0,
    bonus_bank INTEGER DEFAULT 0,
    total_earned_all_time INTEGER DEFAULT 0,
    total_withdrawn_robux INTEGER DEFAULT 0,
    total_withdrawn_cash INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- Withdrawal requests
  CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT CHECK(type IN ('robux', 'cash')) NOT NULL,
    amount_robux INTEGER NOT NULL,
    amount_cash REAL,
    source TEXT CHECK(source IN ('available', 'bonus_bank')) NOT NULL,
    status TEXT CHECK(status IN ('pending', 'approved', 'rejected', 'completed')) DEFAULT 'pending',
    requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_by INTEGER,
    approved_at DATETIME,
    completed_at DATETIME,
    notes TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
  );

  -- Manual bonuses from parents
  CREATE TABLE IF NOT EXISTS manual_bonuses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    reason TEXT,
    given_by INTEGER NOT NULL,
    given_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (given_by) REFERENCES users(id)
  );

  -- Special periods (per family)
  CREATE TABLE IF NOT EXISTS special_periods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    extra_budget INTEGER DEFAULT 250,
    created_by INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
  );

  -- Achievements (global - same for all families)
  CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    condition_type TEXT,
    condition_value INTEGER
  );

  -- User achievements
  CREATE TABLE IF NOT EXISTS user_achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    achievement_id INTEGER NOT NULL,
    earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (achievement_id) REFERENCES achievements(id),
    UNIQUE(user_id, achievement_id)
  );

  -- Streak tracking
  CREATE TABLE IF NOT EXISTS streaks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_completed_date DATE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- Settings (per family)
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id INTEGER NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (family_id) REFERENCES families(id),
    UNIQUE(family_id, key)
  );

  -- Audit log
  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    family_id INTEGER,
    user_id INTEGER,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id INTEGER,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (family_id) REFERENCES families(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- System admins (separate from family users)
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    pin_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed default admin if none exists
// IMPORTANT: Change DEFAULT_ADMIN_PIN environment variable in production!
const adminCount = db.prepare('SELECT COUNT(*) as count FROM admins').get();
if (adminCount.count === 0) {
  const defaultAdminPin = process.env.DEFAULT_ADMIN_PIN || '123456';
  const defaultPin = bcrypt.hashSync(defaultAdminPin, 10);
  db.prepare('INSERT INTO admins (username, pin_hash) VALUES (?, ?)').run('admin', defaultPin);
  console.log('Default admin created: username=admin, PIN=' + defaultAdminPin);
  if (defaultAdminPin === '123456') {
    console.log('⚠️  WARNING: Using default admin PIN. Set DEFAULT_ADMIN_PIN env var in production!');
  }
}

// Insert global achievements (same for all families)
const insertAchievement = db.prepare('INSERT OR IGNORE INTO achievements (code, title, description, icon, condition_type, condition_value) VALUES (?, ?, ?, ?, ?, ?)');
insertAchievement.run('first_task', 'התחלה!', 'השלמת משימה ראשונה', '🌟', 'tasks_completed', 1);
insertAchievement.run('streak_3', 'רצף קטן', '3 ימים רצופים', '🔥', 'streak', 3);
insertAchievement.run('streak_7', 'שבוע מושלם', '7 ימים רצופים', '⭐', 'streak', 7);
insertAchievement.run('streak_30', 'חודש מלא', '30 ימים רצופים', '🏆', 'streak', 30);
insertAchievement.run('week_100', 'שבוע 100%', 'השלמת שבוע מלא', '💯', 'perfect_week', 1);
insertAchievement.run('month_80', 'חודש 80%+', 'חודש עם 80% ומעלה', '📈', 'month_percent', 80);
insertAchievement.run('first_withdrawal', 'קניין', 'משיכה ראשונה', '💰', 'withdrawals', 1);
insertAchievement.run('robux_1000', 'אלף!', 'הרווחת 1000', '🎮', 'total_earned', 1000);
insertAchievement.run('robux_5000', 'מפלצת!', 'הרווחת 5000', '👾', 'total_earned', 5000);

// Generate unique 6-character family code
export function generateFamilyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Avoid confusing chars
  let code;
  do {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (db.prepare('SELECT id FROM families WHERE code = ?').get(code));
  return code;
}

// Create a new family with default data
export function createFamily(name, parentName, parentPin) {
  const code = generateFamilyCode();

  // Create family
  const familyResult = db.prepare(`
    INSERT INTO families (name, code) VALUES (?, ?)
  `).run(name, code);
  const familyId = familyResult.lastInsertRowid;

  // Create parent user
  const parentResult = db.prepare(`
    INSERT INTO users (family_id, name, pin_hash, role) VALUES (?, ?, ?, 'parent')
  `).run(familyId, parentName, bcrypt.hashSync(parentPin, 10));

  // Initialize default settings
  initializeSettings(familyId);

  // Initialize default tasks
  initializeTasks(familyId);

  // Initialize room cleanup levels
  initializeRoomCleanupLevels(familyId);

  return { familyId, familyCode: code, parentId: parentResult.lastInsertRowid };
}

// Add a child to a family
export function addChild(familyId, name, pin) {
  const result = db.prepare(`
    INSERT INTO users (family_id, name, pin_hash, role) VALUES (?, ?, ?, 'child')
  `).run(familyId, name, bcrypt.hashSync(pin, 10));

  const userId = result.lastInsertRowid;

  // Initialize balance and streak for child
  db.prepare('INSERT INTO balance (user_id) VALUES (?)').run(userId);
  db.prepare('INSERT INTO streaks (user_id) VALUES (?)').run(userId);

  return userId;
}

// Add another parent to a family
export function addParent(familyId, name, pin) {
  const result = db.prepare(`
    INSERT INTO users (family_id, name, pin_hash, role) VALUES (?, ?, ?, 'parent')
  `).run(familyId, name, bcrypt.hashSync(pin, 10));

  return result.lastInsertRowid;
}

// Initialize default settings for a family
function initializeSettings(familyId) {
  const insertSetting = db.prepare('INSERT INTO settings (family_id, key, value) VALUES (?, ?, ?)');
  insertSetting.run(familyId, 'weekly_cap', '250');
  insertSetting.run(familyId, 'max_withdrawal_weeks', '3');
  insertSetting.run(familyId, 'robux_to_cash_rate', '5');
  insertSetting.run(familyId, 'day_start_hour', '7');
  insertSetting.run(familyId, 'day_end_hour', '22');
  insertSetting.run(familyId, 'week_start_day', '0');
  insertSetting.run(familyId, 'min_withdrawal', '50');
  insertSetting.run(familyId, 'daily_bonus_weekday', '10');
  insertSetting.run(familyId, 'daily_bonus_saturday', '5');
}

// Initialize room cleanup levels for a family
function initializeRoomCleanupLevels(familyId) {
  const insertCleanup = db.prepare('INSERT INTO room_cleanup_levels (family_id, level, title, description, value, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
  insertCleanup.run(familyId, 'small', 'קטן', 'מיטה + בגדים (נקי/מלוכלך) + רצפה פנויה', 20, 1);
  insertCleanup.run(familyId, 'medium', 'בינוני', 'קטן + שולחן/מדף + פח', 30, 2);
  insertCleanup.run(familyId, 'large', 'גדול', 'בינוני + מיון רציני/שקית להעברה', 40, 3);
}

// Initialize default tasks for a family
function initializeTasks(familyId) {
  const insertTask = db.prepare(`
    INSERT INTO tasks (family_id, title, description, base_value, partial_value, day_type, category, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Weekday tasks (Sunday-Thursday)
  insertTask.run(familyId, 'התארגנות בזמן לבית ספר', null, 4, 2, 'weekday', 'daily', 1);
  insertTask.run(familyId, 'אחרי מקלחת: מגבת + בגדים לסל + הכל במקום', null, 4, 2, 'weekday', 'daily', 2);
  insertTask.run(familyId, 'פינוי תיק: אוכל/קופסאות + עטיפות לפח', null, 4, 2, 'weekday', 'daily', 3);
  insertTask.run(familyId, 'תיק במקום הקבוע', null, 4, 2, 'weekday', 'daily', 4);
  insertTask.run(familyId, 'נעליים במקום', null, 4, 2, 'weekday', 'daily', 5);
  insertTask.run(familyId, 'גרביים לסל כביסה', null, 4, 2, 'weekday', 'daily', 6);
  insertTask.run(familyId, 'בגדים נקיים למקום (לא ערימות)', null, 4, 2, 'weekday', 'daily', 7);
  insertTask.run(familyId, '5 דקות איסוף חדר (רצפה פנויה)', null, 4, 2, 'weekday', 'daily', 8);
  insertTask.run(familyId, 'קיפול 10 פריטים / 5 דק׳ קיפול', null, 4, 2, 'weekday', 'daily', 9);
  insertTask.run(familyId, 'הכנסת הקיפולים לארון', null, 4, 2, 'weekday', 'daily', 10);

  // Friday base tasks
  insertTask.run(familyId, 'אחרי מקלחת מסודר', null, 4, 2, 'friday', 'daily', 1);
  insertTask.run(familyId, 'פינוי תיק/אוכל', null, 4, 2, 'friday', 'daily', 2);
  insertTask.run(familyId, 'נעליים + גרביים במקום', null, 4, 2, 'friday', 'daily', 3);
  insertTask.run(familyId, 'כביסה לסל', null, 4, 2, 'friday', 'daily', 4);
  insertTask.run(familyId, 'תיק במקום', null, 4, 2, 'friday', 'daily', 5);

  // Friday room cleanup (graduated)
  insertTask.run(familyId, 'סידור חדר', 'בחרי רמה: קטן/בינוני/גדול', 0, 0, 'friday', 'room_cleanup', 6);

  // Saturday tasks
  insertTask.run(familyId, 'עזרה בהכנת/פינוי ארוחה', null, 5, 2, 'saturday', 'daily', 1);
  insertTask.run(familyId, 'סידור חדר בסיסי', null, 5, 2, 'saturday', 'daily', 2);
  insertTask.run(familyId, 'משימה משפחתית (עזרה לפי בקשה)', null, 5, 2, 'saturday', 'daily', 3);
}

// Helper to get family_id from user_id
export function getFamilyIdFromUser(userId) {
  const user = db.prepare('SELECT family_id FROM users WHERE id = ?').get(userId);
  return user?.family_id;
}

// Add theme columns to users table (migration)
try {
  db.exec(`ALTER TABLE users ADD COLUMN theme TEXT DEFAULT 'roblox'`);
} catch (e) {
  // Column already exists
}
try {
  db.exec(`ALTER TABLE users ADD COLUMN theme_locked INTEGER DEFAULT 0`);
} catch (e) {
  // Column already exists
}

console.log('Multi-family database initialized successfully!');

export default db;
