import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getWeeklySummary, getWeekStart, getHebrewDay, formatHebrewDate } from '../../utils/api';
import { ChevronRight, ChevronLeft, Check, AlertCircle, X } from 'lucide-react';

export default function ChildHistory() {
  const { user } = useAuth();
  const [weekStart, setWeekStart] = useState(getWeekStart(new Date()));
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWeek();
  }, [weekStart]);

  const loadWeek = async () => {
    setLoading(true);
    try {
      const data = await getWeeklySummary(weekStart, user.id);
      setSummary(data);
    } catch (error) {
      console.error('Error loading week:', error);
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

  if (loading) {
    return (
      <div className="p-4">
        <div className="h-16 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        <div className="h-40 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-roblox-dark rounded-xl mb-3 animate-pulse"></div>
        ))}
      </div>
    );
  }

  const days = Object.entries(summary?.byDay || {}).sort((a, b) => 
    new Date(a[0]) - new Date(b[0])
  );

  return (
    <div className="p-4">
      {/* Week Navigation */}
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={() => changeWeek(-1)}
          className="p-2 rounded-xl bg-roblox-dark hover:bg-roblox-gray transition-colors"
        >
          <ChevronRight size={24} />
        </button>
        
        <div className="text-center">
          <p className="text-lg font-bold">
            {formatHebrewDate(summary?.startDate)} - {formatHebrewDate(summary?.endDate)}
          </p>
          {isCurrentWeek && (
            <span className="inline-block mt-1 px-2 py-0.5 bg-roblox-blue/20 text-roblox-blue text-xs rounded-full">
              השבוע
            </span>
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

      {/* Weekly Summary */}
      <div className="bg-gradient-to-br from-roblox-dark to-roblox-darker rounded-2xl p-5 mb-4">
        <h3 className="text-lg font-bold mb-4">סיכום שבועי</h3>
        
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-black/30 rounded-xl p-3">
            <p className="text-roblox-gray-light text-sm">הרווחת</p>
            <p className="text-2xl font-bold text-roblox-green">
              {summary?.totalEarned || 0} R$
            </p>
          </div>
          <div className="bg-black/30 rounded-xl p-3">
            <p className="text-roblox-gray-light text-sm">ליתרה</p>
            <p className="text-2xl font-bold text-roblox-blue">
              {summary?.paid || 0} R$
            </p>
          </div>
        </div>
        
        {summary?.toBank > 0 && (
          <div className="bg-roblox-green/20 rounded-xl p-3 text-center">
            <p className="text-roblox-green">
              🏦 {summary.toBank} R$ נכנסו לבנק הבונוס!
            </p>
          </div>
        )}
        
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-roblox-gray-light">התקדמות לתקרה ({summary?.cap} R$)</span>
            <span>{Math.min(100, Math.round((summary?.totalEarned / summary?.cap) * 100))}%</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-bar-fill"
              style={{ width: `${Math.min(100, (summary?.totalEarned / summary?.cap) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Daily Breakdown */}
      <h3 className="font-bold mb-3">פירוט יומי</h3>
      <div className="space-y-3">
        {days.map(([date, tasks]) => {
          const completed = tasks.filter(t => t.status === 'complete').length;
          const partial = tasks.filter(t => t.status === 'partial').length;
          const total = tasks.length;
          const earned = tasks.reduce((sum, t) => sum + (t.earned_value || 0), 0);
          
          return (
            <div key={date} className="bg-roblox-dark rounded-xl p-4">
              <div className="flex justify-between items-center mb-2">
                <div>
                  <p className="font-medium">יום {getHebrewDay(date)}</p>
                  <p className="text-sm text-roblox-gray-light">{formatHebrewDate(date)}</p>
                </div>
                <span className={`font-bold ${earned > 0 ? 'text-roblox-green' : 'text-roblox-gray-light'}`}>
                  +{earned} R$
                </span>
              </div>
              
              <div className="flex gap-2">
                {tasks.map(task => (
                  <div
                    key={task.id}
                    title={task.title}
                    className={`w-8 h-8 rounded flex items-center justify-center ${
                      task.status === 'complete' ? 'bg-roblox-green' :
                      task.status === 'partial' ? 'bg-roblox-yellow' :
                      'bg-roblox-gray'
                    }`}
                  >
                    {task.status === 'complete' ? <Check size={14} /> :
                     task.status === 'partial' ? <AlertCircle size={14} /> :
                     <X size={14} />}
                  </div>
                ))}
              </div>
              
              <p className="text-xs text-roblox-gray-light mt-2">
                {completed} מלא • {partial} חלקי • {total - completed - partial} לא בוצע
              </p>
            </div>
          );
        })}
        
        {days.length === 0 && (
          <div className="text-center py-8 text-roblox-gray-light">
            אין נתונים לשבוע זה
          </div>
        )}
      </div>
    </div>
  );
}
