import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_KEY || '' // Use service key for server-side
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    // Save progress
    const { user_id, concept_id, score, confidence, attempts, time_spent_seconds, needed_help } = req.body;

    if (!user_id || !concept_id) {
      return res.status(400).json({ error: 'user_id and concept_id required' });
    }

    try {
      // Upsert progress (update if exists, insert if not)
      const { data, error } = await supabase
        .from('user_progress')
        .upsert({
          user_id,
          concept_id,
          completed: true,
          score: score || 0,
          confidence: confidence || 3,
          attempts: attempts || 1,
          time_spent_seconds: time_spent_seconds || 0,
          needed_help: needed_help || false,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id,concept_id'
        })
        .select();

      if (error) throw error;
      return res.status(200).json({ success: true, data });
    } catch (error: any) {
      console.error('Progress save error:', error);
      return res.status(500).json({ error: error.message });
    }
  } 
  
  else if (req.method === 'GET') {
    // Get user's progress
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id required' });
    }

    try {
      const { data, error } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', user_id);

      if (error) throw error;
      return res.status(200).json({ progress: data || [] });
    } catch (error: any) {
      console.error('Progress fetch error:', error);
      return res.status(500).json({ error: error.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
