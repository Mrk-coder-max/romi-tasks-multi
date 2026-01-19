import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  getSettings, updateSetting, getSpecialPeriods,
  createSpecialPeriod, giveBonus, getBalance,
  getHolidays, getVacations, getAdminTasks, updateAdminTask, getRoomCleanupLevels, updateRoomCleanupLevel,
  getFamilyUsers, changePIN, getFamilyChildren
} from '../../utils/api';
import {
  Settings, Gift, Calendar, Coins, Users, Lock,
  ChevronDown, ChevronUp, Check, Plus, Sparkles, ListTodo, Edit2, Save, UserPlus, Copy, Link, Palette
} from 'lucide-react';

export default function ParentSettings() {
  const { user, family, addChild, addParent } = useAuth();
  const { themes, setChildTheme, getChildrenThemes } = useTheme();
  const [settings, setSettings] = useState({});
  const [tasks, setTasks] = useState([]);
  const [roomCleanupLevels, setRoomCleanupLevels] = useState([]);
  const [specialPeriods, setSpecialPeriods] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [vacations, setVacations] = useState([]);
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Theme state
  const [childrenThemes, setChildrenThemes] = useState([]);
  const [selectedThemeChild, setSelectedThemeChild] = useState(null);

  // UI state
  const [expandedSection, setExpandedSection] = useState('general');
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [editingCleanup, setEditingCleanup] = useState(null);

  // Form state
  const [bonusAmount, setBonusAmount] = useState('');
  const [bonusReason, setBonusReason] = useState('');
  const [holidayName, setHolidayName] = useState('');
  const [holidayStart, setHolidayStart] = useState('');
  const [holidayEnd, setHolidayEnd] = useState('');
  const [holidayBudget, setHolidayBudget] = useState('250');

  // Users & PIN change
  const [users, setUsers] = useState([]);
  const [selectedPinUser, setSelectedPinUser] = useState(null);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Add user form
  const [newUserName, setNewUserName] = useState('');
  const [newUserPin, setNewUserPin] = useState('');
  const [newUserRole, setNewUserRole] = useState('child');
  const [addUserError, setAddUserError] = useState('');

  // Copy state
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const copyToClipboard = async (text, setcopied) => {
    try {
      await navigator.clipboard.writeText(text);
      setcopied(true);
      setTimeout(() => setcopied(false), 2000);
    } catch (err) {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setcopied(true);
      setTimeout(() => setcopied(false), 2000);
    }
  };

  const getFamilyLink = () => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/f/${family?.code}`;
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedChild) {
      loadChildBalance();
    }
  }, [selectedChild]);

  const loadData = async () => {
    try {
      const [settingsData, tasksData, periodsData, holidaysData, vacationsData, cleanupData, usersData, childrenData, themesData] = await Promise.all([
        getSettings(family.id),
        getAdminTasks(family.id),
        getSpecialPeriods(family.id),
        getHolidays(),
        getVacations(),
        getRoomCleanupLevels(family.id),
        getFamilyUsers(family.id),
        getFamilyChildren(user.id),
        getChildrenThemes()
      ]);
      setSettings(settingsData);
      setTasks(tasksData);
      setSpecialPeriods(periodsData);
      setHolidays(holidaysData);
      setVacations(vacationsData);
      setRoomCleanupLevels(cleanupData);
      setUsers(usersData);
      setChildren(childrenData);
      setChildrenThemes(themesData);

      if (childrenData.length > 0) {
        setSelectedChild(childrenData[0]);
      }
      if (themesData.length > 0) {
        setSelectedThemeChild(themesData[0]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChildBalance = async () => {
    if (!selectedChild) return;
    try {
      const balanceData = await getBalance(selectedChild.id);
      setBalance(balanceData.balance);
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const handleSettingChange = async (key, value) => {
    setSaving(true);
    try {
      await updateSetting(key, value, user.id);
      setSettings(prev => ({ ...prev, [key]: value }));
    } catch (error) {
      console.error('Error saving setting:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleGiveBonus = async () => {
    if (!bonusAmount || !bonusReason || !selectedChild) return;

    setSaving(true);
    try {
      await giveBonus(selectedChild.id, parseInt(bonusAmount), bonusReason, user.id);
      await loadChildBalance();
      setShowBonusModal(false);
      setBonusAmount('');
      setBonusReason('');
    } catch (error) {
      console.error('Error giving bonus:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateHoliday = async () => {
    if (!holidayName || !holidayStart || !holidayEnd) return;

    setSaving(true);
    try {
      await createSpecialPeriod({
        name: holidayName,
        startDate: holidayStart,
        endDate: holidayEnd,
        extraBudget: parseInt(holidayBudget),
        createdBy: user.id,
        familyId: family.id
      });
      await loadData();
      setShowHolidayModal(false);
      setHolidayName('');
      setHolidayStart('');
      setHolidayEnd('');
      setHolidayBudget('250');
    } catch (error) {
      console.error('Error creating holiday:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTask = async (task) => {
    setSaving(true);
    try {
      await updateAdminTask(task.id, {
        title: task.title,
        description: task.description,
        base_value: task.base_value,
        partial_value: task.partial_value,
        is_active: task.is_active,
        parentId: user.id
      });
      await loadData();
      setEditingTask(null);
    } catch (error) {
      console.error('Error saving task:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCleanupLevel = async (level) => {
    setSaving(true);
    try {
      await updateRoomCleanupLevel(level.level, {
        title: level.title,
        description: level.description,
        value: level.value,
        parentId: user.id
      });
      await loadData();
      setEditingCleanup(null);
    } catch (error) {
      console.error('Error saving cleanup level:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePIN = async () => {
    setPinError('');

    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      setPinError('PIN חייב להיות 4 ספרות');
      return;
    }

    if (newPin !== confirmPin) {
      setPinError('הקודים אינם תואמים');
      return;
    }

    setSaving(true);
    try {
      // Parents can change PIN without knowing the old one
      await changePIN(selectedPinUser.id, '', newPin, true, user.id);
      setShowPinModal(false);
      setSelectedPinUser(null);
      setNewPin('');
      setConfirmPin('');
      setPinError('');
    } catch (error) {
      setPinError(error.message || 'שגיאה בשינוי PIN');
    } finally {
      setSaving(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setAddUserError('');

    if (!newUserName || newUserPin.length < 4) {
      setAddUserError('יש למלא שם וקוד PIN (לפחות 4 ספרות)');
      return;
    }

    setSaving(true);
    try {
      if (newUserRole === 'child') {
        await addChild(newUserName, newUserPin);
      } else {
        await addParent(newUserName, newUserPin);
      }
      await loadData();
      setShowAddUserModal(false);
      setNewUserName('');
      setNewUserPin('');
      setNewUserRole('child');
    } catch (error) {
      setAddUserError(error.message || 'שגיאה בהוספת משתמש');
    } finally {
      setSaving(false);
    }
  };

  const openPinModal = (userToEdit) => {
    setSelectedPinUser(userToEdit);
    setNewPin('');
    setConfirmPin('');
    setPinError('');
    setShowPinModal(true);
  };

  const handleChangeChildTheme = async (childId, newTheme, locked) => {
    setSaving(true);
    try {
      await setChildTheme(childId, newTheme, locked);
      // Update local state
      setChildrenThemes(prev => prev.map(c =>
        c.id === childId
          ? { ...c, theme: newTheme !== undefined ? newTheme : c.theme, themeLocked: locked !== undefined ? locked : c.themeLocked }
          : c
      ));
      if (selectedThemeChild?.id === childId) {
        setSelectedThemeChild(prev => ({
          ...prev,
          theme: newTheme !== undefined ? newTheme : prev.theme,
          themeLocked: locked !== undefined ? locked : prev.themeLocked
        }));
      }
    } catch (error) {
      console.error('Error changing theme:', error);
    } finally {
      setSaving(false);
    }
  };

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  if (loading) {
    return (
      <div className="p-4">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-16 bg-roblox-dark rounded-xl mb-3 animate-pulse"></div>
        ))}
      </div>
    );
  }

  const Section = ({ id, icon: Icon, title, children }) => (
    <div className="bg-roblox-dark rounded-xl overflow-hidden mb-3">
      <button
        onClick={() => toggleSection(id)}
        className="w-full p-4 flex items-center justify-between hover:bg-roblox-gray/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Icon size={20} className="text-roblox-blue" />
          <span className="font-medium">{title}</span>
        </div>
        {expandedSection === id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </button>
      {expandedSection === id && (
        <div className="px-4 pb-4 border-t border-roblox-gray">
          {children}
        </div>
      )}
    </div>
  );

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">הגדרות</h1>

      {/* Family Code Display */}
      <div className="bg-roblox-dark rounded-xl p-4 mb-6">
        <p className="text-sm text-roblox-gray-light mb-2">קוד משפחה לשיתוף:</p>
        <div className="flex items-center justify-between mb-3">
          <p className="text-2xl font-mono font-bold text-roblox-blue tracking-widest">{family?.code}</p>
          <button
            onClick={() => copyToClipboard(family?.code, setCodeCopied)}
            className="flex items-center gap-1 text-sm text-roblox-gray-light hover:text-white transition-colors"
          >
            {codeCopied ? <Check size={16} className="text-roblox-green" /> : <Copy size={16} />}
            <span>{codeCopied ? 'הועתק!' : 'העתק קוד'}</span>
          </button>
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-roblox-gray/30">
          <p className="text-xs text-roblox-gray-light truncate flex-1 ml-2" dir="ltr">{getFamilyLink()}</p>
          <button
            onClick={() => copyToClipboard(getFamilyLink(), setLinkCopied)}
            className="flex items-center gap-1 text-sm text-roblox-gray-light hover:text-white transition-colors flex-shrink-0"
          >
            {linkCopied ? <Check size={16} className="text-roblox-green" /> : <Link size={16} />}
            <span>{linkCopied ? 'הועתק!' : 'העתק קישור'}</span>
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={() => setShowBonusModal(true)}
          disabled={children.length === 0}
          className="bg-roblox-green/20 border border-roblox-green/50 rounded-xl p-4 text-center hover:bg-roblox-green/30 transition-colors disabled:opacity-50"
        >
          <Gift size={24} className="text-roblox-green mx-auto mb-2" />
          <p className="font-medium text-roblox-green">תן בונוס</p>
        </button>

        <button
          onClick={() => setShowHolidayModal(true)}
          className="bg-roblox-blue/20 border border-roblox-blue/50 rounded-xl p-4 text-center hover:bg-roblox-blue/30 transition-colors"
        >
          <Calendar size={24} className="text-roblox-blue mx-auto mb-2" />
          <p className="font-medium text-roblox-blue">הגדר חופשה/חג</p>
        </button>
      </div>

      {/* Settings Sections */}
      <Section id="general" icon={Settings} title="הגדרות כלליות">
        <div className="space-y-4 pt-4">
          <div>
            <label className="text-sm text-roblox-gray-light block mb-2">
              תקרה שבועית (R$)
            </label>
            <input
              type="number"
              value={settings.weekly_cap || 250}
              onChange={(e) => handleSettingChange('weekly_cap', e.target.value)}
              className="w-full bg-black/30 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
              dir="ltr"
            />
          </div>

          <div>
            <label className="text-sm text-roblox-gray-light block mb-2">
              מקסימום שבועות למשיכה
            </label>
            <input
              type="number"
              value={settings.max_withdrawal_weeks || 3}
              onChange={(e) => handleSettingChange('max_withdrawal_weeks', e.target.value)}
              className="w-full bg-black/30 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
              dir="ltr"
            />
            <p className="text-xs text-roblox-gray-light mt-1">
              מקסימום: {(settings.weekly_cap || 250) * (settings.max_withdrawal_weeks || 3)} R$ בפעם
            </p>
          </div>

          <div>
            <label className="text-sm text-roblox-gray-light block mb-2">
              שער המרה לכסף (R$ ל-1 ₪)
            </label>
            <input
              type="number"
              value={settings.robux_to_cash_rate || 5}
              onChange={(e) => handleSettingChange('robux_to_cash_rate', e.target.value)}
              className="w-full bg-black/30 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
              dir="ltr"
            />
          </div>

          <div>
            <label className="text-sm text-roblox-gray-light block mb-2">
              מינימום למשיכה (R$)
            </label>
            <input
              type="number"
              value={settings.min_withdrawal || 50}
              onChange={(e) => handleSettingChange('min_withdrawal', e.target.value)}
              className="w-full bg-black/30 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
              dir="ltr"
            />
          </div>
        </div>
      </Section>

      <Section id="times" icon={Calendar} title="זמנים">
        <div className="space-y-4 pt-4">
          <div>
            <label className="text-sm text-roblox-gray-light block mb-2">
              שעת תחילת יום
            </label>
            <select
              value={settings.day_start_hour || 7}
              onChange={(e) => handleSettingChange('day_start_hour', e.target.value)}
              className="w-full bg-black/30 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
            >
              {[5, 6, 7, 8].map(h => (
                <option key={h} value={h}>{h}:00</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm text-roblox-gray-light block mb-2">
              דדליין סימון משימות
            </label>
            <select
              value={settings.day_end_hour || 22}
              onChange={(e) => handleSettingChange('day_end_hour', e.target.value)}
              className="w-full bg-black/30 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
            >
              {[20, 21, 22, 23].map(h => (
                <option key={h} value={h}>{h}:00</option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      <Section id="balance" icon={Coins} title="יתרות">
        <div className="pt-4">
          {/* Child Selector */}
          {children.length > 1 && (
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
              {children.map(child => (
                <button
                  key={child.id}
                  onClick={() => setSelectedChild(child)}
                  className={`px-3 py-1 rounded-lg whitespace-nowrap text-sm transition-all ${
                    selectedChild?.id === child.id
                      ? 'bg-roblox-blue text-white'
                      : 'bg-black/30 hover:bg-black/50'
                  }`}
                >
                  {child.name}
                </button>
              ))}
            </div>
          )}

          {children.length === 0 ? (
            <p className="text-roblox-gray-light text-center py-4">אין ילדים עדיין</p>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center bg-black/30 rounded-lg p-3">
                <span>זמין</span>
                <span className="font-bold text-roblox-blue">{balance?.available || 0} R$</span>
              </div>
              <div className="flex justify-between items-center bg-black/30 rounded-lg p-3">
                <span>בנק בונוס</span>
                <span className="font-bold text-roblox-green">{balance?.bonus_bank || 0} R$</span>
              </div>
              <div className="flex justify-between items-center bg-black/30 rounded-lg p-3">
                <span>ממתין לאישור</span>
                <span className="font-bold text-roblox-yellow">{balance?.pending || 0} R$</span>
              </div>
              <div className="flex justify-between items-center bg-black/30 rounded-lg p-3">
                <span>סה״כ רווח</span>
                <span className="font-bold">{balance?.total_earned_all_time || 0} R$</span>
              </div>
            </div>
          )}
        </div>
      </Section>

      <Section id="holidays" icon={Sparkles} title="חופשות וחגים">
        <div className="pt-4">
          {specialPeriods.length > 0 ? (
            <div className="space-y-2 mb-4">
              {specialPeriods.map(period => (
                <div key={period.id} className="flex justify-between items-center bg-black/30 rounded-lg p-3">
                  <div>
                    <p className="font-medium">{period.name}</p>
                    <p className="text-xs text-roblox-gray-light">
                      {new Date(period.start_date).toLocaleDateString('he-IL')} - {new Date(period.end_date).toLocaleDateString('he-IL')}
                    </p>
                  </div>
                  <span className="text-roblox-green">+{period.extra_budget} R$</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-roblox-gray-light text-sm mb-4">אין חופשות מוגדרות</p>
          )}

          <button
            onClick={() => setShowHolidayModal(true)}
            className="w-full btn btn-secondary flex items-center justify-center gap-2"
          >
            <Plus size={18} />
            הוסף חופשה/חג
          </button>
        </div>
      </Section>

      <Section id="tasks" icon={ListTodo} title="ניהול משימות">
        <div className="pt-4">
          <p className="text-sm text-roblox-gray-light mb-3">משימות יום חול:</p>
          <div className="space-y-2 mb-4">
            {tasks.filter(t => t.day_type === 'weekday').map(task => (
              <div key={task.id} className="bg-black/30 rounded-lg p-3">
                {editingTask === task.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={task.title}
                      onChange={(e) => setTasks(tasks.map(t => t.id === task.id ? {...t, title: e.target.value} : t))}
                      className="w-full bg-black/50 rounded p-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={task.base_value}
                        onChange={(e) => setTasks(tasks.map(t => t.id === task.id ? {...t, base_value: parseInt(e.target.value)} : t))}
                        className="w-20 bg-black/50 rounded p-2 text-sm"
                        placeholder="מלא"
                      />
                      <input
                        type="number"
                        value={task.partial_value}
                        onChange={(e) => setTasks(tasks.map(t => t.id === task.id ? {...t, partial_value: parseInt(e.target.value)} : t))}
                        className="w-20 bg-black/50 rounded p-2 text-sm"
                        placeholder="חלקי"
                      />
                      <button
                        onClick={() => handleSaveTask(task)}
                        className="btn btn-success px-3 py-1 text-sm"
                      >
                        <Save size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between items-center">
                    <span className={!task.is_active ? 'text-roblox-gray-light line-through' : ''}>{task.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-roblox-green text-sm">{task.base_value} R$</span>
                      <button onClick={() => setEditingTask(task.id)} className="text-roblox-blue">
                        <Edit2 size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <p className="text-sm text-roblox-gray-light mb-3">רמות סידור חדר (שישי):</p>
          <div className="space-y-2">
            {roomCleanupLevels.map(level => (
              <div key={level.level} className="bg-black/30 rounded-lg p-3">
                {editingCleanup === level.level ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={level.title}
                      onChange={(e) => setRoomCleanupLevels(roomCleanupLevels.map(l => l.level === level.level ? {...l, title: e.target.value} : l))}
                      className="w-full bg-black/50 rounded p-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={level.value}
                        onChange={(e) => setRoomCleanupLevels(roomCleanupLevels.map(l => l.level === level.level ? {...l, value: parseInt(e.target.value)} : l))}
                        className="w-20 bg-black/50 rounded p-2 text-sm"
                      />
                      <button
                        onClick={() => handleSaveCleanupLevel(level)}
                        className="btn btn-success px-3 py-1 text-sm"
                      >
                        <Save size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-medium">{level.title}</span>
                      <p className="text-xs text-roblox-gray-light">{level.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-roblox-green">{level.value} R$</span>
                      <button onClick={() => setEditingCleanup(level.level)} className="text-roblox-blue">
                        <Edit2 size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section id="users" icon={Users} title="משתמשים">
        <div className="space-y-3 pt-4">
          {users.map(u => (
            <button
              key={u.id}
              onClick={() => openPinModal(u)}
              className="w-full flex justify-between items-center bg-black/30 rounded-lg p-3 hover:bg-black/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 ${u.role === 'child' ? 'bg-roblox-blue' : 'bg-roblox-gray'} rounded-full flex items-center justify-center`}>
                  {u.role === 'child' ? '👧' : '👨'}
                </div>
                <div className="text-right">
                  <span className="block">{u.name}</span>
                  <span className="text-xs text-roblox-gray-light">{u.role === 'child' ? 'ילד/ה' : 'הורה'}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-roblox-gray-light">PIN: ****</span>
                <Edit2 size={14} className="text-roblox-blue" />
              </div>
            </button>
          ))}

          <button
            onClick={() => setShowAddUserModal(true)}
            className="w-full btn btn-secondary flex items-center justify-center gap-2"
          >
            <UserPlus size={18} />
            הוסף משתמש
          </button>

          <p className="text-xs text-roblox-gray-light">
            לחץ על משתמש כדי לשנות PIN
          </p>
        </div>
      </Section>

      <Section id="themes" icon={Palette} title="ערכות נושא">
        <div className="pt-4">
          {childrenThemes.length === 0 ? (
            <p className="text-roblox-gray-light text-center py-4">אין ילדים עדיין</p>
          ) : (
            <>
              {/* Child Selector */}
              {childrenThemes.length > 1 && (
                <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                  {childrenThemes.map(child => (
                    <button
                      key={child.id}
                      onClick={() => setSelectedThemeChild(child)}
                      className={`px-3 py-1 rounded-lg whitespace-nowrap text-sm transition-all ${
                        selectedThemeChild?.id === child.id
                          ? 'bg-roblox-blue text-white'
                          : 'bg-black/30 hover:bg-black/50'
                      }`}
                    >
                      {child.name}
                    </button>
                  ))}
                </div>
              )}

              {selectedThemeChild && (
                <div className="space-y-4">
                  {/* Current theme display */}
                  <div className="bg-black/30 rounded-lg p-3">
                    <p className="text-sm text-roblox-gray-light mb-2">נושא נוכחי של {selectedThemeChild.name}:</p>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
                        style={{ backgroundColor: themes[selectedThemeChild.theme]?.bgDark || '#1A1A1A' }}
                      >
                        {themes[selectedThemeChild.theme]?.icon || '🎮'}
                      </div>
                      <span className="font-medium">{themes[selectedThemeChild.theme]?.name || 'Roblox'}</span>
                      {selectedThemeChild.themeLocked && (
                        <Lock size={16} className="text-roblox-yellow" />
                      )}
                    </div>
                  </div>

                  {/* Theme options */}
                  <div>
                    <p className="text-sm text-roblox-gray-light mb-2">שנה ערכת נושא:</p>
                    <div className="space-y-2">
                      {Object.values(themes).map((t) => (
                        <button
                          key={t.id}
                          onClick={() => handleChangeChildTheme(selectedThemeChild.id, t.id, undefined)}
                          disabled={saving}
                          className={`w-full p-3 rounded-lg flex items-center gap-3 transition-all ${
                            selectedThemeChild.theme === t.id
                              ? 'ring-2'
                              : 'bg-black/30 hover:bg-black/50'
                          }`}
                          style={{
                            backgroundColor: selectedThemeChild.theme === t.id ? `${t.primary}20` : undefined,
                            ringColor: selectedThemeChild.theme === t.id ? t.primary : undefined
                          }}
                        >
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
                            style={{ backgroundColor: t.bgDark }}
                          >
                            {t.icon}
                          </div>
                          <span className="flex-1 text-right">{t.name}</span>
                          <div className="flex gap-1">
                            <div className="w-3 h-3 rounded" style={{ backgroundColor: t.primary }}></div>
                            <div className="w-3 h-3 rounded" style={{ backgroundColor: t.success }}></div>
                          </div>
                          {selectedThemeChild.theme === t.id && (
                            <Check size={18} style={{ color: t.primary }} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Lock toggle */}
                  <div className="bg-black/30 rounded-lg p-3">
                    <button
                      onClick={() => handleChangeChildTheme(selectedThemeChild.id, undefined, !selectedThemeChild.themeLocked)}
                      disabled={saving}
                      className="w-full flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Lock size={18} className={selectedThemeChild.themeLocked ? 'text-roblox-yellow' : 'text-roblox-gray'} />
                        <span>נעל ערכת נושא</span>
                      </div>
                      <div className={`w-12 h-6 rounded-full transition-colors ${selectedThemeChild.themeLocked ? 'bg-roblox-yellow' : 'bg-roblox-gray'}`}>
                        <div className={`w-5 h-5 mt-0.5 rounded-full bg-white transition-transform ${selectedThemeChild.themeLocked ? 'translate-x-6' : 'translate-x-0.5'}`}></div>
                      </div>
                    </button>
                    <p className="text-xs text-roblox-gray-light mt-2">
                      {selectedThemeChild.themeLocked
                        ? 'הילד/ה לא יכול/ה לשנות את ערכת הנושא'
                        : 'הילד/ה יכול/ה לבחור ערכת נושא'}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </Section>

      {/* Saving indicator */}
      {saving && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-roblox-blue px-4 py-2 rounded-full text-sm">
          שומר...
        </div>
      )}

      {/* Bonus Modal */}
      {showBonusModal && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">🎁 מתן בונוס</h3>

            {/* Child selector */}
            {children.length > 1 && (
              <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                {children.map(child => (
                  <button
                    key={child.id}
                    onClick={() => setSelectedChild(child)}
                    className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
                      selectedChild?.id === child.id
                        ? 'bg-roblox-blue text-white'
                        : 'bg-roblox-dark hover:bg-roblox-gray'
                    }`}
                  >
                    {child.name}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">סכום (R$)</label>
                <input
                  type="number"
                  value={bonusAmount}
                  onChange={(e) => setBonusAmount(e.target.value)}
                  placeholder="למשל: 50"
                  className="w-full bg-roblox-dark rounded-xl p-4 text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">סיבה</label>
                <input
                  type="text"
                  value={bonusReason}
                  onChange={(e) => setBonusReason(e.target.value)}
                  placeholder="למשל: עזרה מיוחדת, הצטיינות..."
                  className="w-full bg-roblox-dark rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowBonusModal(false)}
                className="flex-1 btn btn-secondary"
              >
                ביטול
              </button>
              <button
                onClick={handleGiveBonus}
                disabled={!bonusAmount || !bonusReason || saving || !selectedChild}
                className="flex-1 btn btn-success disabled:opacity-50"
              >
                {saving ? 'שולח...' : `תן בונוס ל${selectedChild?.name}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Holiday Modal */}
      {showHolidayModal && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">📅 הגדרת חופשה/חג</h3>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">שם</label>
                <input
                  type="text"
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  placeholder="למשל: חנוכה, פסח..."
                  className="w-full bg-roblox-dark rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-roblox-gray-light block mb-2">מתאריך</label>
                  <input
                    type="date"
                    value={holidayStart}
                    onChange={(e) => setHolidayStart(e.target.value)}
                    className="w-full bg-roblox-dark rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  />
                </div>
                <div>
                  <label className="text-sm text-roblox-gray-light block mb-2">עד תאריך</label>
                  <input
                    type="date"
                    value={holidayEnd}
                    onChange={(e) => setHolidayEnd(e.target.value)}
                    className="w-full bg-roblox-dark rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">תקציב נוסף לבנק (R$)</label>
                <input
                  type="number"
                  value={holidayBudget}
                  onChange={(e) => setHolidayBudget(e.target.value)}
                  className="w-full bg-roblox-dark rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
                <p className="text-xs text-roblox-gray-light mt-1">
                  הסכום יתווסף לבנק הבונוס
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowHolidayModal(false)}
                className="flex-1 btn btn-secondary"
              >
                ביטול
              </button>
              <button
                onClick={handleCreateHoliday}
                disabled={!holidayName || !holidayStart || !holidayEnd || saving}
                className="flex-1 btn btn-primary disabled:opacity-50"
              >
                {saving ? 'שומר...' : 'שמור'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PIN Change Modal */}
      {showPinModal && selectedPinUser && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">
              <Lock className="inline-block ml-2" size={20} />
              שינוי PIN - {selectedPinUser.name}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">PIN חדש</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="****"
                  className="w-full bg-roblox-dark rounded-xl p-4 text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">אימות PIN חדש</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="****"
                  className="w-full bg-roblox-dark rounded-xl p-4 text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
              </div>

              {pinError && (
                <p className="text-roblox-red text-sm text-center">{pinError}</p>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowPinModal(false);
                  setSelectedPinUser(null);
                  setPinError('');
                }}
                className="flex-1 btn btn-secondary"
              >
                ביטול
              </button>
              <button
                onClick={handleChangePIN}
                disabled={!newPin || !confirmPin || saving}
                className="flex-1 btn btn-primary disabled:opacity-50"
              >
                {saving ? 'שומר...' : 'שנה PIN'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">
              <UserPlus className="inline-block ml-2" size={20} />
              הוספת משתמש
            </h3>

            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">סוג משתמש</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setNewUserRole('child')}
                    className={`flex-1 py-2 rounded-xl transition-all ${
                      newUserRole === 'child'
                        ? 'bg-roblox-blue text-white'
                        : 'bg-roblox-dark hover:bg-roblox-gray'
                    }`}
                  >
                    👧 ילד/ה
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewUserRole('parent')}
                    className={`flex-1 py-2 rounded-xl transition-all ${
                      newUserRole === 'parent'
                        ? 'bg-roblox-blue text-white'
                        : 'bg-roblox-dark hover:bg-roblox-gray'
                    }`}
                  >
                    👨 הורה
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">שם</label>
                <input
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder={newUserRole === 'child' ? 'למשל: דני' : 'למשל: אמא'}
                  className="w-full bg-roblox-dark rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                />
              </div>

              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">קוד PIN (4+ ספרות)</label>
                <input
                  type="password"
                  value={newUserPin}
                  onChange={(e) => setNewUserPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="****"
                  className="w-full bg-roblox-dark rounded-xl p-4 text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
              </div>

              {addUserError && (
                <p className="text-roblox-red text-sm text-center">{addUserError}</p>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddUserModal(false);
                    setAddUserError('');
                  }}
                  className="flex-1 btn btn-secondary"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 btn btn-primary disabled:opacity-50"
                >
                  {saving ? 'מוסיף...' : 'הוסף'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
