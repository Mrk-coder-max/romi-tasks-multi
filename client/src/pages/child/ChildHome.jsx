import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getBalance, getTasksForDate, formatDate, getHebrewDay, formatHebrewDate } from '../../utils/api';
import { Flame, TrendingUp, Wallet, ChevronLeft, Sparkles } from 'lucide-react';

export default function ChildHome() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(null);
  const [streak, setStreak] = useState(null);
  const [todayData, setTodayData] = useState(null);
  const [loading, setLoading] = useState(true);

  const today = formatDate(new Date());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [balanceData, tasksData] = await Promise.all([
        getBalance(user.id),
        getTasksForDate(today, user.id)
      ]);
      setBalance(balanceData.balance);
      setStreak(balanceData.streak);
      setTodayData(tasksData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 animate-pulse">
        <div className="h-40 bg-roblox-dark rounded-2xl mb-4"></div>
        <div className="h-32 bg-roblox-dark rounded-2xl mb-4"></div>
        <div className="h-20 bg-roblox-dark rounded-2xl"></div>
      </div>
    );
  }

  const completedTasks = todayData?.tasks.filter(t => t.status === 'complete').length || 0;
  const totalTasks = todayData?.tasks.length || 0;
  const progressPercent = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  const totalBalance = (balance?.available || 0) + (balance?.bonus_bank || 0);

  return (
    <div className="p-4 space-y-4 animate-slide-up">
      {/* Welcome */}
      <div className="text-center py-4">
        <p className="text-roblox-gray-light">שלום</p>
        <h1 className="text-3xl font-bold">{user.name} 👋</h1>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-roblox-blue to-blue-700 rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10">
          <div className="absolute top-4 left-4 w-20 h-20 border-4 border-white rounded-xl rotate-12"></div>
          <div className="absolute bottom-4 right-4 w-16 h-16 border-4 border-white rounded-xl -rotate-12"></div>
        </div>
        
        <div className="relative">
          <p className="text-blue-100 text-sm mb-1">היתרה שלי</p>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-bold">{totalBalance.toLocaleString()}</span>
            <span className="text-xl text-blue-100">R$</span>
          </div>
          
          <div className="flex gap-4 mt-4">
            <div className="bg-white/20 rounded-xl px-4 py-2 flex-1">
              <p className="text-xs text-blue-100">זמין</p>
              <p className="text-lg font-semibold">{balance?.available || 0}</p>
            </div>
            <div className="bg-white/20 rounded-xl px-4 py-2 flex-1">
              <p className="text-xs text-blue-100">בנק בונוס</p>
              <p className="text-lg font-semibold">{balance?.bonus_bank || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Streak */}
      {streak && streak.current_streak > 0 && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Flame size={32} className="animate-bounce-slow" />
            <div>
              <p className="font-bold text-lg">{streak.current_streak} ימים רצופים!</p>
              <p className="text-sm text-orange-100">שיא: {streak.longest_streak} ימים</p>
            </div>
          </div>
          <Sparkles size={24} className="text-yellow-300" />
        </div>
      )}

      {/* Today's Progress */}
      <Link to="/tasks" className="block">
        <div className="bg-roblox-dark rounded-2xl p-5 hover:bg-roblox-gray transition-colors">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-roblox-gray-light text-sm">
                יום {getHebrewDay(today)} • {formatHebrewDate(today)}
              </p>
              <p className="font-semibold text-lg">המשימות של היום</p>
            </div>
            <ChevronLeft size={24} className="text-roblox-gray-light" />
          </div>
          
          <div className="progress-bar mb-2">
            <div 
              className="progress-bar-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-roblox-gray-light text-sm">
              {completedTasks} מתוך {totalTasks} משימות
            </span>
            <span className="text-roblox-green font-semibold">
              +{todayData?.totalEarned || 0} R$
            </span>
          </div>
          
          {todayData?.dailyBonusEligible && (
            <div className="mt-3 bg-roblox-green/20 rounded-lg p-2 text-center">
              <p className="text-roblox-green text-sm font-medium">
                🎉 בונוס יומי: +{todayData.dailyBonus} R$
              </p>
            </div>
          )}
        </div>
      </Link>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-roblox-dark rounded-xl p-4">
          <TrendingUp size={24} className="text-roblox-green mb-2" />
          <p className="text-2xl font-bold">{balance?.total_earned_all_time || 0}</p>
          <p className="text-xs text-roblox-gray-light">הרווחת עד היום</p>
        </div>
        <div className="bg-roblox-dark rounded-xl p-4">
          <Wallet size={24} className="text-roblox-blue mb-2" />
          <p className="text-2xl font-bold">{balance?.total_withdrawn_robux || 0}</p>
          <p className="text-xs text-roblox-gray-light">משכת לרובלוקס</p>
        </div>
      </div>

      {/* Withdraw Button */}
      {balance?.available >= 50 && (
        <Link to="/withdraw" className="block">
          <button className="w-full btn btn-primary flex items-center justify-center gap-2">
            <Wallet size={20} />
            משיכה
          </button>
        </Link>
      )}
    </div>
  );
}
