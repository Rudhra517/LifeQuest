import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface User {
  id: string;
  email: string;
  player_level: number;
  current_xp: number;
  total_points: number;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  name: string;
  category: string;
  points: number;
  icon: string;
  has_timer: boolean;
  points_per_hour: number;
  game_type?: 'single' | 'multiplayer';
  created_at: string;
}

export interface DailyProgress {
  id: string;
  user_id: string;
  activity_id: string;
  date: string;
  completed: boolean;
  streak: number;
  time_spent: number;
  points_earned: number;
  created_at: string;
}

export interface Achievement {
  id: string;
  user_id: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  requirement: number;
  current_progress: number;
  unlocked_at?: string;
  created_at: string;
}