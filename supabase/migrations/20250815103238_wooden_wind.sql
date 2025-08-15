/*
  # LifeQuest Database Schema

  1. New Tables
    - `users`
      - `id` (uuid, primary key) - User identifier
      - `email` (text, unique) - User email
      - `player_level` (integer) - Current character level
      - `current_xp` (integer) - Current experience points
      - `total_points` (integer) - Total lifetime points
      - `created_at` (timestamp) - Account creation date
      - `updated_at` (timestamp) - Last update time

    - `activities`
      - `id` (uuid, primary key) - Activity identifier
      - `user_id` (uuid, foreign key) - Owner of the activity
      - `name` (text) - Activity name
      - `category` (text) - Activity category
      - `points` (integer) - Fixed points for completion
      - `icon` (text) - Emoji icon
      - `has_timer` (boolean) - Whether activity uses timer
      - `points_per_hour` (integer) - Points earned per hour for timer activities
      - `game_type` (text) - For gaming activities: 'single' or 'multiplayer'
      - `created_at` (timestamp) - When activity was created

    - `daily_progress`
      - `id` (uuid, primary key) - Progress record identifier
      - `user_id` (uuid, foreign key) - User who made progress
      - `activity_id` (uuid, foreign key) - Activity that was completed
      - `date` (date) - Date of completion
      - `completed` (boolean) - Whether activity was completed
      - `streak` (integer) - Current streak for this activity
      - `time_spent` (integer) - Time spent in milliseconds (for timer activities)
      - `points_earned` (integer) - Points earned for this completion
      - `created_at` (timestamp) - When progress was recorded

    - `achievements`
      - `id` (uuid, primary key) - Achievement identifier
      - `user_id` (uuid, foreign key) - User who earned achievement
      - `name` (text) - Achievement name
      - `description` (text) - Achievement description
      - `icon` (text) - Achievement icon
      - `unlocked` (boolean) - Whether achievement is unlocked
      - `requirement` (integer) - Requirement to unlock
      - `current_progress` (integer) - Current progress toward requirement
      - `unlocked_at` (timestamp) - When achievement was unlocked

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Users can only access their own records
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  player_level integer DEFAULT 1,
  current_xp integer DEFAULT 0,
  total_points integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create activities table
CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  points integer DEFAULT 0,
  icon text DEFAULT '⭐',
  has_timer boolean DEFAULT false,
  points_per_hour integer DEFAULT 0,
  game_type text,
  created_at timestamptz DEFAULT now()
);

-- Create daily_progress table
CREATE TABLE IF NOT EXISTS daily_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  activity_id uuid REFERENCES activities(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  completed boolean DEFAULT false,
  streak integer DEFAULT 0,
  time_spent integer DEFAULT 0,
  points_earned integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, activity_id, date)
);

-- Create achievements table
CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  unlocked boolean DEFAULT false,
  requirement integer NOT NULL,
  current_progress integer DEFAULT 0,
  unlocked_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

-- Create policies for users table
CREATE POLICY "Users can read own data"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own data"
  ON users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create policies for activities table
CREATE POLICY "Users can read own activities"
  ON activities
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own activities"
  ON activities
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own activities"
  ON activities
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own activities"
  ON activities
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create policies for daily_progress table
CREATE POLICY "Users can read own progress"
  ON daily_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress"
  ON daily_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
  ON daily_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own progress"
  ON daily_progress
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create policies for achievements table
CREATE POLICY "Users can read own achievements"
  ON achievements
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own achievements"
  ON achievements
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own achievements"
  ON achievements
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for users table
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();