import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Home, ClipboardList, History, Trophy, Wallet, CheckCircle, FileText, Settings, LogOut, User, Lock, Palette } from 'lucide-react';
import { changePIN } from '../utils/api';

export default function Layout({ children }) {
  const { user, family, logout, isChild } = useAuth();
  const { theme, themeData, themes, isLocked, changeTheme, loading: themeLoading } = useTheme();
  const location = useLocation();

  // PIN change state
  const [showPinModal, setShowPinModal] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [saving, setSaving] = useState(false);

  // Theme selector state
  const [showThemeModal, setShowThemeModal] = useState(false);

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
      await changePIN(user.id, oldPin, newPin);
      setShowPinModal(false);
      setOldPin('');
      setNewPin('');
      setConfirmPin('');
      setPinError('');
    } catch (error) {
      setPinError(error.message || 'שגיאה בשינוי PIN');
    } finally {
      setSaving(false);
    }
  };

  const openPinModal = () => {
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setPinError('');
    setShowPinModal(true);
  };

  const childNav = [
    { path: '/', icon: Home, label: 'בית' },
    { path: '/tasks', icon: ClipboardList, label: 'משימות' },
    { path: '/history', icon: History, label: 'היסטוריה' },
    { path: '/achievements', icon: Trophy, label: 'הישגים' },
    { path: '/withdraw', icon: Wallet, label: 'משיכה' },
  ];
  
  const parentNav = [
    { path: '/', icon: Home, label: 'בית' },
    { path: '/approve', icon: CheckCircle, label: 'אישור' },
    { path: '/withdrawals', icon: Wallet, label: 'משיכות' },
    { path: '/reports', icon: FileText, label: 'דוחות' },
    { path: '/settings', icon: Settings, label: 'הגדרות' },
  ];
  
  const navItems = isChild ? childNav : parentNav;
  
  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Header */}
      <header className="bg-roblox-darker border-b border-roblox-gray px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="roblox-logo w-10 h-10">
            <div className="roblox-logo-inner w-3 h-3"></div>
          </div>
          <div>
            <h1 className="font-bold text-lg">{family?.name || 'RomiTasks'}</h1>
            <p className="text-xs text-roblox-gray-light">שלום, {user?.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {isChild && (
            <>
              <button
                onClick={() => setShowThemeModal(true)}
                className="p-2 hover:text-white transition-colors"
                style={{ color: themeData.primary }}
                title="ערכת נושא"
              >
                <Palette size={20} />
              </button>
              <button
                onClick={openPinModal}
                className="p-2 text-roblox-gray-light hover:text-white transition-colors"
                title="שינוי PIN"
              >
                <User size={20} />
              </button>
            </>
          )}
          <button
            onClick={logout}
            className="p-2 text-roblox-gray-light hover:text-white transition-colors"
            title="התנתק"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="flex-1 overflow-auto pb-20">
        {children}
      </main>
      
      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-roblox-darker border-t border-roblox-gray">
        <div className="flex justify-around items-center py-2">
          {navItems.map(({ path, icon: Icon, label }) => {
            const isActive = location.pathname === path;
            return (
              <NavLink
                key={path}
                to={path}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors ${
                  isActive 
                    ? 'text-roblox-blue' 
                    : 'text-roblox-gray-light hover:text-white'
                }`}
              >
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-xs font-medium">{label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* PIN Change Modal (Child only) */}
      {showPinModal && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">
              <Lock className="inline-block ml-2" size={20} />
              שינוי PIN
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">PIN נוכחי</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={oldPin}
                  onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="****"
                  className="w-full bg-roblox-dark rounded-xl p-4 text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
              </div>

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
                  setPinError('');
                }}
                className="flex-1 btn btn-secondary"
              >
                ביטול
              </button>
              <button
                onClick={handleChangePIN}
                disabled={!oldPin || !newPin || !confirmPin || saving}
                className="flex-1 btn btn-primary disabled:opacity-50"
              >
                {saving ? 'שומר...' : 'שנה PIN'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme Selector Modal (Child only) */}
      {showThemeModal && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">
              <Palette className="inline-block ml-2" size={20} />
              ערכת נושא
            </h3>

            {isLocked ? (
              <div className="text-center py-8">
                <Lock size={48} className="mx-auto mb-4 text-roblox-gray" />
                <p className="text-roblox-gray-light">ערכת הנושא ננעלה על ידי ההורים</p>
                <p className="text-sm text-roblox-gray mt-2">נושא נוכחי: {themeData.name} {themeData.icon}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.values(themes).map((t) => (
                  <button
                    key={t.id}
                    onClick={async () => {
                      const result = await changeTheme(t.id);
                      if (result.success) {
                        setShowThemeModal(false);
                      }
                    }}
                    disabled={themeLoading}
                    className={`w-full p-4 rounded-xl flex items-center gap-4 transition-all ${
                      theme === t.id
                        ? 'ring-2'
                        : 'hover:bg-roblox-dark'
                    }`}
                    style={{
                      backgroundColor: theme === t.id ? `${t.primary}20` : undefined,
                      borderColor: theme === t.id ? t.primary : undefined,
                      ringColor: theme === t.id ? t.primary : undefined
                    }}
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                      style={{ backgroundColor: t.bgDark }}
                    >
                      {t.icon}
                    </div>
                    <div className="text-right flex-1">
                      <p className="font-bold">{t.name}</p>
                      <div className="flex gap-1 mt-1">
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: t.primary }}></div>
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: t.success }}></div>
                        <div className="w-4 h-4 rounded" style={{ backgroundColor: t.bgDark }}></div>
                      </div>
                    </div>
                    {theme === t.id && (
                      <CheckCircle size={24} style={{ color: t.primary }} />
                    )}
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => setShowThemeModal(false)}
              className="w-full mt-6 btn btn-secondary"
            >
              סגור
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
