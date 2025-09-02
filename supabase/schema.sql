-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Analyses table
CREATE TABLE analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source TEXT NOT NULL CHECK (source IN ('youtube', 'upload')),
  status TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'completed', 'error')),
  url TEXT,
  title TEXT,
  channel TEXT,
  duration_sec INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id),
  options JSONB,
  error_message TEXT
);

-- Artifacts table for storing analysis results
CREATE TABLE artifacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  analysis_id UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('transcript', 'summary', 'chapters', 'thumbnails', 'classification')),
  payload JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Shared analyses table for permalink functionality
CREATE TABLE shared_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  analysis_id UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  share_token TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for performance
CREATE INDEX idx_analyses_status ON analyses(status);
CREATE INDEX idx_analyses_created_at ON analyses(created_at);
CREATE INDEX idx_artifacts_analysis_id ON artifacts(analysis_id);
CREATE INDEX idx_artifacts_type ON artifacts(type);
CREATE INDEX idx_shared_analyses_token ON shared_analyses(share_token);

-- Row Level Security (RLS) policies
ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_analyses ENABLE ROW LEVEL SECURITY;

-- Policies for analyses table
CREATE POLICY "Users can view their own analyses" ON analyses
  FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert their own analyses" ON analyses
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update their own analyses" ON analyses
  FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);

-- Policies for artifacts table
CREATE POLICY "Users can view artifacts of their analyses" ON artifacts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM analyses 
      WHERE analyses.id = artifacts.analysis_id 
      AND (analyses.user_id = auth.uid() OR analyses.user_id IS NULL)
    )
  );

CREATE POLICY "Users can insert artifacts for their analyses" ON artifacts
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM analyses 
      WHERE analyses.id = artifacts.analysis_id 
      AND (analyses.user_id = auth.uid() OR analyses.user_id IS NULL)
    )
  );

-- Policies for shared analyses (public read access via share token)
CREATE POLICY "Anyone can view shared analyses" ON shared_analyses
  FOR SELECT USING (true);

CREATE POLICY "Users can create shares for their analyses" ON shared_analyses
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM analyses 
      WHERE analyses.id = shared_analyses.analysis_id 
      AND (analyses.user_id = auth.uid() OR analyses.user_id IS NULL)
    )
  );

-- Function to automatically delete expired analyses (7 days)
CREATE OR REPLACE FUNCTION delete_expired_analyses()
RETURNS void AS $$
BEGIN
  DELETE FROM analyses 
  WHERE created_at < NOW() - INTERVAL '7 days'
  AND id NOT IN (
    SELECT DISTINCT analysis_id FROM shared_analyses WHERE expires_at IS NULL
  );
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job to run cleanup (requires pg_cron extension)
-- SELECT cron.schedule('cleanup-expired-analyses', '0 2 * * *', 'SELECT delete_expired_analyses();');