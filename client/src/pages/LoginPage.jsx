import { useState, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, ChevronRight, Delete, Home, UserPlus, ArrowRight, Copy, Check } from 'lucide-react';

export default function LoginPage() {
  const { login, lookupFamily, getFamilyUsers, registerFamily } = useAuth();
  const { familyCode: urlFamilyCode } = useParams();

  // Steps: 'family' | 'register' | 'users' | 'pin'
  const [step, setStep] = useState('family');
  const [urlLookupDone, setUrlLookupDone] = useState(false);
  const [familyCode, setFamilyCode] = useState('');
  const [family, setFamily] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Registration fields
  const [regFamilyName, setRegFamilyName] = useState('');
  const [regParentName, setRegParentName] = useState('');
  const [regParentPin, setRegParentPin] = useState('');
  const [regSuccess, setRegSuccess] = useState(null);
  const [codeCopied, setCodeCopied] = useState(false);

  const inputRefs = useRef([]);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = code;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  // Keyboard support for PIN entry
  useEffect(() => {
    if (step !== 'pin') return;

    const handleKeyDown = (e) => {
      if (loading) return;

      // Number keys (both main keyboard and numpad)
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleNumPad(e.key);
      }
      // Backspace to delete
      else if (e.key === 'Backspace' && pin.length > 0) {
        e.preventDefault();
        handleDelete();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, pin, loading]);

  // Auto-lookup family from URL parameter
  useEffect(() => {
    if (urlFamilyCode && urlFamilyCode.length === 6 && !urlLookupDone) {
      setUrlLookupDone(true);
      handleFamilyLookupFromUrl(urlFamilyCode.toUpperCase());
    }
  }, [urlFamilyCode, urlLookupDone]);

  const handleFamilyLookupFromUrl = async (code) => {
    setLoading(true);
    setError('');
    setFamilyCode(code);

    const result = await lookupFamily(code);
    if (result.success) {
      setFamily(result.family);
      const usersResult = await getFamilyUsers(result.family.id);
      if (usersResult.success) {
        setUsers(usersResult.users);
        setStep('users');
      } else {
        setError(usersResult.error);
        setStep('family');
      }
    } else {
      setError(result.error);
      setStep('family');
    }

    setLoading(false);
  };

  // Step 1: Family code lookup
  const handleFamilyLookup = async () => {
    if (familyCode.length < 6) {
      setError('קוד משפחה חייב להיות 6 תווים');
      return;
    }

    setLoading(true);
    setError('');

    const result = await lookupFamily(familyCode);
    if (result.success) {
      setFamily(result.family);
      const usersResult = await getFamilyUsers(result.family.id);
      if (usersResult.success) {
        setUsers(usersResult.users);
        setStep('users');
      } else {
        setError(usersResult.error);
      }
    } else {
      setError(result.error);
    }

    setLoading(false);
  };

  // Step 2: User selection
  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setPin('');
    setError('');
    setStep('pin');
    setTimeout(() => inputRefs.current[0]?.focus(), 100);
  };

  // Step 3: PIN entry
  const handleNumPad = (num) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      setError('');
      if (newPin.length === 4) {
        handleLogin(newPin);
      }
    }
  };

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
    setError('');
  };

  const handleLogin = async (pinCode) => {
    setLoading(true);
    const result = await login(family.id, selectedUser.id, pinCode);
    if (!result.success) {
      setError(result.error);
      setPin('');
    }
    setLoading(false);
  };

  // Registration
  const handleRegister = async (e) => {
    e.preventDefault();

    if (!regFamilyName || !regParentName || regParentPin.length < 4) {
      setError('יש למלא את כל השדות (PIN לפחות 4 ספרות)');
      return;
    }

    setLoading(true);
    setError('');

    const result = await registerFamily(regFamilyName, regParentName, regParentPin);
    if (result.success) {
      setRegSuccess({
        familyCode: result.familyCode,
        familyId: result.familyId,
        parentId: result.parentId
      });
    } else {
      setError(result.error);
    }

    setLoading(false);
  };

  const goToLogin = () => {
    // Auto-fill the family code so user doesn't have to type it
    if (regSuccess?.familyCode) {
      setFamilyCode(regSuccess.familyCode);
    }
    setStep('family');
    setRegSuccess(null);
    setError('');
    setCodeCopied(false);
  };

  // Back button handler
  const handleBack = () => {
    setError('');
    if (step === 'pin') {
      setSelectedUser(null);
      setPin('');
      setStep('users');
    } else if (step === 'users') {
      setFamily(null);
      setUsers([]);
      setFamilyCode('');
      setStep('family');
    } else if (step === 'register') {
      setRegFamilyName('');
      setRegParentName('');
      setRegParentPin('');
      setStep('family');
    }
  };

  // Family code entry screen
  if (step === 'family') {
    return (
      <div className="min-h-screen bg-romi-black flex flex-col items-center justify-center p-6">
        <div className="roblox-logo w-24 h-24 mb-8">
          <div className="roblox-logo-inner w-8 h-8"></div>
        </div>
        <h1 className="text-3xl font-bold mb-2 text-white">RomiTasks</h1>
        <p className="text-romi-gray mb-8">הכנס קוד משפחה</p>

        <div className="w-full max-w-xs">
          <input
            type="text"
            value={familyCode}
            onChange={(e) => setFamilyCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="ABC123"
            className="w-full text-center text-2xl tracking-widest bg-romi-dark border-2 border-romi-gray rounded-xl p-4 mb-4 focus:border-romi-red focus:outline-none"
            dir="ltr"
            autoFocus
          />

          {error && (
            <p className="text-romi-red text-sm mb-4 text-center">{error}</p>
          )}

          <button
            onClick={handleFamilyLookup}
            disabled={loading || familyCode.length < 6}
            className="w-full bg-romi-red hover:bg-red-700 text-white font-bold py-4 rounded-xl mb-4 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'מחפש...' : 'המשך'}
          </button>

          <div className="text-center">
            <p className="text-romi-gray text-sm mb-2">אין לך משפחה עדיין?</p>
            <button
              onClick={() => setStep('register')}
              className="text-romi-red hover:underline flex items-center justify-center gap-2 mx-auto"
            >
              <UserPlus size={18} />
              צור משפחה חדשה
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Registration screen
  if (step === 'register') {
    if (regSuccess) {
      return (
        <div className="min-h-screen bg-romi-black flex flex-col items-center justify-center p-6">
          <div className="w-20 h-20 rounded-full bg-green-600 flex items-center justify-center mb-6">
            <Home size={40} />
          </div>
          <h2 className="text-2xl font-bold mb-2 text-white">המשפחה נוצרה בהצלחה!</h2>
          <p className="text-romi-gray mb-6">שמור את קוד המשפחה:</p>

          <div className="bg-romi-dark rounded-xl p-6 mb-4 text-center">
            <p className="text-4xl font-mono font-bold tracking-widest text-romi-red">
              {regSuccess.familyCode}
            </p>
            <p className="text-sm text-romi-gray mt-2">שתף קוד זה עם בני המשפחה</p>
          </div>

          <button
            onClick={() => copyCode(regSuccess.familyCode)}
            className="mb-8 flex items-center gap-2 text-romi-gray hover:text-white transition-colors"
          >
            {codeCopied ? (
              <>
                <Check size={18} className="text-green-500" />
                <span className="text-green-500">הועתק!</span>
              </>
            ) : (
              <>
                <Copy size={18} />
                <span>העתק קוד</span>
              </>
            )}
          </button>

          <button
            onClick={goToLogin}
            className="bg-romi-red hover:bg-red-700 text-white font-bold py-4 px-8 rounded-xl flex items-center gap-2"
          >
            התחבר עכשיו
            <ArrowRight size={20} />
          </button>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-romi-black flex flex-col items-center justify-center p-6">
        <button
          onClick={handleBack}
          className="absolute top-6 right-6 text-romi-gray hover:text-white"
        >
          ← חזרה
        </button>

        <div className="roblox-logo w-20 h-20 mb-6">
          <div className="roblox-logo-inner w-6 h-6"></div>
        </div>
        <h2 className="text-2xl font-bold mb-6 text-white">יצירת משפחה חדשה</h2>

        <form onSubmit={handleRegister} className="w-full max-w-xs space-y-4">
          <div>
            <label className="block text-sm text-romi-gray mb-1">שם המשפחה</label>
            <input
              type="text"
              value={regFamilyName}
              onChange={(e) => setRegFamilyName(e.target.value)}
              placeholder="משפחת כהן"
              className="w-full bg-romi-dark border border-romi-gray rounded-xl p-3 focus:border-romi-red focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-romi-gray mb-1">שם ההורה</label>
            <input
              type="text"
              value={regParentName}
              onChange={(e) => setRegParentName(e.target.value)}
              placeholder="אבא / אמא"
              className="w-full bg-romi-dark border border-romi-gray rounded-xl p-3 focus:border-romi-red focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-romi-gray mb-1">קוד PIN (4+ ספרות)</label>
            <input
              type="password"
              value={regParentPin}
              onChange={(e) => setRegParentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="****"
              className="w-full bg-romi-dark border border-romi-gray rounded-xl p-3 focus:border-romi-red focus:outline-none text-center tracking-widest"
              dir="ltr"
            />
          </div>

          {error && (
            <p className="text-romi-red text-sm text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-romi-red hover:bg-red-700 text-white font-bold py-4 rounded-xl disabled:opacity-50"
          >
            {loading ? 'יוצר משפחה...' : 'צור משפחה'}
          </button>
        </form>
      </div>
    );
  }

  // User selection screen
  if (step === 'users') {
    return (
      <div className="min-h-screen bg-romi-black flex flex-col items-center justify-center p-6">
        <button
          onClick={handleBack}
          className="absolute top-6 right-6 text-romi-gray hover:text-white"
        >
          ← חזרה
        </button>

        <div className="w-16 h-16 rounded-full bg-romi-dark flex items-center justify-center mb-4">
          <Home size={32} />
        </div>
        <h2 className="text-2xl font-bold mb-1 text-white">{family?.name}</h2>
        <p className="text-romi-gray mb-8">בחר/י משתמש</p>

        <div className="w-full max-w-sm space-y-3">
          {users.map(user => (
            <button
              key={user.id}
              onClick={() => handleUserSelect(user)}
              className="w-full bg-romi-dark hover:bg-romi-gray/50 rounded-2xl p-4 flex items-center justify-between transition-all active:scale-98"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  user.role === 'child' ? 'bg-blue-600' : 'bg-romi-gray'
                }`}>
                  <User size={24} />
                </div>
                <div className="text-right">
                  <p className="font-semibold text-lg text-white">{user.name}</p>
                  <p className="text-sm text-romi-gray">
                    {user.role === 'child' ? 'ילד/ה' : 'הורה'}
                  </p>
                </div>
              </div>
              <ChevronRight size={20} className="text-romi-gray" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // PIN entry screen
  if (step === 'pin') {
    return (
      <div className="min-h-screen bg-romi-black flex flex-col items-center justify-center p-6">
        <button
          onClick={handleBack}
          className="absolute top-6 right-6 text-romi-gray hover:text-white"
        >
          ← חזרה
        </button>

        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
          selectedUser?.role === 'child' ? 'bg-blue-600' : 'bg-romi-gray'
        }`}>
          <User size={40} />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-white">{selectedUser?.name}</h2>
        <p className="text-romi-gray mb-8">הזן/י קוד PIN</p>

        {/* PIN dots */}
        <div className="flex gap-4 mb-6" dir="ltr">
          {[0, 1, 2, 3].map(i => (
            <div
              key={i}
              className={`w-4 h-4 rounded-full transition-all ${
                pin[i]
                  ? 'bg-romi-red scale-110'
                  : 'bg-romi-gray'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-romi-red text-sm mb-4 animate-shake">{error}</p>
        )}

        {/* Number pad */}
        <div className="grid grid-cols-3 gap-4 max-w-xs" dir="ltr">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <button
              key={num}
              onClick={() => handleNumPad(String(num))}
              disabled={loading}
              className="w-16 h-16 rounded-2xl bg-romi-dark hover:bg-romi-gray/50 text-2xl font-semibold transition-all active:scale-95 disabled:opacity-50 text-white"
            >
              {num}
            </button>
          ))}
          <div />
          <button
            onClick={() => handleNumPad('0')}
            disabled={loading}
            className="w-16 h-16 rounded-2xl bg-romi-dark hover:bg-romi-gray/50 text-2xl font-semibold transition-all active:scale-95 disabled:opacity-50 text-white"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            disabled={loading || !pin}
            className="w-16 h-16 rounded-2xl bg-romi-dark hover:bg-romi-gray/50 flex items-center justify-center transition-all active:scale-95 disabled:opacity-50 text-white"
          >
            <Delete size={24} />
          </button>
        </div>

        {loading && (
          <p className="mt-6 text-romi-gray animate-pulse">מתחבר...</p>
        )}
      </div>
    );
  }

  return null;
}
