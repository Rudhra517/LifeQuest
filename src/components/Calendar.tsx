import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Timer, Zap } from 'lucide-react';

interface Activity {
  id: string;
  name: string;
  category: string;
  points: number;
  icon: string;
  has_timer: boolean;
  points_per_hour: number;
  game_type?: 'single' | 'multiplayer';
}

interface CalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  onAddActivity: (activity: Omit<Activity, 'id'>) => void;
  onRemoveActivity: (activityId: string) => void;
  activities: Activity[];
  darkMode: boolean;
}

export function Calendar({ selectedDate, onDateSelect, onAddActivity, onRemoveActivity, activities, darkMode }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newActivity, setNewActivity] = useState({
    name: '',
    category: 'Health',
    points: 10,
    icon: '⭐',
    has_timer: false,
    points_per_hour: 0,
    game_type: undefined as 'single' | 'multiplayer' | undefined,
  });

  const categories = ['Health', 'Productivity', 'Self-care', 'Social', 'Entertainment'];
  const icons = ['⭐', '💪', '📚', '🧘', '🎯', '🏃', '🍎', '💧', '🎮', '📱', '🎵', '🎨', '🌱', '🔥'];

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date: Date | null) => {
    if (!date) return false;
    return date.toDateString() === selectedDate.toDateString();
  };

  const getDayPoints = (date: Date | null) => {
    if (!date) return 0;
    // This would normally come from your progress data
    // For now, return a random value for demonstration
    return Math.floor(Math.random() * 100) - 20;
  };

  const handleAddActivity = () => {
    if (!newActivity.name.trim()) return;
    
    const activityToAdd = {
      ...newActivity,
      game_type: newActivity.category === 'Entertainment' ? newActivity.game_type : undefined,
    };
    
    onAddActivity(activityToAdd);
    setNewActivity({
      name: '',
      category: 'Health',
      points: 10,
      icon: '⭐',
      has_timer: false,
      points_per_hour: 0,
      game_type: undefined,
    });
    setShowAddForm(false);
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      if (direction === 'prev') {
        newMonth.setMonth(prev.getMonth() - 1);
      } else {
        newMonth.setMonth(prev.getMonth() + 1);
      }
      return newMonth;
    });
  };

  const days = getDaysInMonth(currentMonth);
  const monthYear = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className={`${darkMode ? 'bg-gray-800' : 'bg-white/40'} backdrop-blur-sm rounded-2xl p-6 shadow-xl`}>
      {/* Calendar Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Calendar</h2>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigateMonth('prev')}
            className="p-2 rounded-lg hover:bg-white/20 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-lg font-semibold min-w-[200px] text-center">{monthYear}</span>
          <button
            onClick={() => navigateMonth('next')}
            className="p-2 rounded-lg hover:bg-white/20 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="mb-6">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-sm font-medium opacity-70 py-2">
              {day}
            </div>
          ))}
        </div>
        
        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-2">
          {days.map((date, index) => {
            const points = getDayPoints(date);
            return (
              <button
                key={index}
                onClick={() => date && onDateSelect(date)}
                disabled={!date}
                className={`
                  aspect-square p-2 rounded-lg text-sm transition-all duration-200 relative
                  ${!date ? 'invisible' : ''}
                  ${isToday(date) ? 'ring-2 ring-blue-500' : ''}
                  ${isSelected(date) ? 'bg-purple-500 text-white' : ''}
                  ${!isSelected(date) && date ? `${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white/60 hover:bg-white/80'}` : ''}
                `}
              >
                {date && (
                  <>
                    <div className="font-medium">{date.getDate()}</div>
                    <div className={`text-xs mt-1 ${points > 0 ? 'text-green-500' : points < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                      {points > 0 ? '+' : ''}{points}
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Info */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">
          {selectedDate.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </h3>
        <div className="text-sm opacity-70">
          Total Points: <span className="font-bold">{getDayPoints(selectedDate)}</span>
        </div>
      </div>

      {/* Activity Management */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="font-semibold">Manage Activities</h4>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            Add Activity
          </button>
        </div>

        {/* Add Activity Form */}
        {showAddForm && (
          <div className={`${darkMode ? 'bg-gray-700' : 'bg-white/60'} rounded-lg p-4 space-y-4`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Activity Name</label>
                <input
                  type="text"
                  value={newActivity.name}
                  onChange={(e) => setNewActivity(prev => ({ ...prev, name: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-lg border ${darkMode ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'} focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                  placeholder="Enter activity name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={newActivity.category}
                  onChange={(e) => setNewActivity(prev => ({ ...prev, category: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-lg border ${darkMode ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'} focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Icon</label>
                <select
                  value={newActivity.icon}
                  onChange={(e) => setNewActivity(prev => ({ ...prev, icon: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-lg border ${darkMode ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'} focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                >
                  {icons.map(icon => (
                    <option key={icon} value={icon}>{icon} {icon}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={newActivity.has_timer}
                    onChange={(e) => setNewActivity(prev => ({ 
                      ...prev, 
                      has_timer: e.target.checked,
                      points: e.target.checked ? 0 : prev.points 
                    }))}
                    className="rounded"
                  />
                  <Timer className="w-4 h-4" />
                  Timer-based Activity
                </label>
              </div>
            </div>
            
            {newActivity.has_timer ? (
              <div>
                <label className="block text-sm font-medium mb-1">Points per Hour</label>
                <input
                  type="number"
                  value={newActivity.points_per_hour}
                  onChange={(e) => setNewActivity(prev => ({ ...prev, points_per_hour: parseInt(e.target.value) || 0 }))}
                  className={`w-full px-3 py-2 rounded-lg border ${darkMode ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'} focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                  placeholder="Points earned per hour"
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium mb-1">Fixed Points</label>
                <input
                  type="number"
                  value={newActivity.points}
                  onChange={(e) => setNewActivity(prev => ({ ...prev, points: parseInt(e.target.value) || 0 }))}
                  className={`w-full px-3 py-2 rounded-lg border ${darkMode ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'} focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                  placeholder="Points for completion"
                />
              </div>
            )}

            {newActivity.category === 'Entertainment' && (
              <div>
                <label className="block text-sm font-medium mb-1">Game Type</label>
                <select
                  value={newActivity.game_type || ''}
                  onChange={(e) => setNewActivity(prev => ({ 
                    ...prev, 
                    game_type: e.target.value as 'single' | 'multiplayer' | undefined 
                  }))}
                  className={`w-full px-3 py-2 rounded-lg border ${darkMode ? 'bg-gray-600 border-gray-500' : 'bg-white border-gray-300'} focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
                >
                  <option value="">Select game type</option>
                  <option value="single">Single Player</option>
                  <option value="multiplayer">Multiplayer</option>
                </select>
              </div>
            )}
            
            <div className="flex gap-2">
              <button
                onClick={handleAddActivity}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Activity
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Activities List */}
        <div className="space-y-2">
          <h5 className="font-medium text-sm opacity-70">Current Activities</h5>
          <div className="grid gap-2 max-h-60 overflow-y-auto">
            {activities.map(activity => (
              <div
                key={activity.id}
                className={`flex items-center justify-between p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-white/60'}`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{activity.icon}</span>
                  <div>
                    <div className="font-medium text-sm">{activity.name}</div>
                    <div className="text-xs opacity-60">
                      {activity.category} • {activity.has_timer ? (
                        <span className="flex items-center gap-1">
                          <Timer className="w-3 h-3" />
                          {activity.points_per_hour}/hr
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          {activity.points} pts
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onRemoveActivity(activity.id)}
                  className="p-2 text-red-500 hover:bg-red-500/20 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}