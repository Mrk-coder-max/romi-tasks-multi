import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import db, { createFamily, addChild, addParent, getFamilyIdFromUser } from './db.js';
import { israeliCalendar, getDayType, isHoliday, isSchoolVacation, getSpecialDates } from './israeliCalendar.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ============================================
// HELPERS
// ============================================

function isParent(userId) {
  if (!userId) return false;
  const user = db.prepare('SELECT role FROM users WHERE id = ?').get(userId);
  return user?.role === 'parent';
}

function getSettings(familyId) {
  const settings = {};
  db.prepare('SELECT key, value FROM settings WHERE family_id = ?').all(familyId)
    .forEach(s => settings[s.key] = s.value);
  return settings;
}

// ============================================
// FAMILY MANAGEMENT (Public)
// ============================================

// Register new family
app.post('/api/families', (req, res) => {
  const { familyName, parentName, parentPin } = req.body;

  if (!familyName || !parentName || !parentPin) {
    return res.status(400).json({ error: 'כל השדות נדרשים' });
  }

  if (parentPin.length < 4) {
    return res.status(400).json({ error: 'קוד PIN חייב להיות לפחות 4 תווים' });
  }

  try {
    const result = createFamily(familyName, parentName, parentPin);
    res.json({
      success: true,
      familyId: result.familyId,
      familyCode: result.familyCode,
      parentId: result.parentId
    });
  } catch (error) {
    console.error('Error creating family:', error);
    res.status(500).json({ error: 'שגיאה ביצירת משפחה' });
  }
});

// Get family by code (for login)
app.get('/api/families/code/:code', (req, res) => {
  const { code } = req.params;
  const family = db.prepare('SELECT id, name, currency_name, currency_icon FROM families WHERE code = ?').get(code.toUpperCase());

  if (!family) {
    return res.status(404).json({ error: 'קוד משפחה לא נמצא' });
  }

  res.json(family);
});

// Get family users (for login user selection)
app.get('/api/families/:familyId/users', (req, res) => {
  const { familyId } = req.params;
  const users = db.prepare('SELECT id, name, role, avatar FROM users WHERE family_id = ?').all(familyId);
  res.json(users);
});

// Add child to family
app.post('/api/families/:familyId/children', (req, res) => {
  const { familyId } = req.params;
  const { name, pin, parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  // Verify parent belongs to this family
  const parent = db.prepare('SELECT family_id FROM users WHERE id = ?').get(parentId);
  if (parent?.family_id !== parseInt(familyId)) {
    return res.status(403).json({ error: 'אין הרשאה למשפחה זו' });
  }

  try {
    const childId = addChild(parseInt(familyId), name, pin);
    res.json({ success: true, childId });
  } catch (error) {
    console.error('Error adding child:', error);
    res.status(500).json({ error: 'שגיאה בהוספת ילד' });
  }
});

// Add parent to family
app.post('/api/families/:familyId/parents', (req, res) => {
  const { familyId } = req.params;
  const { name, pin, parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  // Verify parent belongs to this family
  const parent = db.prepare('SELECT family_id FROM users WHERE id = ?').get(parentId);
  if (parent?.family_id !== parseInt(familyId)) {
    return res.status(403).json({ error: 'אין הרשאה למשפחה זו' });
  }

  try {
    const newParentId = addParent(parseInt(familyId), name, pin);
    res.json({ success: true, parentId: newParentId });
  } catch (error) {
    console.error('Error adding parent:', error);
    res.status(500).json({ error: 'שגיאה בהוספת הורה' });
  }
});

// ============================================
// AUTH
// ============================================

app.post('/api/auth/login', (req, res) => {
  const { familyId, userId, pin } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE id = ? AND family_id = ?').get(userId, familyId);
  if (!user) {
    return res.status(401).json({ error: 'משתמש לא נמצא' });
  }

  if (!bcrypt.compareSync(pin, user.pin_hash)) {
    return res.status(401).json({ error: 'קוד שגוי' });
  }

  const family = db.prepare('SELECT * FROM families WHERE id = ?').get(familyId);
  const { pin_hash, ...safeUser } = user;

  res.json({
    user: {
      ...safeUser,
      theme: safeUser.theme || 'roblox',
      themeLocked: !!safeUser.theme_locked
    },
    family: {
      id: family.id,
      name: family.name,
      code: family.code,
      currencyName: family.currency_name,
      currencyIcon: family.currency_icon
    }
  });
});

app.get('/api/users', (req, res) => {
  const { familyId } = req.query;

  if (!familyId) {
    return res.status(400).json({ error: 'familyId נדרש' });
  }

  const users = db.prepare('SELECT id, name, role, avatar FROM users WHERE family_id = ?').all(familyId);
  res.json(users);
});

app.put('/api/users/:id/pin', (req, res) => {
  const { id } = req.params;
  const { oldPin, newPin, skipOldPinCheck, changedBy } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) {
    return res.status(404).json({ error: 'משתמש לא נמצא' });
  }

  if (skipOldPinCheck && !isParent(changedBy)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  if (!skipOldPinCheck && !bcrypt.compareSync(oldPin, user.pin_hash)) {
    return res.status(401).json({ error: 'קוד ישן שגוי' });
  }

  const newHash = bcrypt.hashSync(newPin, 10);
  db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(newHash, id);
  res.json({ success: true });
});

// ============================================
// BALANCE
// ============================================

app.get('/api/balance/:userId', (req, res) => {
  const { userId } = req.params;
  const balance = db.prepare('SELECT * FROM balance WHERE user_id = ?').get(userId);
  const streak = db.prepare('SELECT * FROM streaks WHERE user_id = ?').get(userId);

  const familyId = getFamilyIdFromUser(userId);
  const family = db.prepare('SELECT currency_name, currency_icon FROM families WHERE id = ?').get(familyId);

  res.json({
    balance,
    streak,
    currency: family ? { name: family.currency_name, icon: family.currency_icon } : null
  });
});

// ============================================
// TASKS
// ============================================

app.get('/api/tasks', (req, res) => {
  const { familyId } = req.query;

  if (!familyId) {
    return res.status(400).json({ error: 'familyId נדרש' });
  }

  const tasks = db.prepare('SELECT * FROM tasks WHERE family_id = ? AND is_active = 1 ORDER BY sort_order').all(familyId);
  res.json(tasks);
});

app.get('/api/tasks/date/:date', (req, res) => {
  const { date } = req.params;
  const { userId } = req.query;

  if (!userId) {
    return res.status(400).json({ error: 'userId נדרש' });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date).getTime())) {
    return res.status(400).json({ error: 'תאריך לא תקין' });
  }

  const familyId = getFamilyIdFromUser(userId);
  if (!familyId) {
    return res.status(404).json({ error: 'משתמש לא נמצא' });
  }

  const settings = getSettings(familyId);
  const dayInfo = getDayType(date);
  const holiday = isHoliday(date);
  const vacation = isSchoolVacation(date);

  let dbDayType;
  let taskSetName = dayInfo.taskSet;

  if (taskSetName === 'holiday') {
    return res.json({
      date,
      dayType: 'holiday',
      dayInfo: { ...dayInfo, holiday, vacation },
      tasks: [],
      roomCleanupLevels: [],
      totalEarned: 0,
      dailyBonusEligible: false,
      dailyBonus: 0,
      isHoliday: true,
      holidayName: holiday?.name || 'חג'
    });
  }

  if (taskSetName.includes('friday')) {
    dbDayType = 'friday';
  } else if (taskSetName === 'saturday') {
    dbDayType = 'saturday';
  } else if (taskSetName === 'chol_hamoed') {
    dbDayType = 'saturday';
  } else {
    dbDayType = 'weekday';
  }

  const templates = db.prepare(`
    SELECT * FROM tasks
    WHERE family_id = ? AND day_type = ? AND is_active = 1
    ORDER BY sort_order
  `).all(familyId, dbDayType);

  let filteredTemplates = templates;
  if (vacation && taskSetName.includes('vacation')) {
    filteredTemplates = templates.filter(t =>
      !t.title.includes('בית ספר') &&
      !t.title.includes('תיק')
    );
  }

  const instances = [];
  for (const template of filteredTemplates) {
    let instance = db.prepare(`
      SELECT dt.*, t.title, t.description, t.base_value, t.partial_value, t.category
      FROM daily_tasks dt
      JOIN tasks t ON dt.task_id = t.id
      WHERE dt.task_id = ? AND dt.user_id = ? AND dt.date = ?
    `).get(template.id, userId, date);

    if (!instance) {
      db.prepare(`
        INSERT INTO daily_tasks (task_id, user_id, date, status, earned_value)
        VALUES (?, ?, ?, 'pending', 0)
      `).run(template.id, userId, date);

      instance = db.prepare(`
        SELECT dt.*, t.title, t.description, t.base_value, t.partial_value, t.category
        FROM daily_tasks dt
        JOIN tasks t ON dt.task_id = t.id
        WHERE dt.task_id = ? AND dt.user_id = ? AND dt.date = ?
      `).get(template.id, userId, date);
    }

    instances.push(instance);
  }

  const allComplete = instances.length > 0 && instances.every(i => i.status === 'complete');
  const totalEarned = instances.reduce((sum, i) => sum + (i.earned_value || 0), 0);

  let roomCleanupLevels = [];
  if (dbDayType === 'friday') {
    roomCleanupLevels = db.prepare('SELECT * FROM room_cleanup_levels WHERE family_id = ? ORDER BY sort_order').all(familyId);
  }

  const taskSet = israeliCalendar.taskSets[taskSetName];
  const dailyBonus = dbDayType === 'saturday'
    ? parseInt(settings.daily_bonus_saturday || '5')
    : parseInt(settings.daily_bonus_weekday || '10');

  res.json({
    date,
    dayType: dbDayType,
    taskSetName,
    dayInfo: { ...dayInfo, holiday, vacation },
    tasks: instances,
    roomCleanupLevels,
    totalEarned,
    dailyBonusEligible: allComplete,
    dailyBonus,
    maxEarning: taskSet?.maxEarning || 50,
    isHoliday: !!holiday?.noTasks,
    isVacation: !!vacation,
    vacationName: vacation?.name,
    holidayName: holiday?.name
  });
});

app.put('/api/tasks/:instanceId/status', (req, res) => {
  const { instanceId } = req.params;
  const { status, roomCleanupLevel, userId } = req.body;

  if (!userId) {
    return res.status(400).json({ error: 'userId נדרש' });
  }

  const familyId = getFamilyIdFromUser(userId);

  const instance = db.prepare(`
    SELECT dt.*, t.base_value, t.partial_value, t.category, t.family_id
    FROM daily_tasks dt
    JOIN tasks t ON dt.task_id = t.id
    WHERE dt.id = ?
  `).get(instanceId);

  if (!instance) {
    return res.status(404).json({ error: 'משימה לא נמצאה' });
  }

  if (instance.family_id !== familyId) {
    return res.status(403).json({ error: 'אין הרשאה' });
  }

  let earnedValue = 0;
  if (status === 'complete') {
    if (instance.category === 'room_cleanup' && roomCleanupLevel) {
      const level = db.prepare('SELECT value FROM room_cleanup_levels WHERE family_id = ? AND level = ?').get(familyId, roomCleanupLevel);
      earnedValue = level ? level.value : 0;
    } else {
      earnedValue = instance.base_value;
    }
  } else if (status === 'partial') {
    earnedValue = instance.partial_value;
  }

  db.prepare(`
    UPDATE daily_tasks
    SET status = ?, earned_value = ?, completed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(status, earnedValue, instanceId);

  db.prepare(`
    UPDATE balance
    SET pending = (
      SELECT COALESCE(SUM(earned_value), 0)
      FROM daily_tasks
      WHERE user_id = ? AND approved_by IS NULL AND status != 'pending'
    )
    WHERE user_id = ?
  `).run(userId, userId);

  if (status === 'complete' || status === 'partial') {
    checkAchievements(userId);
  }

  res.json({ success: true, earnedValue });
});

app.put('/api/tasks/:instanceId/approve', (req, res) => {
  const { instanceId } = req.params;
  const { parentId, approved, notes, changeToPartial, childId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const userId = childId;
  if (!userId) {
    return res.status(400).json({ error: 'childId נדרש' });
  }

  const instance = db.prepare(`
    SELECT dt.*, t.partial_value
    FROM daily_tasks dt
    JOIN tasks t ON dt.task_id = t.id
    WHERE dt.id = ?
  `).get(instanceId);

  if (!instance) {
    return res.status(404).json({ error: 'משימה לא נמצאה' });
  }

  if (approved) {
    let finalEarnedValue = instance.earned_value;
    let finalStatus = instance.status;

    if (changeToPartial && instance.status === 'complete') {
      finalEarnedValue = instance.partial_value;
      finalStatus = 'partial';
    }

    db.prepare(`
      UPDATE daily_tasks
      SET approved_by = ?, approved_at = CURRENT_TIMESTAMP, notes = ?, status = ?, earned_value = ?
      WHERE id = ?
    `).run(parentId, notes, finalStatus, finalEarnedValue, instanceId);

    db.prepare(`
      UPDATE balance SET pending = pending - ? WHERE user_id = ?
    `).run(instance.earned_value, userId);

    db.prepare(`
      UPDATE balance
      SET available = available + ?,
          total_earned_all_time = total_earned_all_time + ?
      WHERE user_id = ?
    `).run(finalEarnedValue, finalEarnedValue, userId);

    updateStreak(userId, instance.date);
  } else {
    db.prepare(`
      UPDATE daily_tasks
      SET status = 'pending', earned_value = 0, completed_at = NULL, notes = ?
      WHERE id = ?
    `).run(notes, instanceId);

    db.prepare(`
      UPDATE balance SET pending = pending - ? WHERE user_id = ?
    `).run(instance.earned_value, userId);
  }

  res.json({ success: true });
});

app.post('/api/tasks/approve-date', (req, res) => {
  const { date, parentId, childId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const userId = childId;
  if (!userId) {
    return res.status(400).json({ error: 'childId נדרש' });
  }

  const familyId = getFamilyIdFromUser(userId);
  const settings = getSettings(familyId);

  const pendingTasks = db.prepare(`
    SELECT * FROM daily_tasks
    WHERE user_id = ? AND date = ? AND status IN ('complete', 'partial') AND approved_by IS NULL
  `).all(userId, date);

  let totalApproved = 0;
  for (const task of pendingTasks) {
    db.prepare(`
      UPDATE daily_tasks
      SET approved_by = ?, approved_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(parentId, task.id);
    totalApproved += task.earned_value;
  }

  db.prepare(`
    UPDATE balance
    SET available = available + ?,
        pending = pending - ?,
        total_earned_all_time = total_earned_all_time + ?
    WHERE user_id = ?
  `).run(totalApproved, totalApproved, totalApproved, userId);

  const allTasks = db.prepare(`
    SELECT * FROM daily_tasks WHERE user_id = ? AND date = ?
  `).all(userId, date);

  const allComplete = allTasks.every(t => t.status === 'complete' && t.approved_by);
  if (allComplete && allTasks.length > 0) {
    const dayOfWeek = new Date(date).getDay();
    const dailyBonus = dayOfWeek === 6
      ? parseInt(settings.daily_bonus_saturday || '5')
      : parseInt(settings.daily_bonus_weekday || '10');

    db.prepare(`
      UPDATE balance SET available = available + ? WHERE user_id = ?
    `).run(dailyBonus, userId);

    totalApproved += dailyBonus;
  }

  updateStreak(userId, date);

  res.json({ success: true, totalApproved, dailyBonusAwarded: allComplete });
});

// ============================================
// STREAKS
// ============================================

function updateStreak(userId, date) {
  const streak = db.prepare('SELECT * FROM streaks WHERE user_id = ?').get(userId);
  if (!streak) return;

  const today = new Date(date);
  const lastDate = streak.last_completed_date ? new Date(streak.last_completed_date) : null;

  let newStreak = streak.current_streak;

  if (lastDate) {
    const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      newStreak += 1;
    } else if (diffDays > 1) {
      newStreak = 1;
    }
  } else {
    newStreak = 1;
  }

  const longestStreak = Math.max(newStreak, streak.longest_streak);

  db.prepare(`
    UPDATE streaks
    SET current_streak = ?, longest_streak = ?, last_completed_date = ?
    WHERE user_id = ?
  `).run(newStreak, longestStreak, date, userId);

  checkAchievements(userId);
}

// ============================================
// ACHIEVEMENTS
// ============================================

function checkAchievements(userId) {
  const streak = db.prepare('SELECT * FROM streaks WHERE user_id = ?').get(userId);
  const balance = db.prepare('SELECT * FROM balance WHERE user_id = ?').get(userId);

  if (!streak || !balance) return;

  const achievements = db.prepare('SELECT * FROM achievements').all();

  for (const achievement of achievements) {
    const already = db.prepare(`
      SELECT * FROM user_achievements WHERE user_id = ? AND achievement_id = ?
    `).get(userId, achievement.id);

    if (already) continue;

    let earned = false;
    switch (achievement.condition_type) {
      case 'streak':
        earned = streak.current_streak >= achievement.condition_value;
        break;
      case 'total_earned':
        earned = balance.total_earned_all_time >= achievement.condition_value;
        break;
      case 'withdrawals':
        const withdrawCount = db.prepare(`
          SELECT COUNT(*) as count FROM withdrawals WHERE user_id = ? AND status = 'completed'
        `).get(userId).count;
        earned = withdrawCount >= achievement.condition_value;
        break;
      case 'tasks_completed':
        const taskCount = db.prepare(`
          SELECT COUNT(*) as count FROM daily_tasks
          WHERE user_id = ? AND status IN ('complete', 'partial')
        `).get(userId).count;
        earned = taskCount >= achievement.condition_value;
        break;
      case 'perfect_week':
        earned = false;
        break;
      case 'month_percent':
        earned = false;
        break;
    }

    if (earned) {
      db.prepare(`
        INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)
      `).run(userId, achievement.id);
    }
  }
}

app.get('/api/achievements/:userId', (req, res) => {
  const { userId } = req.params;

  checkAchievements(parseInt(userId));

  const all = db.prepare('SELECT * FROM achievements').all();
  const earned = db.prepare(`
    SELECT a.*, ua.earned_at
    FROM user_achievements ua
    JOIN achievements a ON ua.achievement_id = a.id
    WHERE ua.user_id = ?
  `).all(userId);

  res.json({ all, earned });
});

// ============================================
// WITHDRAWALS
// ============================================

app.get('/api/withdrawals/:userId', (req, res) => {
  const { userId } = req.params;
  const withdrawals = db.prepare(`
    SELECT * FROM withdrawals WHERE user_id = ? ORDER BY requested_at DESC
  `).all(userId);
  res.json(withdrawals);
});

app.post('/api/withdrawals', (req, res) => {
  const { userId, type, amount, source } = req.body;

  const balance = db.prepare('SELECT * FROM balance WHERE user_id = ?').get(userId);
  const familyId = getFamilyIdFromUser(userId);
  const settings = getSettings(familyId);

  const maxWithdrawal = parseInt(settings.weekly_cap) * parseInt(settings.max_withdrawal_weeks);
  const minWithdrawal = parseInt(settings.min_withdrawal) || 50;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'סכום לא תקין' });
  }

  if (amount < minWithdrawal) {
    return res.status(400).json({ error: `מינימום משיכה: ${minWithdrawal}` });
  }

  if (source === 'available') {
    if (amount > balance.available) {
      return res.status(400).json({ error: 'אין מספיק יתרה זמינה' });
    }
    if (type === 'robux' && amount > maxWithdrawal) {
      return res.status(400).json({ error: `מקסימום משיכה: ${maxWithdrawal}` });
    }
  } else if (source === 'bonus_bank') {
    if (amount > balance.bonus_bank) {
      return res.status(400).json({ error: 'אין מספיק בבנק הבונוס' });
    }
  }

  let amountCash = null;
  if (type === 'cash') {
    const rate = parseInt(settings.robux_to_cash_rate);
    amountCash = amount / rate;
  }

  const result = db.prepare(`
    INSERT INTO withdrawals (user_id, type, amount_robux, amount_cash, source, status)
    VALUES (?, ?, ?, ?, ?, 'pending')
  `).run(userId, type, amount, amountCash, source);

  res.json({ success: true, withdrawalId: result.lastInsertRowid });
});

app.put('/api/withdrawals/:id/approve', (req, res) => {
  const { id } = req.params;
  const { parentId, approved } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const withdrawal = db.prepare('SELECT * FROM withdrawals WHERE id = ?').get(id);

  if (approved) {
    db.prepare(`
      UPDATE withdrawals
      SET status = 'approved', approved_by = ?, approved_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(parentId, id);

    const field = withdrawal.source === 'available' ? 'available' : 'bonus_bank';
    const withdrawField = withdrawal.type === 'robux' ? 'total_withdrawn_robux' : 'total_withdrawn_cash';

    db.prepare(`
      UPDATE balance
      SET ${field} = ${field} - ?, ${withdrawField} = ${withdrawField} + ?
      WHERE user_id = ?
    `).run(withdrawal.amount_robux, withdrawal.amount_robux, withdrawal.user_id);

    checkAchievements(withdrawal.user_id);
  } else {
    db.prepare(`
      UPDATE withdrawals SET status = 'rejected' WHERE id = ?
    `).run(id);
  }

  res.json({ success: true });
});

app.put('/api/withdrawals/:id/complete', (req, res) => {
  const { id } = req.params;

  db.prepare(`
    UPDATE withdrawals SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(id);

  res.json({ success: true });
});

// ============================================
// WEEKLY SUMMARY
// ============================================

app.get('/api/summary/week/:startDate', (req, res) => {
  const { startDate } = req.params;
  const { userId } = req.query;

  if (!userId) {
    return res.status(400).json({ error: 'userId נדרש' });
  }

  const familyId = getFamilyIdFromUser(userId);
  const settings = getSettings(familyId);

  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);

  const tasks = db.prepare(`
    SELECT dt.*, t.title, t.day_type
    FROM daily_tasks dt
    JOIN tasks t ON dt.task_id = t.id
    WHERE dt.user_id = ? AND dt.date >= ? AND dt.date <= ?
    ORDER BY dt.date, t.sort_order
  `).all(userId, startDate, endDate.toISOString().split('T')[0]);

  const byDay = {};
  for (const task of tasks) {
    if (!byDay[task.date]) byDay[task.date] = [];
    byDay[task.date].push(task);
  }

  const totalEarned = tasks.reduce((sum, t) => sum + (t.earned_value || 0), 0);
  const cap = parseInt(settings.weekly_cap);

  res.json({
    startDate,
    endDate: endDate.toISOString().split('T')[0],
    byDay,
    totalEarned,
    cap,
    paid: Math.min(totalEarned, cap),
    toBank: Math.max(0, totalEarned - cap)
  });
});

// ============================================
// SETTINGS
// ============================================

app.get('/api/settings', (req, res) => {
  const { familyId } = req.query;

  if (!familyId) {
    return res.status(400).json({ error: 'familyId נדרש' });
  }

  const settings = getSettings(familyId);
  res.json(settings);
});

app.put('/api/settings/:key', (req, res) => {
  const { key } = req.params;
  const { value, parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const familyId = getFamilyIdFromUser(parentId);

  db.prepare(`
    INSERT INTO settings (family_id, key, value, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(family_id, key) DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP
  `).run(familyId, key, value, value);

  res.json({ success: true });
});

// ============================================
// ROOM CLEANUP LEVELS
// ============================================

app.get('/api/room-cleanup-levels', (req, res) => {
  const { familyId } = req.query;

  if (!familyId) {
    return res.status(400).json({ error: 'familyId נדרש' });
  }

  const levels = db.prepare('SELECT * FROM room_cleanup_levels WHERE family_id = ? ORDER BY sort_order').all(familyId);
  res.json(levels);
});

// ============================================
// SPECIAL PERIODS
// ============================================

app.get('/api/special-periods', (req, res) => {
  const { familyId } = req.query;

  if (!familyId) {
    return res.status(400).json({ error: 'familyId נדרש' });
  }

  const periods = db.prepare('SELECT * FROM special_periods WHERE family_id = ? ORDER BY start_date DESC').all(familyId);
  res.json(periods);
});

app.post('/api/special-periods', (req, res) => {
  const { name, startDate, endDate, extraBudget, createdBy, childId } = req.body;

  if (!isParent(createdBy)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const familyId = getFamilyIdFromUser(createdBy);

  const result = db.prepare(`
    INSERT INTO special_periods (family_id, name, start_date, end_date, extra_budget, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(familyId, name, startDate, endDate, extraBudget || 250, createdBy);

  if (childId) {
    db.prepare(`
      UPDATE balance SET bonus_bank = bonus_bank + ? WHERE user_id = ?
    `).run(extraBudget || 250, childId);
  }

  res.json({ success: true, id: result.lastInsertRowid });
});

// ============================================
// MANUAL BONUS
// ============================================

app.post('/api/bonus', (req, res) => {
  const { userId, amount, reason, givenBy } = req.body;

  if (!isParent(givenBy)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  db.prepare(`
    INSERT INTO manual_bonuses (user_id, amount, reason, given_by)
    VALUES (?, ?, ?, ?)
  `).run(userId, amount, reason, givenBy);

  db.prepare(`
    UPDATE balance SET available = available + ? WHERE user_id = ?
  `).run(amount, userId);

  res.json({ success: true });
});

// ============================================
// ISRAELI CALENDAR
// ============================================

app.get('/api/calendar', (req, res) => {
  const { startDate, endDate } = req.query;

  const start = startDate || new Date().toISOString().split('T')[0];
  const end = endDate || (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d.toISOString().split('T')[0];
  })();

  const specialDates = getSpecialDates(start, end);

  res.json({
    startDate: start,
    endDate: end,
    ...specialDates,
    taskSets: Object.keys(israeliCalendar.taskSets).map(key => ({
      key,
      name: israeliCalendar.taskSets[key].name,
      maxEarning: israeliCalendar.taskSets[key].maxEarning,
      dailyBonus: israeliCalendar.taskSets[key].dailyBonus,
      taskCount: israeliCalendar.taskSets[key].tasks.length
    }))
  });
});

app.get('/api/calendar/day/:date', (req, res) => {
  const { date } = req.params;

  const dayInfo = getDayType(date);
  const holiday = isHoliday(date);
  const vacation = isSchoolVacation(date);
  const taskSet = israeliCalendar.taskSets[dayInfo.taskSet];

  res.json({
    date,
    ...dayInfo,
    holiday,
    vacation,
    taskSetDetails: taskSet
  });
});

app.get('/api/calendar/holidays', (req, res) => {
  res.json(israeliCalendar.holidays);
});

app.get('/api/calendar/vacations', (req, res) => {
  res.json(israeliCalendar.schoolVacations);
});

// ============================================
// TASK MANAGEMENT (Parent)
// ============================================

app.get('/api/admin/tasks', (req, res) => {
  const { familyId } = req.query;

  if (!familyId) {
    return res.status(400).json({ error: 'familyId נדרש' });
  }

  const tasks = db.prepare('SELECT * FROM tasks WHERE family_id = ? ORDER BY day_type, sort_order').all(familyId);
  res.json(tasks);
});

app.put('/api/admin/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { title, description, base_value, partial_value, is_active, parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  db.prepare(`
    UPDATE tasks
    SET title = ?, description = ?, base_value = ?, partial_value = ?, is_active = ?
    WHERE id = ?
  `).run(title, description, base_value, partial_value, is_active ? 1 : 0, id);

  res.json({ success: true });
});

app.post('/api/admin/tasks', (req, res) => {
  const { title, description, base_value, partial_value, day_type, category, sort_order, parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const familyId = getFamilyIdFromUser(parentId);

  const result = db.prepare(`
    INSERT INTO tasks (family_id, title, description, base_value, partial_value, day_type, category, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(familyId, title, description, base_value, partial_value, day_type, category || 'daily', sort_order || 99);

  res.json({ success: true, id: result.lastInsertRowid });
});

app.delete('/api/admin/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  db.prepare('UPDATE tasks SET is_active = 0 WHERE id = ?').run(id);
  res.json({ success: true });
});

app.put('/api/admin/room-cleanup/:level', (req, res) => {
  const { level } = req.params;
  const { title, description, value, parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const familyId = getFamilyIdFromUser(parentId);

  db.prepare(`
    UPDATE room_cleanup_levels
    SET title = ?, description = ?, value = ?
    WHERE family_id = ? AND level = ?
  `).run(title, description, value, familyId, level);

  res.json({ success: true });
});

// ============================================
// FAMILY CHILDREN LIST (for parent dashboard)
// ============================================

app.get('/api/family/children', (req, res) => {
  const { parentId } = req.query;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const familyId = getFamilyIdFromUser(parentId);
  const children = db.prepare(`
    SELECT u.id, u.name, u.avatar, b.available, b.pending, b.bonus_bank, s.current_streak
    FROM users u
    LEFT JOIN balance b ON u.id = b.user_id
    LEFT JOIN streaks s ON u.id = s.user_id
    WHERE u.family_id = ? AND u.role = 'child'
  `).all(familyId);

  res.json(children);
});

// ============================================
// ADMIN PANEL
// ============================================

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { username, pin } = req.body;

  if (!username || !pin) {
    return res.status(400).json({ error: 'שם משתמש וקוד נדרשים' });
  }

  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
  if (!admin) {
    return res.status(401).json({ error: 'משתמש לא נמצא' });
  }

  if (!bcrypt.compareSync(pin, admin.pin_hash)) {
    return res.status(401).json({ error: 'קוד שגוי' });
  }

  const { pin_hash, ...safeAdmin } = admin;
  res.json({ admin: safeAdmin });
});

// Admin stats
app.get('/api/admin/stats', (req, res) => {
  const totalFamilies = db.prepare('SELECT COUNT(*) as count FROM families').get().count;
  const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const totalChildren = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'child'").get().count;
  const totalParents = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'parent'").get().count;

  // Recent registrations (last 7 days)
  const recentFamilies = db.prepare(`
    SELECT COUNT(*) as count FROM families
    WHERE created_at >= datetime('now', '-7 days')
  `).get().count;

  const recentUsers = db.prepare(`
    SELECT COUNT(*) as count FROM users
    WHERE created_at >= datetime('now', '-7 days')
  `).get().count;

  res.json({
    totalFamilies,
    totalUsers,
    totalChildren,
    totalParents,
    recentFamilies,
    recentUsers
  });
});

// List all families
app.get('/api/admin/families', (req, res) => {
  const families = db.prepare(`
    SELECT
      f.*,
      (SELECT COUNT(*) FROM users WHERE family_id = f.id) as userCount,
      (SELECT COUNT(*) FROM users WHERE family_id = f.id AND role = 'child') as childCount,
      (SELECT COUNT(*) FROM users WHERE family_id = f.id AND role = 'parent') as parentCount
    FROM families f
    ORDER BY f.created_at DESC
  `).all();

  res.json(families);
});

// Get family details
app.get('/api/admin/families/:id', (req, res) => {
  const { id } = req.params;

  const family = db.prepare('SELECT * FROM families WHERE id = ?').get(id);
  if (!family) {
    return res.status(404).json({ error: 'משפחה לא נמצאה' });
  }

  const users = db.prepare(`
    SELECT u.id, u.name, u.role, u.avatar, u.created_at,
           b.available, b.pending, b.bonus_bank, b.total_earned_all_time
    FROM users u
    LEFT JOIN balance b ON u.id = b.user_id
    WHERE u.family_id = ?
  `).all(id);

  const taskCount = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE family_id = ? AND is_active = 1').get(id).count;

  res.json({ family, users, taskCount });
});

// Delete family
app.delete('/api/admin/families/:id', (req, res) => {
  const { id } = req.params;

  const family = db.prepare('SELECT * FROM families WHERE id = ?').get(id);
  if (!family) {
    return res.status(404).json({ error: 'משפחה לא נמצאה' });
  }

  // Delete in order (foreign key constraints)
  db.prepare('DELETE FROM daily_tasks WHERE user_id IN (SELECT id FROM users WHERE family_id = ?)').run(id);
  db.prepare('DELETE FROM withdrawals WHERE user_id IN (SELECT id FROM users WHERE family_id = ?)').run(id);
  db.prepare('DELETE FROM user_achievements WHERE user_id IN (SELECT id FROM users WHERE family_id = ?)').run(id);
  db.prepare('DELETE FROM streaks WHERE user_id IN (SELECT id FROM users WHERE family_id = ?)').run(id);
  db.prepare('DELETE FROM balance WHERE user_id IN (SELECT id FROM users WHERE family_id = ?)').run(id);
  db.prepare('DELETE FROM manual_bonuses WHERE user_id IN (SELECT id FROM users WHERE family_id = ?)').run(id);
  db.prepare('DELETE FROM users WHERE family_id = ?').run(id);
  db.prepare('DELETE FROM tasks WHERE family_id = ?').run(id);
  db.prepare('DELETE FROM room_cleanup_levels WHERE family_id = ?').run(id);
  db.prepare('DELETE FROM settings WHERE family_id = ?').run(id);
  db.prepare('DELETE FROM special_periods WHERE family_id = ?').run(id);
  db.prepare('DELETE FROM audit_log WHERE family_id = ?').run(id);
  db.prepare('DELETE FROM families WHERE id = ?').run(id);

  res.json({ success: true, deletedFamily: family.name });
});

// Change admin PIN
app.put('/api/admin/change-pin', (req, res) => {
  const { adminId, currentPin, newPin } = req.body;

  if (!adminId || !currentPin || !newPin) {
    return res.status(400).json({ error: 'All fields required' });
  }

  if (newPin.length < 4) {
    return res.status(400).json({ error: 'PIN must be at least 4 digits' });
  }

  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(adminId);
  if (!admin) {
    return res.status(404).json({ error: 'Admin not found' });
  }

  if (!bcrypt.compareSync(currentPin, admin.pin_hash)) {
    return res.status(401).json({ error: 'Current PIN is incorrect' });
  }

  const newHash = bcrypt.hashSync(newPin, 10);
  db.prepare('UPDATE admins SET pin_hash = ? WHERE id = ?').run(newHash, adminId);

  res.json({ success: true });
});

// Admin reset user PIN
app.put('/api/admin/users/:id/reset-pin', (req, res) => {
  const { id } = req.params;
  const { newPin } = req.body;

  if (!newPin || newPin.length < 4) {
    return res.status(400).json({ error: 'PIN must be at least 4 digits' });
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const newHash = bcrypt.hashSync(newPin, 10);
  db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(newHash, id);

  res.json({ success: true, userName: user.name });
});

// Admin get all withdrawals
app.get('/api/admin/withdrawals', (req, res) => {
  const { status, familyId } = req.query;

  let query = `
    SELECT
      w.*,
      u.name as userName,
      f.name as familyName,
      f.code as familyCode
    FROM withdrawals w
    JOIN users u ON w.user_id = u.id
    JOIN families f ON u.family_id = f.id
  `;

  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('w.status = ?');
    params.push(status);
  }

  if (familyId) {
    conditions.push('f.id = ?');
    params.push(familyId);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY w.requested_at DESC';

  const withdrawals = db.prepare(query).all(...params);

  // Get summary stats
  const stats = db.prepare(`
    SELECT
      SUM(CASE WHEN status = 'pending' THEN amount_robux ELSE 0 END) as totalPending,
      SUM(CASE WHEN status = 'approved' THEN amount_robux ELSE 0 END) as totalApproved,
      SUM(CASE WHEN status = 'completed' THEN amount_robux ELSE 0 END) as totalPaid,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pendingCount
    FROM withdrawals
  `).get();

  res.json({ withdrawals, stats });
});

// ============================================
// THEME MANAGEMENT
// ============================================

// Get user theme
app.get('/api/users/:userId/theme', (req, res) => {
  const { userId } = req.params;

  const user = db.prepare('SELECT theme, theme_locked FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(404).json({ error: 'משתמש לא נמצא' });
  }

  res.json({
    theme: user.theme || 'roblox',
    themeLocked: !!user.theme_locked
  });
});

// Child updates own theme (if not locked)
app.put('/api/users/:userId/theme', (req, res) => {
  const { userId } = req.params;
  const { theme } = req.body;

  const validThemes = ['roblox', 'fortnite', 'minecraft'];
  if (!validThemes.includes(theme)) {
    return res.status(400).json({ error: 'ערכת נושא לא תקינה' });
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(404).json({ error: 'משתמש לא נמצא' });
  }

  if (user.theme_locked) {
    return res.status(403).json({ error: 'ערכת הנושא נעולה על ידי ההורים' });
  }

  db.prepare('UPDATE users SET theme = ? WHERE id = ?').run(theme, userId);
  res.json({ success: true, theme });
});

// Parent sets/locks child theme
app.put('/api/parent/child/:childId/theme', (req, res) => {
  const { childId } = req.params;
  const { theme, locked, parentId } = req.body;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const validThemes = ['roblox', 'fortnite', 'minecraft'];
  if (theme && !validThemes.includes(theme)) {
    return res.status(400).json({ error: 'ערכת נושא לא תקינה' });
  }

  const parentFamilyId = getFamilyIdFromUser(parentId);
  const childFamilyId = getFamilyIdFromUser(childId);

  if (parentFamilyId !== childFamilyId) {
    return res.status(403).json({ error: 'אין הרשאה לילד זה' });
  }

  const child = db.prepare('SELECT * FROM users WHERE id = ? AND role = ?').get(childId, 'child');
  if (!child) {
    return res.status(404).json({ error: 'ילד לא נמצא' });
  }

  const updates = [];
  const params = [];

  if (theme !== undefined) {
    updates.push('theme = ?');
    params.push(theme);
  }

  if (locked !== undefined) {
    updates.push('theme_locked = ?');
    params.push(locked ? 1 : 0);
  }

  if (updates.length > 0) {
    params.push(childId);
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  }

  res.json({ success: true });
});

// Get children with theme info (for parent settings)
app.get('/api/family/children/themes', (req, res) => {
  const { parentId } = req.query;

  if (!isParent(parentId)) {
    return res.status(403).json({ error: 'הרשאת הורה נדרשת' });
  }

  const familyId = getFamilyIdFromUser(parentId);
  const children = db.prepare(`
    SELECT id, name, avatar, theme, theme_locked
    FROM users
    WHERE family_id = ? AND role = 'child'
  `).all(familyId);

  res.json(children.map(c => ({
    ...c,
    theme: c.theme || 'roblox',
    themeLocked: !!c.theme_locked
  })));
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🎮 RomiTasks Multi-Family server running on http://localhost:${PORT}`);
});
