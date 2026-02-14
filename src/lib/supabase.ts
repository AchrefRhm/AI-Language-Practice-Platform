import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Profile {
  id: string;
  email: string;
  display_name: string;
  target_language: string;
  native_language: string;
  proficiency_level: string;
  daily_goal: number;
  streak_days: number;
  total_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  language: string;
  difficulty: string;
  duration_seconds: number;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  grammar_corrections: GrammarCorrection[];
  pronunciation_score: number | null;
  created_at: string;
}

export interface GrammarCorrection {
  original: string;
  corrected: string;
  explanation: string;
  position: number;
}

export interface VocabularyWord {
  id: string;
  user_id: string;
  word: string;
  translation: string;
  language: string;
  context: string;
  mastery_level: number;
  times_reviewed: number;
  last_reviewed: string | null;
  created_at: string;
}

export interface DailyExercise {
  id: string;
  user_id: string;
  exercise_date: string;
  exercise_type: string;
  content: any;
  completed: boolean;
  score: number;
  created_at: string;
}

export interface ProgressLog {
  id: string;
  user_id: string;
  activity_type: string;
  duration_seconds: number;
  points_earned: number;
  metadata: any;
  created_at: string;
}
