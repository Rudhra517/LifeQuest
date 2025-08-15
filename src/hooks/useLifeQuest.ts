import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { Activity, DailyProgress, Achievement, User } from '../lib/supabase';

interface LocalActivity extends Omit<Activity, 'user_id' | 'created_at'> {
  completed: boolean;
  streak: number;
  lastCompleted?: string;
  isTimerRunning?: boolean;
  timerStartTime?: number;
  totalTimeToday?: number;
}

export function useLifeQuest() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [activities, setActivities] = useState<LocalActivity[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Initialize default activities for new users
  const defaultActivities = [
    { name: 'Sleep', category: 'Health', points: 0, icon: '😴', has_timer: true, points_per_hour: 10 },
    { name: 'Brush teeth', category: 'Health', points: 10, icon: '🦷', has_timer: false, points_per_hour: 0 },
    { name: 'Exercise', category: 'Health', points: 0, icon: '💪', has_timer: true, points_per_hour: 30 },
    { name: 'Study', category: 'Productivity', points: 0, icon: '📚', has_timer: true, points_per_hour: 25 },
    { name: 'Eat healthy meals', category: 'Health', points: 15, icon: '🥗', has_timer: false, points_per_hour: 0 },
    { name: 'Meditate', category: 'Self-care', points: 0, icon: '🧘', has_timer: true, points_per_hour: 40 },
    { name: 'Drink 8+ glasses of water', category: 'Health', points: 10, icon: '💧', has_timer: false, points_per_hour: 0 },
    { name: 'Work Tasks', category: 'Productivity', points: 0, icon: '💼', has_timer: true, points_per_hour: 20 },
    { name: 'Social interaction', category: 'Social', points: 15, icon: '👥', has_timer: false, points_per_hour: 0 },
    { name: 'Reading', category: 'Self-care', points: 0, icon: '📖', has_timer: true, points_per_hour: 20 },
    { name: 'Single Player Games', category: 'Entertainment', points: 0, icon: '🎮', has_timer: true, points_per_hour: -5, game_type: 'single' as const },
    { name: 'Multiplayer Games', category: 'Entertainment', points: 0, icon: '🕹️', has_timer: true, points_per_hour: -10, game_type: 'multiplayer' as const },
  ];

  const defaultAchievements = [
    { name: 'Early Bird', description: 'Complete sleep goal 7 days in a row', icon: '🌅', requirement: 7 },
    { name: 'Study Master', description: 'Study for 100 total hours', icon: '🎓', requirement: 100 },
    { name: 'Health Hero', description: 'Complete all health activities in one day', icon: '🏆', requirement: 1 },
    { name: 'Consistency King', description: 'Maintain any habit for 30 days', icon: '👑', requirement: 30 },
  ];

  // Load user data
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    loadUserData();
  }, [user]);

  const loadUserData = async () => {
    if (!user) return;

    try {
      // Load user profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!profile) {
        // Create new user profile with default data
        const newProfile = {
          id: user.id,
          email: user.email!,
          player_level: 1,
          current_xp: 0,
          total_points: 0,
        };

        await supabase.from('users').insert(newProfile);
        
        // Create default activities
        const activitiesWithUserId = defaultActivities.map(activity => ({
          ...activity,
          user_id: user.id,
        }));
        await supabase.from('activities').insert(activitiesWithUserId);

        // Create default achievements
        const achievementsWithUserId = defaultAchievements.map(achievement => ({
          ...achievement,
          user_id: user.id,
          unlocked: false,
          current_progress: 0,
        }));
        await supabase.from('achievements').insert(achievementsWithUserId);

        setUserProfile(newProfile);
      } else {
        setUserProfile(profile);
      }

      // Load activities
      const { data: activitiesData } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id);

      // Load today's progress
      const today = new Date().toISOString().split('T')[0];
      const { data: progressData } = await supabase
        .from('daily_progress')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today);

      // Combine activities with progress
      const activitiesWithProgress = (activitiesData || []).map(activity => {
        const progress = progressData?.find(p => p.activity_id === activity.id);
        return {
          ...activity,
          completed: progress?.completed || false,
          streak: progress?.streak || 0,
          totalTimeToday: progress?.time_spent || 0,
          isTimerRunning: false,
        };
      });

      setActivities(activitiesWithProgress);

      // Load achievements
      const { data: achievementsData } = await supabase
        .from('achievements')
        .select('*')
        .eq('user_id', user.id);

      setAchievements(achievementsData || []);

    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateUserProfile = async (updates: Partial<User>) => {
    if (!user || !userProfile) return;

    const updatedProfile = { ...userProfile, ...updates };
    setUserProfile(updatedProfile);

    await supabase
      .from('users')
      .update(updates)
      .eq('id', user.id);
  };

  const saveProgress = async (activityId: string, completed: boolean, timeSpent: number = 0, pointsEarned: number = 0) => {
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];
    const activity = activities.find(a => a.id === activityId);
    if (!activity) return;

    const progressData = {
      user_id: user.id,
      activity_id: activityId,
      date: today,
      completed,
      streak: completed ? activity.streak + 1 : Math.max(0, activity.streak - 1),
      time_spent: timeSpent,
      points_earned: pointsEarned,
    };

    await supabase
      .from('daily_progress')
      .upsert(progressData);
  };

  const addActivity = async (activityData: Omit<Activity, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return;

    const { data, error } = await supabase
      .from('activities')
      .insert({
        ...activityData,
        user_id: user.id,
      })
      .select()
      .single();

    if (data && !error) {
      const newActivity = {
        ...data,
        completed: false,
        streak: 0,
        totalTimeToday: 0,
        isTimerRunning: false,
      };
      setActivities(prev => [...prev, newActivity]);
    }
  };

  const removeActivity = async (activityId: string) => {
    if (!user) return;

    await supabase
      .from('activities')
      .delete()
      .eq('id', activityId)
      .eq('user_id', user.id);

    setActivities(prev => prev.filter(a => a.id !== activityId));
  };

  return {
    loading,
    userProfile,
    activities,
    achievements,
    selectedDate,
    setSelectedDate,
    updateUserProfile,
    saveProgress,
    addActivity,
    removeActivity,
    setActivities,
  };
}