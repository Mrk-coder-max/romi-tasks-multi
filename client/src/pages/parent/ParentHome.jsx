import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getBalance, getTasksForDate, getWithdrawals, getFamilyChildren, formatDate, getHebrewDay } from '../../utils/api';
import { Users, CheckCircle, Wallet, TrendingUp, ChevronLeft, Clock, AlertTriangle, UserPlus } from 'lucide-react';

export default function ParentHome() {
  const { user, family, addChild } = useAuth();
  const [children, setChildren] = useState([]);
  const [childrenData, setChildrenData] = useState({});
  const [pendingWithdrawals, setPendingWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add child modal
  const [showAddChild, setShowAddChild] = useState(false);
  const [newChildName, setNewChildName] = useState('');
  const [newChildPin, setNewChildPin] = useState('');
  const [addingChild, setAddingChild] = useState(false);
  const [addError, setAddError] = useState('');

  const today = formatDate(new Date());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const childrenList = await getFamilyChildren(user.id);
      setChildren(childrenList);

      // Load data for each child
      const dataMap = {};
      let allPendingWithdrawals = [];

      for (const child of childrenList) {
        const [balanceData, tasksData, withdrawalsData] = await Promise.all([
          getBalance(child.id),
          getTasksForDate(today, child.id),
          getWithdrawals(child.id)
        ]);

        dataMap[child.id] = {
          balance: balanceData.balance,
          streak: balanceData.streak,
          tasks: tasksData
        };

        const pending = withdrawalsData.filter(w => w.status === 'pending');
        allPendingWithdrawals = [...allPendingWithdrawals, ...pending.map(w => ({ ...w, childName: child.name }))];
      }

      setChildrenData(dataMap);
      setPendingWithdrawals(allPendingWithdrawals);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddChild = async (e) => {
    e.preventDefault();
    if (!newChildName || newChildPin.length < 4) {
      setAddError('יש למלא שם וקוד PIN (לפחות 4 ספרות)');
      return;
    }

    setAddingChild(true);
    setAddError('');

    const result = await addChild(newChildName, newChildPin);
    if (result.success) {
      setShowAddChild(false);
      setNewChildName('');
      setNewChildPin('');
      await loadData();
    } else {
      setAddError(result.error);
    }

    setAddingChild(false);
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="h-32 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="h-24 bg-roblox-dark rounded-xl animate-pulse"></div>
          <div className="h-24 bg-roblox-dark rounded-xl animate-pulse"></div>
        </div>
      </div>
    );
  }

  // Calculate total pending tasks across all children
  const totalPendingTasks = Object.values(childrenData).reduce((sum, data) => {
    return sum + (data.tasks?.tasks.filter(t =>
      (t.status === 'complete' || t.status === 'partial') && !t.approved_by
    ).length || 0);
  }, 0);

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-roblox-blue rounded-2xl flex items-center justify-center">
            <Users size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{family?.name}</h1>
            <p className="text-roblox-gray-light">יום {getHebrewDay(today)}</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddChild(true)}
          className="p-3 bg-roblox-green rounded-xl hover:bg-green-600 transition-colors"
          title="הוסף ילד"
        >
          <UserPlus size={24} />
        </button>
      </div>

      {/* Alerts */}
      {(totalPendingTasks > 0 || pendingWithdrawals.length > 0) && (
        <div className="space-y-2">
          {totalPendingTasks > 0 && (
            <Link to="/approve">
              <div className="bg-roblox-yellow/20 border border-roblox-yellow/50 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="text-roblox-yellow" size={24} />
                  <div>
                    <p className="font-medium">{totalPendingTasks} משימות ממתינות לאישור</p>
                    <p className="text-sm text-roblox-gray-light">מהיום</p>
                  </div>
                </div>
                <ChevronLeft size={20} className="text-roblox-gray-light" />
              </div>
            </Link>
          )}

          {pendingWithdrawals.length > 0 && (
            <Link to="/withdrawals">
              <div className="bg-roblox-blue/20 border border-roblox-blue/50 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Wallet className="text-roblox-blue" size={24} />
                  <div>
                    <p className="font-medium">{pendingWithdrawals.length} בקשות משיכה</p>
                    <p className="text-sm text-roblox-gray-light">ממתינות לאישור</p>
                  </div>
                </div>
                <ChevronLeft size={20} className="text-roblox-gray-light" />
              </div>
            </Link>
          )}
        </div>
      )}

      {/* Children Cards */}
      {children.length === 0 ? (
        <div className="text-center py-10 bg-roblox-dark rounded-2xl">
          <Users size={48} className="text-roblox-gray-light mx-auto mb-4" />
          <p className="text-lg font-medium mb-2">אין ילדים עדיין</p>
          <p className="text-roblox-gray-light mb-4">הוסף ילדים כדי להתחיל</p>
          <button
            onClick={() => setShowAddChild(true)}
            className="btn btn-primary inline-flex items-center gap-2"
          >
            <UserPlus size={20} />
            הוסף ילד
          </button>
        </div>
      ) : (
        children.map(child => {
          const data = childrenData[child.id];
          const balance = data?.balance;
          const streak = data?.streak;
          const tasks = data?.tasks;

          const completedTasks = tasks?.tasks.filter(t => t.status === 'complete').length || 0;
          const totalTasks = tasks?.tasks.length || 0;
          const pendingTasks = tasks?.tasks.filter(t =>
            (t.status === 'complete' || t.status === 'partial') && !t.approved_by
          ).length || 0;

          return (
            <div key={child.id} className="bg-roblox-dark rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <span>👧</span> {child.name}
                </h3>
                {streak && streak.current_streak > 0 && (
                  <span className="text-orange-500 flex items-center gap-1">
                    🔥 {streak.current_streak} ימים
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-black/30 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-roblox-blue">{balance?.available || 0}</p>
                  <p className="text-xs text-roblox-gray-light">זמין</p>
                </div>
                <div className="bg-black/30 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-roblox-green">{balance?.bonus_bank || 0}</p>
                  <p className="text-xs text-roblox-gray-light">בנק בונוס</p>
                </div>
                <div className="bg-black/30 rounded-xl p-3 text-center">
                  <p className="text-xl font-bold text-roblox-yellow">{balance?.pending || 0}</p>
                  <p className="text-xs text-roblox-gray-light">ממתין</p>
                </div>
              </div>

              {/* Today's Progress */}
              <div className="flex justify-between items-center mb-2">
                <span className="text-roblox-gray-light text-sm">היום</span>
                <span className="font-bold text-sm">{completedTasks}/{totalTasks}</span>
              </div>

              <div className="progress-bar mb-3">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0}%` }}
                />
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-roblox-green">
                  +{tasks?.totalEarned || 0} R$
                </span>
                {pendingTasks > 0 && (
                  <span className="text-roblox-yellow">
                    {pendingTasks} ממתינים לאישור
                  </span>
                )}
              </div>
            </div>
          );
        })
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link to="/approve" className="btn btn-primary text-center">
          <CheckCircle size={20} className="inline mr-2" />
          אישור משימות
        </Link>
        <Link to="/reports" className="btn btn-secondary text-center">
          <TrendingUp size={20} className="inline mr-2" />
          דוחות
        </Link>
      </div>

      {/* Add Child Modal */}
      {showAddChild && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">
              <UserPlus className="inline-block ml-2" size={20} />
              הוספת ילד/ה
            </h3>

            <form onSubmit={handleAddChild} className="space-y-4">
              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">שם הילד/ה</label>
                <input
                  type="text"
                  value={newChildName}
                  onChange={(e) => setNewChildName(e.target.value)}
                  placeholder="למשל: דני"
                  className="w-full bg-roblox-dark rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                />
              </div>

              <div>
                <label className="text-sm text-roblox-gray-light block mb-2">קוד PIN (4+ ספרות)</label>
                <input
                  type="password"
                  value={newChildPin}
                  onChange={(e) => setNewChildPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="****"
                  className="w-full bg-roblox-dark rounded-xl p-4 text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-roblox-blue"
                  dir="ltr"
                />
              </div>

              {addError && (
                <p className="text-roblox-red text-sm text-center">{addError}</p>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddChild(false);
                    setAddError('');
                  }}
                  className="flex-1 btn btn-secondary"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={addingChild}
                  className="flex-1 btn btn-primary disabled:opacity-50"
                >
                  {addingChild ? 'מוסיף...' : 'הוסף ילד/ה'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
