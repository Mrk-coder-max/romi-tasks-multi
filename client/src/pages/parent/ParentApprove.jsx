import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getTasksForDate, approveTask, approveAllTasks, getFamilyChildren, formatDate, getHebrewDay, formatHebrewDate } from '../../utils/api';
import { Check, X, ChevronRight, ChevronLeft, CheckCheck, AlertCircle, Users } from 'lucide-react';

export default function ParentApprove() {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [date, setDate] = useState(formatDate(new Date()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(null);

  useEffect(() => {
    loadChildren();
  }, []);

  useEffect(() => {
    if (selectedChild) {
      loadTasks();
    }
  }, [date, selectedChild]);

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

  const loadTasks = async () => {
    if (!selectedChild) return;

    setLoading(true);
    try {
      const result = await getTasksForDate(date, selectedChild.id);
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
    if (d <= new Date()) {
      setDate(formatDate(d));
    }
  };

  const handleApprove = async (taskId, approved, changeToPartial = false) => {
    setApproving(taskId);
    try {
      await approveTask(taskId, user.id, approved, '', changeToPartial, selectedChild.id);
      await loadTasks();
    } catch (error) {
      console.error('Error approving task:', error);
    } finally {
      setApproving(null);
    }
  };

  const handleApproveAll = async () => {
    setApproving('all');
    try {
      await approveAllTasks(date, user.id, selectedChild.id);
      await loadTasks();
    } catch (error) {
      console.error('Error approving all:', error);
    } finally {
      setApproving(null);
    }
  };

  const isToday = date === formatDate(new Date());

  if (loading && children.length === 0) {
    return (
      <div className="p-4">
        <div className="h-16 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="h-20 bg-roblox-dark rounded-xl mb-3 animate-pulse"></div>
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

  const pendingTasks = data?.tasks.filter(t =>
    (t.status === 'complete' || t.status === 'partial') && !t.approved_by
  ) || [];

  const approvedTasks = data?.tasks.filter(t => t.approved_by) || [];
  const allTasks = data?.tasks || [];

  return (
    <div className="p-4">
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

      {/* Date Navigation */}
      <div className="flex items-center justify-between mb-6">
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
          disabled={isToday}
          className="p-2 rounded-xl bg-roblox-dark hover:bg-roblox-gray transition-colors disabled:opacity-30"
        >
          <ChevronLeft size={24} />
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-roblox-dark rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : (
        <>
          {/* Approve All Button */}
          {pendingTasks.length > 1 && (
            <button
              onClick={handleApproveAll}
              disabled={approving === 'all'}
              className="w-full btn btn-success mb-4 flex items-center justify-center gap-2"
            >
              <CheckCheck size={20} />
              {approving === 'all' ? 'מאשר...' : `אשר הכל (${pendingTasks.length})`}
            </button>
          )}

          {/* Pending Tasks */}
          {pendingTasks.length > 0 && (
            <>
              <h3 className="font-bold mb-3 flex items-center gap-2">
                <AlertCircle size={18} className="text-roblox-yellow" />
                ממתינות לאישור ({pendingTasks.length})
              </h3>
              <div className="space-y-3 mb-6">
                {pendingTasks.map(task => (
                  <div key={task.id} className="bg-roblox-dark rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-medium">{task.title}</p>
                        <p className={`text-sm ${
                          task.status === 'complete' ? 'text-roblox-green' : 'text-roblox-yellow'
                        }`}>
                          {task.status === 'complete' ? 'בוצע מלא' : 'בוצע חלקית'} • {task.earned_value} R$
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(task.id, true)}
                        disabled={approving === task.id}
                        className="flex-1 btn btn-success text-sm py-2 flex items-center justify-center gap-2"
                      >
                        <Check size={18} />
                        אישור
                      </button>
                      {task.status === 'complete' && (
                        <button
                          onClick={() => handleApprove(task.id, true, true)}
                          disabled={approving === task.id}
                          className="flex-1 btn bg-orange-500 text-white text-sm py-2 flex items-center justify-center gap-2"
                        >
                          <Check size={18} />
                          חלקי
                        </button>
                      )}
                      <button
                        onClick={() => handleApprove(task.id, false)}
                        disabled={approving === task.id}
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

          {pendingTasks.length === 0 && (
            <div className="bg-roblox-green/20 border border-roblox-green/30 rounded-xl p-4 text-center mb-6">
              <Check size={32} className="text-roblox-green mx-auto mb-2" />
              <p className="text-roblox-green font-medium">אין משימות ממתינות לאישור</p>
            </div>
          )}

          {/* All Tasks Overview */}
          <h3 className="font-bold mb-3">כל המשימות ({allTasks.length})</h3>
          <div className="space-y-2">
            {allTasks.map(task => (
              <div
                key={task.id}
                className={`bg-roblox-dark rounded-xl p-3 flex items-center justify-between ${
                  task.status === 'pending' ? 'opacity-50' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    task.approved_by ? 'bg-roblox-green' :
                    task.status === 'complete' ? 'bg-roblox-yellow' :
                    task.status === 'partial' ? 'bg-orange-500' :
                    'bg-roblox-gray'
                  }`}>
                    {task.approved_by ? <Check size={16} /> :
                     task.status === 'complete' || task.status === 'partial' ? <AlertCircle size={16} /> :
                     <X size={16} />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{task.title}</p>
                    <p className="text-xs text-roblox-gray-light">
                      {task.approved_by ? 'אושר ✓' :
                       task.status === 'complete' ? 'ממתין' :
                       task.status === 'partial' ? 'חלקי' :
                       'לא בוצע'}
                    </p>
                  </div>
                </div>
                <span className={`font-bold text-sm ${
                  task.earned_value > 0 ? 'text-roblox-green' : 'text-roblox-gray-light'
                }`}>
                  {task.earned_value > 0 ? `+${task.earned_value}` : task.base_value} R$
                </span>
              </div>
            ))}
          </div>

          {/* Daily Summary */}
          <div className="mt-6 bg-roblox-dark rounded-xl p-4">
            <div className="flex justify-between items-center">
              <span className="text-roblox-gray-light">סה״כ ליום:</span>
              <span className="text-xl font-bold text-roblox-green">
                {data?.totalEarned || 0} R$
              </span>
            </div>
            {data?.dailyBonusEligible && (
              <p className="text-sm text-roblox-yellow mt-2 text-center">
                🎁 + בונוס יומי {data.dailyBonus} R$
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
