import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getTasksForDate, updateTaskStatus, formatDate, getHebrewDay, formatHebrewDate } from '../../utils/api';
import { Check, Circle, AlertCircle, ChevronRight, ChevronLeft, Star, Calendar, Sparkles, Sun } from 'lucide-react';

export default function ChildTasks() {
  const { user } = useAuth();
  const [date, setDate] = useState(formatDate(new Date()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [showRoomCleanup, setShowRoomCleanup] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    loadTasks();
  }, [date]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const result = await getTasksForDate(date, user.id);
      setData(result);
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const changeDate = (days) => {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    // Don't allow future dates
    if (d <= new Date()) {
      setDate(formatDate(d));
    }
  };

  const handleTaskClick = async (task) => {
    // Room cleanup needs special handling
    if (task.category === 'room_cleanup') {
      setSelectedTask(task);
      setShowRoomCleanup(true);
      return;
    }

    // Cycle through statuses: pending -> complete -> partial -> pending
    const statusCycle = {
      'pending': 'complete',
      'complete': 'partial',
      'partial': 'pending'
    };
    
    const newStatus = statusCycle[task.status] || 'complete';
    
    setUpdating(task.id);
    try {
      await updateTaskStatus(task.id, newStatus, user.id);
      await loadTasks();
    } catch (error) {
      console.error('Error updating task:', error);
    } finally {
      setUpdating(null);
    }
  };

  const handleRoomCleanupSelect = async (level) => {
    if (!selectedTask) return;

    setUpdating(selectedTask.id);
    setShowRoomCleanup(false);

    try {
      await updateTaskStatus(selectedTask.id, 'complete', user.id, level);
      await loadTasks();
    } catch (error) {
      console.error('Error updating room cleanup:', error);
    } finally {
      setUpdating(null);
      setSelectedTask(null);
    }
  };

  const isToday = date === formatDate(new Date());
  const isFuture = new Date(date) > new Date();

  if (loading) {
    return (
      <div className="p-4">
        <div className="h-16 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="h-20 bg-roblox-dark rounded-xl mb-3 animate-pulse"></div>
        ))}
      </div>
    );
  }

  const completedCount = data?.tasks.filter(t => t.status === 'complete').length || 0;
  const partialCount = data?.tasks.filter(t => t.status === 'partial').length || 0;
  const totalCount = data?.tasks.length || 0;

  return (
    <div className="p-4">
      {/* Date Navigation */}
      <div className="flex items-center justify-between mb-4">
        <button 
          onClick={() => changeDate(-1)}
          className="p-2 rounded-xl bg-roblox-dark hover:bg-roblox-gray transition-colors"
        >
          <ChevronRight size={24} />
        </button>
        
        <div className="text-center">
          <p className="text-2xl font-bold">יום {getHebrewDay(date)}</p>
          <p className="text-roblox-gray-light">{formatHebrewDate(date)}</p>
          {isToday && (
            <span className="inline-block mt-1 px-2 py-0.5 bg-roblox-blue/20 text-roblox-blue text-xs rounded-full">
              היום
            </span>
          )}
        </div>
        
        <button 
          onClick={() => changeDate(1)}
          disabled={isToday || isFuture}
          className="p-2 rounded-xl bg-roblox-dark hover:bg-roblox-gray transition-colors disabled:opacity-30"
        >
          <ChevronLeft size={24} />
        </button>
      </div>

      {/* Holiday Banner */}
      {data?.isHoliday && (
        <div className="bg-gradient-to-r from-purple-600/30 to-pink-600/30 border border-purple-500/50 rounded-xl p-4 mb-4 text-center">
          <Sparkles className="inline-block mb-2 text-yellow-400" size={28} />
          <p className="text-xl font-bold">{data.holidayName || 'חג'}</p>
          <p className="text-sm text-purple-200">🎉 יום חופש ממשימות!</p>
        </div>
      )}

      {/* Vacation Banner */}
      {data?.isVacation && !data?.isHoliday && (
        <div className="bg-gradient-to-r from-cyan-600/20 to-blue-600/20 border border-cyan-500/30 rounded-xl p-3 mb-4 flex items-center gap-3">
          <Sun className="text-yellow-400" size={24} />
          <div>
            <p className="font-bold text-cyan-300">{data.vacationName || 'חופשה'}</p>
            <p className="text-xs text-cyan-200/70">משימות מותאמות לחופשה</p>
          </div>
        </div>
      )}

      {/* Special Day Info */}
      {data?.holidayName && !data?.isHoliday && (
        <div className="bg-roblox-dark/50 border border-roblox-gray rounded-xl p-3 mb-4 flex items-center gap-3">
          <Calendar className="text-roblox-blue" size={20} />
          <span className="text-sm">{data.holidayName}</span>
        </div>
      )}

      {/* No Tasks Message */}
      {data?.isHoliday && data?.tasks.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-6xl mb-4">🎊</p>
          <p className="text-xl font-bold mb-2">חג שמח!</p>
          <p className="text-roblox-gray-light">אין משימות היום - תהני!</p>
        </div>
      ) : (
        <>
          {/* Progress Summary */}
          <div className="bg-roblox-dark rounded-xl p-4 mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-roblox-gray-light">התקדמות</span>
              <span className="font-bold">{completedCount}/{totalCount}</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-bar-fill"
                style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
              />
            </div>
            <div className="flex justify-between mt-3 text-sm">
              <span className="text-roblox-green">הרווחת: {data?.totalEarned || 0} R$</span>
              <span className="text-roblox-gray-light">מקסימום: {data?.maxEarning || 50} R$</span>
            </div>
            {data?.dailyBonusEligible && (
              <div className="mt-2 text-center">
                <span className="inline-block bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full text-sm">
                  🌟 + בונוס {data.dailyBonus} R$!
                </span>
              </div>
            )}
          </div>

          {/* Task List */}
          <div className="space-y-3">
            {data?.tasks.map(task => (
              <button
                key={task.id}
                onClick={() => handleTaskClick(task)}
                disabled={updating === task.id || task.approved_by}
                className={`task-card w-full text-right ${task.status} ${
                  updating === task.id ? 'opacity-50' : ''
                } ${task.approved_by ? 'opacity-70 cursor-default' : ''}`}
              >
                <div className="flex items-center gap-4">
                  {/* Status Icon */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    task.status === 'complete' ? 'bg-roblox-green' :
                    task.status === 'partial' ? 'bg-roblox-yellow' :
                    'bg-roblox-gray'
                  }`}>
                    {task.status === 'complete' ? <Check size={20} /> :
                     task.status === 'partial' ? <AlertCircle size={20} /> :
                     <Circle size={20} />}
                  </div>
                  
                  {/* Task Info */}
                  <div className="flex-1">
                    <p className="font-medium">{task.title}</p>
                    {task.description && (
                      <p className="text-sm text-roblox-gray-light">{task.description}</p>
                    )}
                  </div>
                  
                  {/* Value */}
                  <div className="text-left">
                    {task.status !== 'pending' ? (
                      <span className={`font-bold ${
                        task.status === 'complete' ? 'text-roblox-green' : 'text-roblox-yellow'
                      }`}>
                        +{task.earned_value} R$
                      </span>
                    ) : (
                      <span className="text-roblox-gray-light">
                        {task.category === 'room_cleanup' ? '20-40' : task.base_value} R$
                      </span>
                    )}
                    
                    {task.approved_by && (
                      <p className="text-xs text-roblox-green mt-1">✓ אושר</p>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Legend */}
          <div className="mt-6 bg-roblox-dark rounded-xl p-4">
            <p className="text-sm text-roblox-gray-light mb-2">מקרא:</p>
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-roblox-green flex items-center justify-center">
                  <Check size={14} />
                </div>
                <span>בוצע</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-roblox-yellow flex items-center justify-center">
                  <AlertCircle size={14} />
                </div>
                <span>חלקי</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-roblox-gray flex items-center justify-center">
                  <Circle size={14} />
                </div>
                <span>לא בוצע</span>
              </div>
            </div>
            <p className="text-xs text-roblox-gray-light mt-3">
              לחצי על משימה כדי לשנות את הסטטוס שלה
            </p>
          </div>
        </>
      )}

      {/* Room Cleanup Modal */}
      {showRoomCleanup && (
        <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50">
          <div className="bg-roblox-darker w-full max-w-lg rounded-t-3xl p-6 animate-slide-up">
            <h3 className="text-xl font-bold mb-4 text-center">בחרי רמת סידור</h3>
            
            <div className="space-y-3">
              {data?.roomCleanupLevels.map(level => (
                <button
                  key={level.level}
                  onClick={() => handleRoomCleanupSelect(level.level)}
                  className="w-full bg-roblox-dark hover:bg-roblox-gray rounded-xl p-4 text-right transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Star size={16} className={
                          level.level === 'large' ? 'text-yellow-400' :
                          level.level === 'medium' ? 'text-gray-400' :
                          'text-orange-600'
                        } />
                        <span className="font-bold">{level.title}</span>
                      </div>
                      <p className="text-sm text-roblox-gray-light mt-1">{level.description}</p>
                    </div>
                    <span className="text-roblox-green font-bold text-lg">
                      +{level.value} R$
                    </span>
                  </div>
                </button>
              ))}
            </div>
            
            <button
              onClick={() => {
                setShowRoomCleanup(false);
                setSelectedTask(null);
              }}
              className="w-full mt-4 btn btn-secondary"
            >
              ביטול
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
