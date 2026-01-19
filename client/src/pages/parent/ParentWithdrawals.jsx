import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getWithdrawals, approveWithdrawal, completeWithdrawal, getSettings, getFamilyChildren } from '../../utils/api';
import { Check, X, Gamepad2, Banknote, Clock, CheckCircle, XCircle, Users } from 'lucide-react';

export default function ParentWithdrawals() {
  const { user, family } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [withdrawals, setWithdrawals] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    loadChildren();
  }, []);

  useEffect(() => {
    if (selectedChild) {
      loadData();
    }
  }, [selectedChild]);

  const loadChildren = async () => {
    try {
      const childrenList = await getFamilyChildren(user.id);
      setChildren(childrenList);
      if (childrenList.length > 0) {
        setSelectedChild(childrenList[0]);
      }

      // Also load settings
      const settingsData = await getSettings(family.id);
      setSettings(settingsData);
    } catch (error) {
      console.error('Error loading children:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    if (!selectedChild) return;

    try {
      const withdrawalsData = await getWithdrawals(selectedChild.id);
      setWithdrawals(withdrawalsData);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleApprove = async (id, approved) => {
    setProcessing(id);
    try {
      await approveWithdrawal(id, user.id, approved);
      await loadData();
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setProcessing(null);
    }
  };

  const handleComplete = async (id) => {
    setProcessing(id);
    try {
      await completeWithdrawal(id);
      await loadData();
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <div className="p-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-32 bg-roblox-dark rounded-xl mb-3 animate-pulse"></div>
        ))}
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div className="p-4 text-center py-10">
        <Users size={48} className="text-roblox-gray-light mx-auto mb-4" />
        <p className="text-lg font-medium mb-2">אין ילדים עדיין</p>
        <p className="text-roblox-gray-light">הוסף ילדים מעמוד הבית</p>
      </div>
    );
  }

  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');
  const approvedWithdrawals = withdrawals.filter(w => w.status === 'approved');
  const completedWithdrawals = withdrawals.filter(w => w.status === 'completed' || w.status === 'rejected');

  const cashRate = parseInt(settings.robux_to_cash_rate) || 4;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">בקשות משיכה</h1>

      {/* Child Selector */}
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
              👧 {child.name}
            </button>
          ))}
        </div>
      )}

      {/* Pending */}
      {pendingWithdrawals.length > 0 && (
        <>
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <Clock size={18} className="text-roblox-yellow" />
            ממתינות לאישור ({pendingWithdrawals.length})
          </h3>
          <div className="space-y-3 mb-6">
            {pendingWithdrawals.map(w => (
              <div key={w.id} className="bg-roblox-dark rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {w.type === 'robux' ? (
                      <div className="w-10 h-10 bg-roblox-blue rounded-xl flex items-center justify-center">
                        <Gamepad2 size={20} />
                      </div>
                    ) : (
                      <div className="w-10 h-10 bg-roblox-green rounded-xl flex items-center justify-center">
                        <Banknote size={20} />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">
                        {w.type === 'robux' ? 'משיכה לרובלוקס' : 'המרה לכסף'}
                      </p>
                      <p className="text-sm text-roblox-gray-light">
                        מקור: {w.source === 'available' ? 'יתרה זמינה' : 'בנק בונוס'}
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="text-xl font-bold">{w.amount_robux} R$</p>
                    {w.type === 'cash' && (
                      <p className="text-sm text-roblox-green">{w.amount_cash} ₪</p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-roblox-gray-light mb-3">
                  {new Date(w.requested_at).toLocaleString('he-IL')}
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(w.id, true)}
                    disabled={processing === w.id}
                    className="flex-1 btn btn-success text-sm py-2 flex items-center justify-center gap-2"
                  >
                    <Check size={18} />
                    אישור
                  </button>
                  <button
                    onClick={() => handleApprove(w.id, false)}
                    disabled={processing === w.id}
                    className="flex-1 btn bg-roblox-red text-white text-sm py-2 flex items-center justify-center gap-2"
                  >
                    <X size={18} />
                    דחייה
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Approved - waiting for completion */}
      {approvedWithdrawals.length > 0 && (
        <>
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <CheckCircle size={18} className="text-roblox-blue" />
            אושרו - ממתינות לביצוע ({approvedWithdrawals.length})
          </h3>
          <div className="space-y-3 mb-6">
            {approvedWithdrawals.map(w => (
              <div key={w.id} className="bg-roblox-dark rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {w.type === 'robux' ? (
                      <Gamepad2 size={24} className="text-roblox-blue" />
                    ) : (
                      <Banknote size={24} className="text-roblox-green" />
                    )}
                    <div>
                      <p className="font-bold">{w.amount_robux} R$</p>
                      {w.type === 'cash' && (
                        <p className="text-sm text-roblox-green">{w.amount_cash} ₪</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleComplete(w.id)}
                    disabled={processing === w.id}
                    className="btn btn-primary text-sm py-2"
                  >
                    {processing === w.id ? '...' : 'בוצע ✓'}
                  </button>
                </div>
                <p className="text-xs text-roblox-gray-light">
                  {w.type === 'robux'
                    ? `💡 יש להעביר רובקס ל${selectedChild?.name} ברובלוקס`
                    : `💡 יש לתת ל${selectedChild?.name} את הכסף`
                  }
                </p>
              </div>
            ))}
          </div>
        </>
      )}

      {pendingWithdrawals.length === 0 && approvedWithdrawals.length === 0 && (
        <div className="bg-roblox-green/20 border border-roblox-green/30 rounded-xl p-4 text-center mb-6">
          <Check size={32} className="text-roblox-green mx-auto mb-2" />
          <p className="text-roblox-green font-medium">אין בקשות ממתינות</p>
        </div>
      )}

      {/* History */}
      {completedWithdrawals.length > 0 && (
        <>
          <h3 className="font-bold mb-3">היסטוריה</h3>
          <div className="space-y-2">
            {completedWithdrawals.slice(0, 20).map(w => (
              <div key={w.id} className="bg-roblox-dark rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {w.status === 'completed' ? (
                    <CheckCircle size={20} className="text-roblox-green" />
                  ) : (
                    <XCircle size={20} className="text-roblox-red" />
                  )}
                  <div>
                    <p className="text-sm font-medium">
                      {w.amount_robux} R$
                      {w.type === 'cash' && ` (${w.amount_cash} ₪)`}
                    </p>
                    <p className="text-xs text-roblox-gray-light">
                      {new Date(w.requested_at).toLocaleDateString('he-IL')}
                    </p>
                  </div>
                </div>
                <span className={`text-xs ${
                  w.status === 'completed' ? 'text-roblox-green' : 'text-roblox-red'
                }`}>
                  {w.status === 'completed' ? 'הושלם' : 'נדחה'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Info */}
      <div className="mt-6 bg-roblox-blue/10 border border-roblox-blue/30 rounded-xl p-4">
        <p className="text-sm text-roblox-blue">
          💡 שער המרה: {cashRate} R$ = 1 ₪
        </p>
      </div>
    </div>
  );
}
