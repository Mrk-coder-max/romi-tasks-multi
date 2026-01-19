import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getWeeklySummary, getBalance, getWeekStart, formatHebrewDate, getFamilyChildren } from '../../utils/api';
import { TrendingUp, Calendar, Award, ChevronRight, ChevronLeft, BarChart3, Users } from 'lucide-react';

export default function ParentReports() {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()));
  const [summary, setSummary] = useState(null);
  const [balance, setBalance] = useState(null);
  const [weekHistory, setWeekHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadChildren();
  }, []);

  useEffect(() => {
    if (selectedChild) {
      loadData();
    }
  }, [weekStart, selectedChild]);

  const loadChildren = async () => {
    try {
      const childrenList = await getFamilyChildren(user.id);
      setChildren(childrenList);
      if (childrenList.length > 0) {
        setSelectedChild(childrenList[0]);
      }
    } catch (error) {
      console.error('Error loading children:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    if (!selectedChild) return;

    setLoading(true);
    try {
      const [summaryData, balanceData] = await Promise.all([
        getWeeklySummary(weekStart, selectedChild.id),
        getBalance(selectedChild.id)
      ]);
      setSummary(summaryData);
      setBalance(balanceData.balance);

      // Load last 4 weeks for comparison
      const history = [];
      let currentWeek = getWeekStart(new Date());
      for (let i = 0; i < 4; i++) {
        try {
          const weekData = await getWeeklySummary(currentWeek, selectedChild.id);
          history.push({
            start: currentWeek,
            ...weekData
          });
        } catch (e) {
          // Week might not have data
        }
        const d = new Date(currentWeek);
        d.setDate(d.getDate() - 7);
        currentWeek = d.toISOString().split('T')[0];
      }
      setWeekHistory(history);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const changeWeek = (weeks) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + (weeks * 7));
    if (d <= new Date()) {
      setWeekStart(d.toISOString().split('T')[0]);
    }
  };

  const isCurrentWeek = weekStart === getWeekStart(new Date());

  if (loading && children.length === 0) {
    return (
      <div className="p-4">
        <div className="h-40 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        <div className="h-60 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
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

  const days = Object.entries(summary?.byDay || {}).sort((a, b) =>
    new Date(a[0]) - new Date(b[0])
  );

  // Calculate stats
  const totalTasks = days.reduce((sum, [_, tasks]) => sum + tasks.length, 0);
  const completedTasks = days.reduce((sum, [_, tasks]) =>
    sum + tasks.filter(t => t.status === 'complete').length, 0
  );
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Max value for chart scaling
  const maxDailyEarned = Math.max(
    ...days.map(([_, tasks]) => tasks.reduce((sum, t) => sum + (t.earned_value || 0), 0)),
    50
  );

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">דוחות וסטטיסטיקות</h1>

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

      {loading ? (
        <div className="space-y-4">
          <div className="h-40 bg-roblox-dark rounded-xl animate-pulse"></div>
          <div className="h-60 bg-roblox-dark rounded-xl animate-pulse"></div>
        </div>
      ) : (
        <>
          {/* Overall Stats */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-gradient-to-br from-roblox-blue to-blue-700 rounded-xl p-4">
              <TrendingUp size={24} className="mb-2 opacity-80" />
              <p className="text-3xl font-bold">{balance?.total_earned_all_time || 0}</p>
              <p className="text-sm text-blue-100">סה״כ רווח</p>
            </div>
            <div className="bg-gradient-to-br from-roblox-green to-green-700 rounded-xl p-4">
              <Award size={24} className="mb-2 opacity-80" />
              <p className="text-3xl font-bold">{balance?.total_withdrawn_robux || 0}</p>
              <p className="text-sm text-green-100">סה״כ משיכות</p>
            </div>
          </div>

          {/* Week Navigation */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => changeWeek(-1)}
              className="p-2 rounded-xl bg-roblox-dark hover:bg-roblox-gray transition-colors"
            >
              <ChevronRight size={24} />
            </button>

            <div className="text-center">
              <p className="font-bold">
                {formatHebrewDate(summary?.startDate)} - {formatHebrewDate(summary?.endDate)}
              </p>
              {isCurrentWeek && (
                <span className="text-xs text-roblox-blue">השבוע</span>
              )}
            </div>

            <button
              onClick={() => changeWeek(1)}
              disabled={isCurrentWeek}
              className="p-2 rounded-xl bg-roblox-dark hover:bg-roblox-gray transition-colors disabled:opacity-30"
            >
              <ChevronLeft size={24} />
            </button>
          </div>

          {/* Weekly Summary Card */}
          <div className="bg-roblox-dark rounded-2xl p-5 mb-6">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Calendar size={20} />
              סיכום שבועי
            </h3>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-black/30 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-roblox-green">{summary?.totalEarned || 0}</p>
                <p className="text-xs text-roblox-gray-light">רווח</p>
              </div>
              <div className="bg-black/30 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-roblox-blue">{summary?.paid || 0}</p>
                <p className="text-xs text-roblox-gray-light">ליתרה</p>
              </div>
              <div className="bg-black/30 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-roblox-yellow">{summary?.toBank || 0}</p>
                <p className="text-xs text-roblox-gray-light">לבנק</p>
              </div>
            </div>

            <div className="flex justify-between items-center text-sm">
              <span className="text-roblox-gray-light">אחוז ביצוע:</span>
              <span className={`font-bold ${
                completionRate >= 80 ? 'text-roblox-green' :
                completionRate >= 60 ? 'text-roblox-yellow' :
                'text-roblox-red'
              }`}>
                {completionRate}%
              </span>
            </div>
            <div className="progress-bar mt-2">
              <div
                className={`h-full rounded-full transition-all ${
                  completionRate >= 80 ? 'bg-roblox-green' :
                  completionRate >= 60 ? 'bg-roblox-yellow' :
                  'bg-roblox-red'
                }`}
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>

          {/* Daily Chart */}
          <div className="bg-roblox-dark rounded-2xl p-5 mb-6">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <BarChart3 size={20} />
              גרף יומי
            </h3>

            <div className="flex items-end justify-around h-40 gap-2">
              {['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'].map((dayName, index) => {
                const dayData = days.find(([date]) => new Date(date).getDay() === index);
                const earned = dayData
                  ? dayData[1].reduce((sum, t) => sum + (t.earned_value || 0), 0)
                  : 0;
                const heightPercent = (earned / maxDailyEarned) * 100;

                return (
                  <div key={index} className="flex flex-col items-center flex-1">
                    <span className="text-xs text-roblox-gray-light mb-1">
                      {earned > 0 ? earned : ''}
                    </span>
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        earned > 40 ? 'bg-roblox-green' :
                        earned > 20 ? 'bg-roblox-blue' :
                        earned > 0 ? 'bg-roblox-yellow' :
                        'bg-roblox-gray'
                      }`}
                      style={{ height: `${Math.max(heightPercent, 5)}%` }}
                    />
                    <span className="text-xs mt-2 text-roblox-gray-light">{dayName}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Week Comparison */}
          <div className="bg-roblox-dark rounded-2xl p-5">
            <h3 className="font-bold mb-4">השוואת 4 שבועות אחרונים</h3>

            <div className="space-y-3">
              {weekHistory.map((week, index) => (
                <div key={week.start} className="flex items-center gap-3">
                  <div className="w-24 text-sm text-roblox-gray-light">
                    {index === 0 ? 'השבוע' : `לפני ${index} ${index === 1 ? 'שבוע' : 'שבועות'}`}
                  </div>
                  <div className="flex-1">
                    <div className="h-6 bg-black/30 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-roblox-blue rounded-full flex items-center justify-end px-2"
                        style={{ width: `${Math.min(100, (week.totalEarned / 250) * 100)}%` }}
                      >
                        <span className="text-xs font-medium">{week.totalEarned}</span>
                      </div>
                    </div>
                  </div>
                  <div className="w-16 text-left text-sm">
                    <span className={week.totalEarned >= 200 ? 'text-roblox-green' : 'text-roblox-gray-light'}>
                      {Math.round((week.totalEarned / 250) * 100)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Projection */}
          <div className="mt-6 bg-roblox-blue/10 border border-roblox-blue/30 rounded-xl p-4">
            <p className="text-sm text-roblox-blue">
              📊 ממוצע שבועי: {Math.round(weekHistory.reduce((sum, w) => sum + w.totalEarned, 0) / Math.max(weekHistory.length, 1))} R$
            </p>
            <p className="text-xs text-roblox-gray-light mt-1">
              צפי חודשי: ~{Math.round(weekHistory.reduce((sum, w) => sum + w.totalEarned, 0) / Math.max(weekHistory.length, 1) * 4)} R$
            </p>
          </div>
        </>
      )}
    </div>
  );
}
