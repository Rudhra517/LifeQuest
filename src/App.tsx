import React, { useState, useEffect } from 'react';
import { Plus, Minus, Trophy, Star, Target, Zap, Moon, Sun, Award, Play, Pause, Square, Clock, Calendar as CalendarIcon, LogOut } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { useLifeQuest } from './hooks/useLifeQuest';
import { Auth } from './components/Auth';
import { Calendar } from './components/Calendar';

function App() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { 
    loading: dataLoading, 
    userProfile, 
    activities, 
    achievements, 
    selectedDate,
    setSelectedDate,
    updateUserProfile,
    saveProgress,
    addActivity,
    removeActivity,
    setActivities 
  } = useLifeQuest();

  const [darkMode, setDarkMode] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [activeTimers, setActiveTimers] = useState<{[key: string]: number}>({});

  // Timer effect to update active timers every second
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTimers(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(id => {
          updated[id] = Date.now();
        });
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const [badActivities] = useState([
    { id: 'b1', name: 'Stayed up too late', points: -10, icon: '🌙' },
    { id: 'b2', name: 'Skipped meals', points: -15, icon: '🍽️' },
    { id: 'b3', name: 'Too much screen time', points: -10, icon: '📱' },
    { id: 'b4', name: 'Procrastinated important tasks', points: -20, icon: '⏰' },
    { id: 'b5', name: 'Ate junk food', points: -10, icon: '🍔' },
  ]);

  // Show auth screen if not authenticated
  if (authLoading || !user) {
    return <Auth />;
  }

  // Show loading screen while data loads
  if (dataLoading || !userProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading your LifeQuest data...</p>
        </div>
      </div>
    );
  }

  const xpToNextLevel = userProfile.player_level * 100;
  const levelProgress = (userProfile.current_xp / xpToNextLevel) * 100;

  const formatTime = (milliseconds: number) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const startTimer = (id: string) => {
    setActiveTimers(prev => ({ ...prev, [id]: Date.now() }));
    setActivities(activities.map(activity => 
      activity.id === id 
        ? { ...activity, isTimerRunning: true, timerStartTime: Date.now() }
        : activity
    ));
  };

  const stopTimer = async (id: string) => {
    const activity = activities.find(a => a.id === id);
    if (!activity || !activity.timerStartTime) return;

    const duration = Date.now() - activity.timerStartTime;
    const hours = duration / (1000 * 60 * 60);
    const points = Math.round(hours * (activity.points_per_hour || 0));

    setActiveTimers(prev => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });

    const updatedActivity = { 
      ...activity, 
      isTimerRunning: false, 
      timerStartTime: undefined,
      totalTimeToday: (activity.totalTimeToday || 0) + duration,
      points: points
    };

    setActivities(activities.map(act => 
      act.id === id ? updatedActivity : act
    ));

    // Save progress to database
    await saveProgress(id, false, duration, points);

    // Update user profile
    const newTotalPoints = userProfile.total_points + points;
    let newXP = userProfile.current_xp + points;
    let newLevel = userProfile.player_level;

    if (newXP >= xpToNextLevel) {
      newLevel += 1;
      newXP = newXP - xpToNextLevel;
    } else if (newXP < 0) {
      newXP = Math.max(0, newXP);
    }

    await updateUserProfile({
      total_points: newTotalPoints,
      current_xp: newXP,
      player_level: newLevel,
    });
  };

  const getTimerDisplay = (activity: any) => {
    if (activity.isTimerRunning && activity.timerStartTime) {
      const elapsed = (activeTimers[activity.id] || Date.now()) - activity.timerStartTime;
      return formatTime(elapsed);
    }
    if (activity.totalTimeToday) {
      return formatTime(activity.totalTimeToday);
    }
    return '0s';
  };

  const toggleActivity = async (id: string) => {
    const activity = activities.find(a => a.id === id);
    if (activity?.has_timer) return; // Don't toggle timer activities

    const updatedActivity = {
      ...activity!,
      completed: !activity!.completed,
      streak: !activity!.completed ? activity!.streak + 1 : Math.max(0, activity!.streak - 1)
    };

    setActivities(activities.map(act => 
      act.id === id ? updatedActivity : act
    ));

    const pointChange = updatedActivity.completed ? activity!.points : -activity!.points;
    
    // Save progress to database
    await saveProgress(id, updatedActivity.completed, 0, pointChange);

    // Update user profile
    const newTotalPoints = userProfile.total_points + pointChange;
    let newXP = userProfile.current_xp + pointChange;
    let newLevel = userProfile.player_level;

    if (newXP >= xpToNextLevel) {
      newLevel += 1;
      newXP = newXP - xpToNextLevel;
    } else if (newXP < 0) {
      newXP = Math.max(0, newXP);
    }

    await updateUserProfile({
      total_points: newTotalPoints,
      current_xp: newXP,
      player_level: newLevel,
    });
  };

  const addBadActivity = async (badActivity: any) => {
    const newTotalPoints = userProfile.total_points + badActivity.points;
    const newXP = Math.max(0, userProfile.current_xp + badActivity.points);

    await updateUserProfile({
      total_points: newTotalPoints,
      current_xp: newXP,
    });
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Health': return 'from-green-400 to-emerald-600';
      case 'Productivity': return 'from-blue-400 to-indigo-600';
      case 'Self-care': return 'from-purple-400 to-pink-600';
      case 'Social': return 'from-orange-400 to-red-600';
      case 'Entertainment': return 'from-red-400 to-pink-600';
      default: return 'from-gray-400 to-gray-600';
    }
  };

  const resetDay = () => {
    // Stop all active timers
    setActiveTimers({});
    setActivities(activities.map(activity => ({ 
      ...activity, 
      completed: false, 
      isTimerRunning: false, 
      timerStartTime: undefined,
      totalTimeToday: 0,
      points: activity.has_timer ? 0 : activity.points
    })));
  };

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <div className={`min-h-screen transition-all duration-300 ${darkMode ? 'bg-gray-900 text-white' : 'bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100 text-gray-900'}`}>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              LifeQuest
            </h1>
            <p className="text-lg opacity-80">Level up your life, one habit at a time!</p>
            <p className="text-sm opacity-60">Welcome back, {user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCalendar(!showCalendar)}
              className="p-3 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-all duration-200"
            >
              <CalendarIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-3 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-all duration-200"
            >
              {darkMode ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
            </button>
            <button
              onClick={handleSignOut}
              className="p-3 rounded-full bg-red-500/20 hover:bg-red-500/30 backdrop-blur-sm transition-all duration-200"
            >
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Calendar */}
        {showCalendar && (
          <div className="mb-8">
            <Calendar
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate}
              onAddActivity={addActivity}
              onRemoveActivity={removeActivity}
              activities={activities}
              darkMode={darkMode}
            />
          </div>
        )}

        {/* Player Stats */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white/40'} backdrop-blur-sm rounded-2xl p-6 mb-8 shadow-xl`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">Level {userProfile.player_level}</div>
              <div className="text-sm opacity-70">Character Level</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{userProfile.total_points}</div>
              <div className="text-sm opacity-70">Total Points</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{userProfile.current_xp}/{xpToNextLevel}</div>
              <div className="text-sm opacity-70">XP to Next Level</div>
            </div>
          </div>
          <div className="mt-4">
            <div className={`h-4 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full overflow-hidden`}>
              <div 
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500 ease-out"
                style={{ width: `${levelProgress}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Daily Activities */}
          <div className="lg:col-span-2">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Target className="w-6 h-6" />
                Daily Quests
              </h2>
              <button
                onClick={resetDay}
                className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:from-orange-600 hover:to-red-600 transition-all duration-200 shadow-lg"
              >
                Reset Day
              </button>
            </div>
            
            <div className="space-y-4">
              {['Health', 'Productivity', 'Self-care', 'Social', 'Entertainment'].map(category => (
                <div key={category} className={`${darkMode ? 'bg-gray-800' : 'bg-white/40'} backdrop-blur-sm rounded-xl p-4 shadow-lg`}>
                  <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${getCategoryColor(category)}`}></div>
                    {category}
                  </h3>
                  <div className="grid gap-3">
                    {activities.filter(activity => activity.category === category).map(activity => (
                      <div
                        key={activity.id}
                        className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200 ${!activity.has_timer ? 'cursor-pointer' : ''} ${
                          activity.completed 
                            ? `border-green-500 ${darkMode ? 'bg-green-900/30' : 'bg-green-100'}` 
                            : `border-gray-300 ${darkMode ? 'bg-gray-700' : 'bg-white/60'} hover:border-gray-400`
                        }`}
                        onClick={() => toggleActivity(activity.id)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">{activity.icon}</div>
                          <div>
                            <div className={`font-medium ${activity.completed ? 'line-through opacity-70' : ''}`}>
                              {activity.name}
                            </div>
                            <div className="text-sm opacity-60 space-y-1">
                              <div>Streak: {activity.streak} days</div>
                              {activity.has_timer && (
                                <div className="flex items-center gap-2">
                                  <Clock className="w-3 h-3" />
                                  <span>Today: {getTimerDisplay(activity)}</span>
                                  {activity.isTimerRunning && (
                                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {activity.has_timer ? (
                            <div className="flex items-center gap-2">
                              <div className="text-right">
                                <div className={`font-bold text-sm ${(activity.points_per_hour || 0) > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                  {(activity.points_per_hour || 0) > 0 ? '+' : ''}{activity.points_per_hour}/hr
                                </div>
                                {activity.points !== 0 && (
                                  <div className={`text-xs ${activity.points > 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    Today: {activity.points > 0 ? '+' : ''}{activity.points} XP
                                  </div>
                                )}
                              </div>
                              <div className="flex gap-1">
                                {!activity.isTimerRunning ? (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      startTimer(activity.id);
                                    }}
                                    className="p-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
                                  >
                                    <Play className="w-4 h-4" />
                                  </button>
                                ) : (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      stopTimer(activity.id);
                                    }}
                                    className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                                  >
                                    <Square className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className={`font-bold ${activity.points > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                {activity.points > 0 ? '+' : ''}{activity.points} XP
                              </span>
                              {activity.completed && <Star className="w-5 h-5 text-yellow-500 fill-current" />}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Bad Activities */}
            <div className={`mt-8 ${darkMode ? 'bg-red-900/20' : 'bg-red-50'} rounded-xl p-4 shadow-lg border-2 border-red-200`}>
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2 text-red-600">
                <Minus className="w-5 h-5" />
                Life Debuffs (Click to subtract points)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {badActivities.map(badActivity => (
                  <button
                    key={badActivity.id}
                    onClick={() => addBadActivity(badActivity)}
                    className="flex items-center gap-3 p-3 rounded-lg bg-red-100 hover:bg-red-200 transition-all duration-200 border border-red-300"
                  >
                    <span className="text-xl">{badActivity.icon}</span>
                    <div className="text-left">
                      <div className="font-medium text-red-800">{badActivity.name}</div>
                      <div className="text-sm text-red-600">{badActivity.points} XP</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div>
            {/* Achievements */}
            <div className={`${darkMode ? 'bg-gray-800' : 'bg-white/40'} backdrop-blur-sm rounded-xl p-4 mb-6 shadow-lg`}>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-500" />
                Achievements
              </h3>
              <div className="space-y-3">
                {achievements.map(achievement => (
                  <div
                    key={achievement.id}
                    className={`flex items-center gap-3 p-3 rounded-lg ${
                      achievement.unlocked 
                        ? `${darkMode ? 'bg-yellow-900/30' : 'bg-yellow-100'} border border-yellow-300` 
                        : `${darkMode ? 'bg-gray-700' : 'bg-gray-100'} opacity-60`
                    }`}
                  >
                    <div className="text-2xl">{achievement.icon}</div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">{achievement.name}</div>
                      <div className="text-xs opacity-70">{achievement.description}</div>
                      <div className="text-xs mt-1">
                        {achievement.current_progress}/{achievement.requirement}
                      </div>
                    </div>
                    {achievement.unlocked && <Award className="w-4 h-4 text-yellow-500" />}
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Stats */}
            <div className={`${darkMode ? 'bg-gray-800' : 'bg-white/40'} backdrop-blur-sm rounded-xl p-4 shadow-lg`}>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-purple-500" />
                Today's Progress
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Completion Rate</span>
                    <span>{Math.round((activities.filter(a => a.completed).length / activities.length) * 100)}%</span>
                  </div>
                  <div className={`h-2 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} rounded-full`}>
                    <div 
                      className="h-2 bg-gradient-to-r from-green-400 to-blue-500 rounded-full transition-all duration-300"
                      style={{ width: `${(activities.filter(a => a.completed).length / activities.length) * 100}%` }}
                    ></div>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {activities.filter(a => a.completed).length}/{activities.length}
                  </div>
                  <div className="text-sm opacity-70">Quests Completed</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;