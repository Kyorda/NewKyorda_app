import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for our database
export interface UserProgress {
  id?: string;
  user_id: string;
  concept_id: string;
  completed: boolean;
  score: number;
  confidence: number;
  attempts: number;
  time_spent_seconds: number;
  needed_help: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UserSession {
  id?: string;
  user_id: string;
  started_at: string;
  ended_at?: string;
  total_concepts_completed: number;
  average_score: number;
  average_confidence: number;
}
