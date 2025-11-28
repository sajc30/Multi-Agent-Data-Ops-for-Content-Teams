-- =====================================================
-- SUPABASE DATABASE SETUP
-- Run this SQL in your Supabase SQL Editor
-- Dashboard > SQL Editor > New Query > Paste & Run
-- =====================================================

-- Table: runs
-- Tracks each pipeline execution
CREATE TABLE IF NOT EXISTS runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  prd_title TEXT NOT NULL,
  prd_content TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  final_output TEXT,
  total_tokens INTEGER DEFAULT 0,
  rubric_score JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Table: agent_logs
-- Logs each agent's work for a run
CREATE TABLE IF NOT EXISTS agent_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  run_id UUID REFERENCES runs(id) ON DELETE CASCADE,
  agent TEXT NOT NULL CHECK (agent IN ('researcher', 'writer', 'factChecker', 'stylePolisher', 'grader')),
  input TEXT,
  output TEXT,
  status TEXT DEFAULT 'success' CHECK (status IN ('success', 'failed', 'retry')),
  tokens_used INTEGER DEFAULT 0,
  duration_ms INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table: profiles
-- Stores user profile information
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_runs_status ON runs(status);
CREATE INDEX IF NOT EXISTS idx_runs_created_at ON runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_runs_user_id ON runs(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_run_id ON agent_logs(run_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_agent ON agent_logs(agent);

-- Enable Row Level Security
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- ROW LEVEL SECURITY POLICIES
-- Users can only access their own data
-- =====================================================

-- Runs policies
DROP POLICY IF EXISTS "Allow all operations on runs" ON runs;
DROP POLICY IF EXISTS "Users can view their own runs" ON runs;
DROP POLICY IF EXISTS "Users can create their own runs" ON runs;
DROP POLICY IF EXISTS "Users can update their own runs" ON runs;
DROP POLICY IF EXISTS "Users can delete their own runs" ON runs;

CREATE POLICY "Users can view their own runs" ON runs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own runs" ON runs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own runs" ON runs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own runs" ON runs
  FOR DELETE USING (auth.uid() = user_id);

-- Agent logs policies
DROP POLICY IF EXISTS "Allow all operations on agent_logs" ON agent_logs;
DROP POLICY IF EXISTS "Users can view logs for their runs" ON agent_logs;
DROP POLICY IF EXISTS "Users can create logs for their runs" ON agent_logs;

CREATE POLICY "Users can view logs for their runs" ON agent_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM runs WHERE runs.id = agent_logs.run_id AND runs.user_id = auth.uid())
  );

CREATE POLICY "Users can create logs for their runs" ON agent_logs
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM runs WHERE runs.id = agent_logs.run_id AND runs.user_id = auth.uid())
  );

-- Profile policies
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;

CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- =====================================================
-- AUTO-CREATE PROFILE ON USER SIGNUP
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- MIGRATION: If you already have tables without user_id
-- Run this to add the column
-- =====================================================

-- ALTER TABLE runs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- =====================================================
-- VERIFICATION: Run these to check tables were created
-- =====================================================
-- SELECT * FROM runs LIMIT 1;
-- SELECT * FROM agent_logs LIMIT 1;
-- SELECT * FROM profiles LIMIT 1;
