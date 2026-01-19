const API_BASE = '/api';

async function fetchApi(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'שגיאת שרת' }));
    throw new Error(error.error || 'שגיאה');
  }

  return res.json();
}

// Family Management
export const createFamily = (familyName, parentName, parentPin) =>
  fetchApi('/families', {
    method: 'POST',
    body: JSON.stringify({ familyName, parentName, parentPin })
  });

export const getFamilyByCode = (code) =>
  fetchApi(`/families/code/${code.toUpperCase()}`);

export const getFamilyUsers = (familyId) =>
  fetchApi(`/families/${familyId}/users`);

export const addChildToFamily = (familyId, name, pin, parentId) =>
  fetchApi(`/families/${familyId}/children`, {
    method: 'POST',
    body: JSON.stringify({ name, pin, parentId })
  });

export const addParentToFamily = (familyId, name, pin, parentId) =>
  fetchApi(`/families/${familyId}/parents`, {
    method: 'POST',
    body: JSON.stringify({ name, pin, parentId })
  });

// Users
export const getUsers = (familyId) => fetchApi(`/users?familyId=${familyId}`);
export const changePIN = (userId, oldPin, newPin, skipOldPinCheck = false, changedBy = null) =>
  fetchApi(`/users/${userId}/pin`, {
    method: 'PUT',
    body: JSON.stringify({ oldPin, newPin, skipOldPinCheck, changedBy })
  });

// Balance
export const getBalance = (userId) => fetchApi(`/balance/${userId}`);

// Tasks
export const getTasks = (familyId) => fetchApi(`/tasks?familyId=${familyId}`);
export const getTasksForDate = (date, userId) => fetchApi(`/tasks/date/${date}?userId=${userId}`);
export const updateTaskStatus = (instanceId, status, userId, roomCleanupLevel = null) =>
  fetchApi(`/tasks/${instanceId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status, roomCleanupLevel, userId })
  });
export const approveTask = (instanceId, parentId, approved, notes = '', changeToPartial = false, childId) =>
  fetchApi(`/tasks/${instanceId}/approve`, {
    method: 'PUT',
    body: JSON.stringify({ parentId, approved, notes, changeToPartial, childId })
  });
export const approveAllTasks = (date, parentId, childId) =>
  fetchApi('/tasks/approve-date', {
    method: 'POST',
    body: JSON.stringify({ date, parentId, childId })
  });

// Achievements
export const getAchievements = (userId) => fetchApi(`/achievements/${userId}`);

// Withdrawals
export const getWithdrawals = (userId) => fetchApi(`/withdrawals/${userId}`);
export const createWithdrawal = (userId, type, amount, source) =>
  fetchApi('/withdrawals', {
    method: 'POST',
    body: JSON.stringify({ userId, type, amount, source })
  });
export const approveWithdrawal = (id, parentId, approved) =>
  fetchApi(`/withdrawals/${id}/approve`, {
    method: 'PUT',
    body: JSON.stringify({ parentId, approved })
  });
export const completeWithdrawal = (id) =>
  fetchApi(`/withdrawals/${id}/complete`, { method: 'PUT' });

// Weekly Summary
export const getWeeklySummary = (startDate, userId) => fetchApi(`/summary/week/${startDate}?userId=${userId}`);

// Settings
export const getSettings = (familyId) => fetchApi(`/settings?familyId=${familyId}`);
export const updateSetting = (key, value, parentId) =>
  fetchApi(`/settings/${key}`, {
    method: 'PUT',
    body: JSON.stringify({ value, parentId })
  });

// Room cleanup levels
export const getRoomCleanupLevels = (familyId) => fetchApi(`/room-cleanup-levels?familyId=${familyId}`);

// Special periods
export const getSpecialPeriods = (familyId) => fetchApi(`/special-periods?familyId=${familyId}`);
export const createSpecialPeriod = (data) =>
  fetchApi('/special-periods', {
    method: 'POST',
    body: JSON.stringify(data)
  });

// Manual bonus
export const giveBonus = (userId, amount, reason, givenBy) =>
  fetchApi('/bonus', {
    method: 'POST',
    body: JSON.stringify({ userId, amount, reason, givenBy })
  });

// Calendar
export const getCalendar = (startDate, endDate) =>
  fetchApi(`/calendar?startDate=${startDate || ''}&endDate=${endDate || ''}`);
export const getDayInfo = (date) => fetchApi(`/calendar/day/${date}`);
export const getHolidays = () => fetchApi('/calendar/holidays');
export const getVacations = () => fetchApi('/calendar/vacations');

// Admin - Task management
export const getAdminTasks = (familyId) => fetchApi(`/admin/tasks?familyId=${familyId}`);
export const updateAdminTask = (id, data) =>
  fetchApi(`/admin/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
export const createAdminTask = (data) =>
  fetchApi('/admin/tasks', {
    method: 'POST',
    body: JSON.stringify(data)
  });
export const deleteAdminTask = (id, parentId) =>
  fetchApi(`/admin/tasks/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ parentId })
  });
export const updateRoomCleanupLevel = (level, data) =>
  fetchApi(`/admin/room-cleanup/${level}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  });

// Family children list (for parent dashboard)
export const getFamilyChildren = (parentId) => fetchApi(`/family/children?parentId=${parentId}`);

// Date helpers
export function formatDate(date) {
  return new Date(date).toISOString().split('T')[0];
}

export function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day); // Go back to Sunday
  return formatDate(d);
}

export function getHebrewDay(date) {
  const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  return days[new Date(date).getDay()];
}

export function formatHebrewDate(dateStr) {
  const date = new Date(dateStr);
  const day = date.getDate();
  const month = date.getMonth() + 1;
  return `${day}/${month}`;
}
