import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY!;

// Server client for server-side operations (API routes, server components)
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();
  
  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // This can fail in Server Components, which is fine
        }
      },
    },
  });
}

// Admin client for server-side operations that bypass RLS
export const supabaseAdmin = createClient(supabaseUrl, supabaseSecretKey);

// Types for our database tables
export interface Run {
  id: string;
  user_id: string;
  prd_title: string;
  prd_content: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  final_output: string | null;
  total_tokens: number;
  rubric_score: {
    accuracy: number;
    clarity: number;
    completeness: number;
    style: number;
  } | null;
  created_at: string;
  completed_at: string | null;
}

export interface AgentLog {
  id: string;
  run_id: string;
  agent: 'researcher' | 'writer' | 'factChecker' | 'stylePolisher' | 'grader';
  input: string;
  output: string;
  status: 'success' | 'failed' | 'retry';
  tokens_used: number;
  duration_ms: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

// Helper functions (user-aware)
export async function createRun(prdTitle: string, prdContent: string, userId: string): Promise<Run> {
  const { data, error } = await supabaseAdmin
    .from('runs')
    .insert({
      prd_title: prdTitle,
      prd_content: prdContent,
      user_id: userId,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateRun(runId: string, updates: Partial<Run>): Promise<Run> {
  const { data, error } = await supabaseAdmin
    .from('runs')
    .update(updates)
    .eq('id', runId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function logAgentOutput(log: Omit<AgentLog, 'id' | 'created_at'>): Promise<AgentLog> {
  const { data, error } = await supabaseAdmin
    .from('agent_logs')
    .insert(log)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getRun(runId: string): Promise<Run | null> {
  const { data, error } = await supabaseAdmin
    .from('runs')
    .select()
    .eq('id', runId)
    .single();

  if (error) return null;
  return data;
}

export async function getAgentLogs(runId: string): Promise<AgentLog[]> {
  const { data, error } = await supabaseAdmin
    .from('agent_logs')
    .select()
    .eq('run_id', runId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getUserRuns(userId: string): Promise<Run[]> {
  const { data, error } = await supabaseAdmin
    .from('runs')
    .select()
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}
