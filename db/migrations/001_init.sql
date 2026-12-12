-- RoleScout AI PostgreSQL Schema (001_init.sql)
-- Compatible with PostgreSQL 14+ / Supabase / Neon / Vercel Postgres

CREATE TABLE IF NOT EXISTS workspace_sessions (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  session_id TEXT PRIMARY KEY REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'B.E. Student',
  education TEXT NOT NULL DEFAULT '',
  course TEXT NOT NULL DEFAULT '',
  experience_level TEXT NOT NULL DEFAULT 'student',
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  remote_preference TEXT NOT NULL DEFAULT 'any',
  interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta', 'hi')),
  tone TEXT NOT NULL DEFAULT 'concise' CHECK (tone IN ('concise', 'warm', 'direct')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS search_runs (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en', 'ta', 'hi')),
  tone TEXT NOT NULL CHECK (tone IN ('concise', 'warm', 'direct')),
  status TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  top_company TEXT,
  top_fit_score INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_search_runs_session_created
  ON search_runs (session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS discovered_opportunities (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL,
  source_url TEXT NOT NULL,
  fit_score INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL,
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, source_url)
);

CREATE INDEX IF NOT EXISTS idx_opportunities_session_discovered
  ON discovered_opportunities (session_id, discovered_at DESC);

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL,
  company TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL,
  work_arrangement TEXT NOT NULL DEFAULT 'unspecified',
  source_url TEXT NOT NULL,
  source_badge TEXT,
  posted_label TEXT,
  fit_score INTEGER NOT NULL DEFAULT 0,
  github_org TEXT,
  github_verified BOOLEAN NOT NULL DEFAULT FALSE,
  matched_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('saved', 'interested', 'applied', 'assessment', 'interview', 'offer', 'rejected')),
  notes TEXT NOT NULL DEFAULT '',
  follow_up_date TEXT,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, source_url)
);

CREATE INDEX IF NOT EXISTS idx_applications_session_updated
  ON applications (session_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS confirmation_consumptions (
  action_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_confirmation_expires
  ON confirmation_consumptions (expires_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES workspace_sessions(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_count INTEGER NOT NULL DEFAULT 0,
  recipients JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_session_created
  ON audit_logs (session_id, created_at DESC);
