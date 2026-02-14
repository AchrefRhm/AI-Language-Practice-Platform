/*
  # AI Language Practice Platform Database Schema

  ## Overview
  Complete database schema for an AI-powered language learning platform with conversation practice,
  grammar correction, pronunciation feedback, vocabulary tracking, and daily exercises.

  ## Tables Created

  1. **profiles**
     - `id` (uuid, references auth.users) - User ID
     - `email` (text) - User email
     - `display_name` (text) - Display name
     - `target_language` (text) - Language being learned
     - `native_language` (text) - User's native language
     - `proficiency_level` (text) - Beginner, Intermediate, Advanced
     - `daily_goal` (int) - Daily practice goal in minutes
     - `streak_days` (int) - Current learning streak
     - `total_minutes` (int) - Total practice time
     - `created_at` (timestamptz) - Account creation timestamp
     - `updated_at` (timestamptz) - Last update timestamp

  2. **conversations**
     - `id` (uuid) - Conversation ID
     - `user_id` (uuid) - References profiles
     - `title` (text) - Conversation title
     - `language` (text) - Practice language
     - `difficulty` (text) - Conversation difficulty level
     - `duration_seconds` (int) - Conversation duration
     - `created_at` (timestamptz) - Creation timestamp

  3. **messages**
     - `id` (uuid) - Message ID
     - `conversation_id` (uuid) - References conversations
     - `role` (text) - 'user' or 'assistant'
     - `content` (text) - Message content
     - `grammar_corrections` (jsonb) - Grammar correction data
     - `pronunciation_score` (int) - Pronunciation score 0-100
     - `created_at` (timestamptz) - Message timestamp

  4. **vocabulary**
     - `id` (uuid) - Vocabulary entry ID
     - `user_id` (uuid) - References profiles
     - `word` (text) - The word or phrase
     - `translation` (text) - Translation
     - `language` (text) - Language of the word
     - `context` (text) - Example sentence
     - `mastery_level` (int) - 0-5 mastery level
     - `times_reviewed` (int) - Review count
     - `last_reviewed` (timestamptz) - Last review date
     - `created_at` (timestamptz) - Added date

  5. **daily_exercises**
     - `id` (uuid) - Exercise ID
     - `user_id` (uuid) - References profiles
     - `exercise_date` (date) - Date of exercise
     - `exercise_type` (text) - Type of exercise
     - `content` (jsonb) - Exercise content and questions
     - `completed` (boolean) - Completion status
     - `score` (int) - Score achieved
     - `created_at` (timestamptz) - Creation timestamp

  6. **progress_logs**
     - `id` (uuid) - Log entry ID
     - `user_id` (uuid) - References profiles
     - `activity_type` (text) - Type of activity
     - `duration_seconds` (int) - Duration
     - `points_earned` (int) - Points earned
     - `metadata` (jsonb) - Additional data
     - `created_at` (timestamptz) - Activity timestamp

  ## Security
  - Row Level Security (RLS) enabled on all tables
  - Users can only access their own data
  - Policies for SELECT, INSERT, UPDATE, DELETE operations

  ## Indexes
  - Optimized queries for user lookups
  - Conversation and vocabulary searches
  - Date-based progress tracking
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text DEFAULT '',
  target_language text DEFAULT 'Spanish',
  native_language text DEFAULT 'English',
  proficiency_level text DEFAULT 'Beginner',
  daily_goal int DEFAULT 15,
  streak_days int DEFAULT 0,
  total_minutes int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title text DEFAULT 'New Conversation',
  language text NOT NULL,
  difficulty text DEFAULT 'Intermediate',
  duration_seconds int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversations"
  ON conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own conversations"
  ON conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
  ON conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations"
  ON conversations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id uuid REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL,
  content text NOT NULL,
  grammar_corrections jsonb DEFAULT '[]'::jsonb,
  pronunciation_score int DEFAULT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages from own conversations"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert messages in own conversations"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

-- Vocabulary table
CREATE TABLE IF NOT EXISTS vocabulary (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  word text NOT NULL,
  translation text NOT NULL,
  language text NOT NULL,
  context text DEFAULT '',
  mastery_level int DEFAULT 0,
  times_reviewed int DEFAULT 0,
  last_reviewed timestamptz DEFAULT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vocabulary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vocabulary"
  ON vocabulary FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own vocabulary"
  ON vocabulary FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own vocabulary"
  ON vocabulary FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own vocabulary"
  ON vocabulary FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Daily exercises table
CREATE TABLE IF NOT EXISTS daily_exercises (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  exercise_date date DEFAULT CURRENT_DATE,
  exercise_type text NOT NULL,
  content jsonb NOT NULL,
  completed boolean DEFAULT false,
  score int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE daily_exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own exercises"
  ON daily_exercises FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own exercises"
  ON daily_exercises FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own exercises"
  ON daily_exercises FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Progress logs table
CREATE TABLE IF NOT EXISTS progress_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  activity_type text NOT NULL,
  duration_seconds int DEFAULT 0,
  points_earned int DEFAULT 0,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE progress_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own progress logs"
  ON progress_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress logs"
  ON progress_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_user_id ON vocabulary(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_exercises_user_date ON daily_exercises(user_id, exercise_date);
CREATE INDEX IF NOT EXISTS idx_progress_logs_user_date ON progress_logs(user_id, created_at);
