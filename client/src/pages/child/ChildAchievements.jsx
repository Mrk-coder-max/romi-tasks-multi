import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAchievements, getBalance } from '../../utils/api';
import { Trophy, Lock, Flame, Star, Target } from 'lucide-react';

export default function ChildAchievements() {
  const { user } = useAuth();
  const [achievements, setAchievements] = useState({ all: [], earned: [] });
  const [streak, setStreak] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [achievementsData, balanceData] = await Promise.all([
        getAchievements(user.id),
        getBalance(user.id)
      ]);
      setAchievements(achievementsData);
      setStreak(balanceData.streak);
    } catch (error) {
      console.error('Error loading achievements:', error);
    } finally {
      setLoading(false);
    }
  };

  const isEarned = (achievementId) => {
    return achievements.earned.some(e => e.id === achievementId);
  };

  const getEarnedDate = (achievementId) => {
    const earned = achievements.earned.find(e => e.id === achievementId);
    if (!earned) return null;
    return new Date(earned.earned_at).toLocaleDateString('he-IL');
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="h-32 bg-roblox-dark rounded-xl mb-4 animate-pulse"></div>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-32 bg-roblox-dark rounded-xl animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  const earnedCount = achievements.earned.length;
  const totalCount = achievements.all.length;

  return (
    <div className="p-4">
      {/* Header Stats */}
      <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
            <Trophy size={32} />
          </div>
          <div>
            <p className="text-yellow-100">ההישגים שלי</p>
            <p className="text-3xl font-bold">{earnedCount} / {totalCount}</p>
          </div>
        </div>
      </div>

      {/* Streak Card */}
      {streak && (
        <div className="bg-roblox-dark rounded-xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Flame size={28} className="text-orange-500" />
            <div>
              <p className="font-bold">רצף נוכחי</p>
              <p className="text-sm text-roblox-gray-light">השיאי: {streak.longest_streak} ימים</p>
            </div>
          </div>
          <div className="text-3xl font-bold text-orange-500">
            {streak.current_streak}
          </div>
        </div>
      )}

      {/* Achievements Grid */}
      <h3 className="font-bold mb-3">כל ההישגים</h3>
      <div className="grid grid-cols-2 gap-3">
        {achievements.all.map(achievement => {
          const earned = isEarned(achievement.id);
          const date = getEarnedDate(achievement.id);
          
          return (
            <div
              key={achievement.id}
              className={`rounded-xl p-4 text-center transition-all ${
                earned 
                  ? 'bg-gradient-to-br from-roblox-dark to-roblox-darker border-2 border-yellow-500/50' 
                  : 'bg-roblox-dark opacity-60'
              }`}
            >
              <div className={`text-4xl mb-2 ${!earned && 'grayscale'}`}>
                {achievement.icon}
              </div>
              <p className="font-bold text-sm">{achievement.title}</p>
              <p className="text-xs text-roblox-gray-light mt-1">
                {achievement.description}
              </p>
              {earned ? (
                <p className="text-xs text-yellow-500 mt-2">
                  ✓ {date}
                </p>
              ) : (
                <div className="flex items-center justify-center gap-1 mt-2 text-roblox-gray-light">
                  <Lock size={12} />
                  <span className="text-xs">נעול</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Motivational Message */}
      {earnedCount < totalCount && (
        <div className="mt-6 bg-roblox-blue/10 border border-roblox-blue/30 rounded-xl p-4 text-center">
          <Target size={24} className="text-roblox-blue mx-auto mb-2" />
          <p className="text-roblox-blue font-medium">
            עוד {totalCount - earnedCount} הישגים לפתוח!
          </p>
          <p className="text-sm text-roblox-gray-light mt-1">
            המשיכי לבצע משימות ולצבור רצפים
          </p>
        </div>
      )}

      {earnedCount === totalCount && (
        <div className="mt-6 bg-yellow-500/20 border border-yellow-500/30 rounded-xl p-4 text-center">
          <Star size={24} className="text-yellow-500 mx-auto mb-2" />
          <p className="text-yellow-500 font-bold">
            🎉 את אלופה! פתחת את כל ההישגים!
          </p>
        </div>
      )}
    </div>
  );
}
