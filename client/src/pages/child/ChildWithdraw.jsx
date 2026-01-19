import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getBalance, getWithdrawals, createWithdrawal, getSettings } from '../../utils/api';
import { Wallet, Gamepad2, Banknote, Clock, Check, X, AlertCircle } from 'lucide-react';


export default function ChildWithdraw() {
  const { user, family } = useAuth();
  const [balance, setBalance] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [withdrawType, setWithdrawType] = useState(null);
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('available');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [balanceData, withdrawalsData, settingsData] = await Promise.all([
        getBalance(user.id),
        getWithdrawals(user.id),
        getSettings(family.id)
      ]);
      setBalance(balanceData.balance);
      setWithdrawals(withdrawalsData);
      setSettings(settingsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (type) => {
    setWithdrawType(type);
    setAmount('');
    setSource('available');
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async () => {
    const amountNum = parseInt(amount);
    const maxRobux = parseInt(settings.weekly_cap) * parseInt(settings.max_withdrawal_weeks);
    const maxSource = source === 'available' ? balance.available : balance.bonus_bank;
    
    if (!amountNum || amountNum <= 0) {
      setError('נא להזין סכום');
      return;
    }
    
    if (amountNum > maxSource) {
      setError(`אין מספיק יתרה (מקסימום: ${maxSource})`);
      return;
    }
    
    if (withdrawType === 'robux' && amountNum > maxRobux) {
      setError(`מקסימום משיכה לרובלוקס: ${maxRobux} R$`);
      return;
    }

    setSubmitting(true);
    try {
      await createWithdrawal(user.id, withdrawType, amountNum, source);
      setShowModal(false);
      await loadData();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock size={16} className="text-yellow-500" />;
      case 'approved': return <Check size={16} className="text-roblox-blue" />;
      case 'completed': return <Check size={16} className="text-roblox-green" />;
      case 'rejected': return <X size={16} className="text-roblox-red" />;
      default: return null;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'ממתין לאישור';
      case 'approved': return 'אושר';
      case 'completed': return 'הושלם';
      case 'rejected': return 'נדחה';
      default: return status;
    }
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="h-40 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="h-32 bg-roblox-dark rounded-xl animate-pulse"></div>
          <div className="h-32 bg-roblox-dark rounded-xl animate-pulse"></div>
        </div>
      </div>
    );
  }

  const maxRobuxWithdrawal = parseInt(settings.weekly_cap) * parseInt(settings.max_withdrawal_weeks);
  const cashRate = parseInt(settings.robux_to_cash_rate);

  return (
    <div className="p-4">
      {/* Balance Overview */}
      <div className="bg-roblox-dark rounded-2xl p-5 mb-6">
        <h2 className="font-bold text-lg mb-4">היתרות שלי</h2>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center bg-black/30 rounded-xl p-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-roblox-blue rounded-xl flex items-center justify-center">
                <Wallet size={20} />
              </div>
              <div>
                <p className="font-medium">זמין למשיכה</p>
                <p className="text-xs text-roblox-gray-light">עד {maxRobuxWithdrawal} R$ בפעם</p>
              </div>
            </div>
            <span className="text-2xl font-bold text-roblox-blue">
              {balance?.available || 0}
            </span>
          </div>
          
          <div className="flex justify-between items-center bg-black/30 rounded-xl p-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-roblox-green rounded-xl flex items-center justify-center">
                <Banknote size={20} />
              </div>
              <div>
                <p className="font-medium">בנק בונוס</p>
                <p className="text-xs text-roblox-gray-light">ניתן להמיר לכסף</p>
              </div>
            </div>
            <span className="text-2xl font-bold text-roblox-green">
              {balance?.bonus_bank || 0}
            </span>
          </div>
        </div>
      </div>

      {/* Withdrawal Options */}
      <h3 className="font-bold mb-3">מה תרצי לעשות?</h3>
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={() => openModal('robux')}
          disabled={balance?.available < (parseInt(settings.min_withdrawal) || 50)}
          className="bg-roblox-dark hover:bg-roblox-gray rounded-xl p-4 text-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Gamepad2 size={32} className="text-roblox-blue mx-auto mb-2" />
          <p className="font-bold">משיכה לרובלוקס</p>
          <p className="text-xs text-roblox-gray-light mt-1">
            מהיתרה הזמינה
          </p>
        </button>
        
        <button
          onClick={() => openModal('cash')}
          disabled={(balance?.available || 0) + (balance?.bonus_bank || 0) < (parseInt(settings.min_withdrawal) || 50)}
          className="bg-roblox-dark hover:bg-roblox-gray rounded-xl p-4 text-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Banknote size={32} className="text-roblox-green mx-auto mb-2" />
          <p className="font-bold">המרה לכסף</p>
          <p className="text-xs text-roblox-gray-light mt-1">
            מכל יתרה
          </p>
        </button>
      </div>

      {/* Conversion Rate Info */}
      <div className="bg-roblox-blue/10 border border-roblox-blue/30 rounded-xl p-3 mb-6">
        <p className="text-sm text-roblox-blue">
          💡 שער המרה: {cashRate} R$ = 1 ₪
        </p>
      </div>

      {/* Recent Withdrawals */}
      <h3 className="font-bold mb-3">היסטוריית משיכות</h3>
      {withdrawals.length > 0 ? (
        <div className="space-y-3">
          {withdrawals.slice(0, 10).map(w => (
            <div key={w.id} className="bg-roblox-dark rounded-xl p-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  {w.type === 'robux' ? (
                    <Gamepad2 size={20} className="text-roblox-blue" />
                  ) : (
                    <Banknote size={20} className="text-roblox-green" />
                  )}
                  <div>
                    <p className="font-medium">
                      {w.type === 'robux' ? 'משיכה לרובלוקס' : 'המרה לכסף'}
                    </p>
                    <p className="text-xs text-roblox-gray-light">
                      {new Date(w.requested_at).toLocaleDateString('he-IL')}
                    </p>
                  </div>
                </div>
                <div className="text-left">
                  <p className="font-bold">{w.amount_robux} R$</p>
                  {w.amount_cash && (
                    <p className="text-sm text-roblox-green">{w.amount_cash} ₪</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 mt-2 text-sm">
                {getStatusIcon(w.status)}
                <span className="text-roblox-gray-light">{getStatusText(w.status)}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-roblox-gray-light">
          אין משיכות עדיין
        </div>
      )}

      {/* Withdrawal Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">
              {withdrawType === 'robux' ? '🎮 משיכה לרובלוקס' : '💵 המרה לכסף'}
            </h3>
            
            {/* Source Selection */}
            <div className="mb-4">
              <p className="text-sm text-roblox-gray-light mb-2">מקור:</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setSource('available')}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      source === 'available' 
                        ? 'border-roblox-blue bg-roblox-blue/20' 
                        : 'border-roblox-gray'
                    }`}
                  >
                    <p className="font-medium">זמין</p>
                    <p className="text-sm text-roblox-gray-light">{balance?.available} R$</p>
                  </button>
                  <button
                    onClick={() => setSource('bonus_bank')}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      source === 'bonus_bank'
                        ? 'border-roblox-blue bg-roblox-blue/20'
                        : 'border-roblox-gray'
                    }`}
                  >
                    <p className="font-medium">בנק בונוס</p>
                    <p className="text-sm text-roblox-gray-light">{balance?.bonus_bank} R$</p>
                  </button>
                </div>
            </div>

            {/* Amount Input */}
            <div className="mb-4">
              <p className="text-sm text-roblox-gray-light mb-2">כמה?</p>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError('');
                  }}
                  placeholder="הזיני סכום"
                  className="w-full bg-roblox-dark rounded-xl p-4 text-2xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-roblox-gray-light">
                  R$
                </span>
              </div>
              
              {withdrawType === 'cash' && amount && (
                <p className="text-center mt-2 text-roblox-green">
                  = {Math.floor(parseInt(amount || 0) / cashRate)} ₪
                </p>
              )}
              
              <p className="text-xs text-roblox-gray-light text-center mt-2">
                מקסימום: {source === 'available' 
                  ? Math.min(balance?.available || 0, maxRobuxWithdrawal)
                  : balance?.bonus_bank || 0} R$
              </p>
            </div>
            
            {/* Quick Amount Buttons */}
            <div className="flex gap-2 mb-4">
              {[50, 100, 250].map(val => (
                <button
                  key={val}
                  onClick={() => setAmount(String(val))}
                  className="flex-1 py-2 rounded-lg bg-roblox-gray hover:bg-roblox-gray-light transition-colors"
                >
                  {val}
                </button>
              ))}
              <button
                onClick={() => setAmount(String(
                  source === 'available' 
                    ? Math.min(balance?.available || 0, maxRobuxWithdrawal)
                    : balance?.bonus_bank || 0
                ))}
                className="flex-1 py-2 rounded-lg bg-roblox-gray hover:bg-roblox-gray-light transition-colors"
              >
                הכל
              </button>
            </div>
            
            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-roblox-red text-sm mb-4">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            
            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 btn btn-secondary"
              >
                ביטול
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting || !amount}
                className="flex-1 btn btn-primary disabled:opacity-50"
              >
                {submitting ? 'שולח...' : 'בקשה'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
