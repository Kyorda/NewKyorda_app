import type { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_KEY || ''
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Simple admin check - in production, use proper auth
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Get all progress data
    const { data: progressData, error: progressError } = await supabase
      .from('user_progress')
      .select('*')
      .order('updated_at', { ascending: false });

    if (progressError) throw progressError;

    // Get all users
    const { data: usersData, error: usersError } = await supabase
      .from('users')
      .select('id, email, created_at');

    if (usersError) throw usersError;

    // Calculate analytics
    const analytics = {
      totalStudents: usersData?.length || 0,
      totalCompletions: progressData?.length || 0,
      
      // Per-concept stats
      conceptStats: {} as Record<string, {
        completions: number;
        avgScore: number;
        avgConfidence: number;
        avgAttempts: number;
        needHelpRate: number;
        avgTimeSeconds: number;
      }>,
      
      // Per-student progress
      studentProgress: {} as Record<string, {
        email: string;
        conceptsCompleted: number;
        avgScore: number;
        avgConfidence: number;
        lastActive: string;
      }>,

      // Struggling concepts (high need-help rate or low scores)
      strugglingConcepts: [] as string[],
    };

    // Aggregate by concept
    const conceptGroups: Record<string, any[]> = {};
    progressData?.forEach((p: any) => {
      if (!conceptGroups[p.concept_id]) {
        conceptGroups[p.concept_id] = [];
      }
      conceptGroups[p.concept_id].push(p);
    });

    for (const [conceptId, records] of Object.entries(conceptGroups)) {
      const completions = records.length;
      const avgScore = records.reduce((sum, r) => sum + r.score, 0) / completions;
      const avgConfidence = records.reduce((sum, r) => sum + r.confidence, 0) / completions;
      const avgAttempts = records.reduce((sum, r) => sum + r.attempts, 0) / completions;
      const needHelpRate = records.filter(r => r.needed_help).length / completions;
      const avgTimeSeconds = records.reduce((sum, r) => sum + (r.time_spent_seconds || 0), 0) / completions;

      analytics.conceptStats[conceptId] = {
        completions,
        avgScore: Math.round(avgScore * 100) / 100,
        avgConfidence: Math.round(avgConfidence * 100) / 100,
        avgAttempts: Math.round(avgAttempts * 100) / 100,
        needHelpRate: Math.round(needHelpRate * 100) / 100,
        avgTimeSeconds: Math.round(avgTimeSeconds),
      };

      // Flag struggling concepts
      if (avgScore < 0.7 || needHelpRate > 0.3 || avgConfidence < 3) {
        analytics.strugglingConcepts.push(conceptId);
      }
    }

    // Aggregate by student
    const studentGroups: Record<string, any[]> = {};
    progressData?.forEach((p: any) => {
      if (!studentGroups[p.user_id]) {
        studentGroups[p.user_id] = [];
      }
      studentGroups[p.user_id].push(p);
    });

    const userMap = new Map(usersData?.map((u: any) => [u.id, u.email]));
    
    for (const [userId, records] of Object.entries(studentGroups)) {
      const conceptsCompleted = records.length;
      const avgScore = records.reduce((sum, r) => sum + r.score, 0) / conceptsCompleted;
      const avgConfidence = records.reduce((sum, r) => sum + r.confidence, 0) / conceptsCompleted;
      const lastActive = records.reduce((latest, r) => 
        new Date(r.updated_at) > new Date(latest) ? r.updated_at : latest, 
        records[0].updated_at
      );

      analytics.studentProgress[userId] = {
        email: userMap.get(userId) || 'Unknown',
        conceptsCompleted,
        avgScore: Math.round(avgScore * 100) / 100,
        avgConfidence: Math.round(avgConfidence * 100) / 100,
        lastActive,
      };
    }

    return res.status(200).json(analytics);
  } catch (error: any) {
    console.error('Analytics error:', error);
    return res.status(500).json({ error: error.message });
  }
}
