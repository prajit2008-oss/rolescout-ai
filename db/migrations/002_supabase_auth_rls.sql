-- RoleScout AI — Supabase Authentication & Strict Row Level Security Migration (002_supabase_auth_rls.sql)
-- Apply this migration inside your Supabase SQL Editor or CLI before enabling production access.
-- All tables isolate records by `auth.uid() = user_id` so neither Guests nor Normal Users can access another identity's rows.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User & Guest Profiles (linked 1:1 to auth.users; retains same auth.uid() when linking anonymous -> permanent account)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  is_anonymous BOOLEAN NOT NULL DEFAULT TRUE,
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'B.E. Student',
  education TEXT NOT NULL DEFAULT '',
  course TEXT NOT NULL DEFAULT '',
  experience_level TEXT NOT NULL DEFAULT 'student' CHECK (experience_level IN ('student', 'fresher', 'junior', 'any')),
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  remote_preference TEXT NOT NULL DEFAULT 'any' CHECK (remote_preference IN ('any', 'remote', 'hybrid', 'onsite')),
  interests JSONB NOT NULL DEFAULT '[]'::jsonb,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta', 'hi')),
  tone TEXT NOT NULL DEFAULT 'concise' CHECK (tone IN ('concise', 'warm', 'direct')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Search History Runs
CREATE TABLE IF NOT EXISTS public.search_runs (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en', 'ta', 'hi')),
  tone TEXT NOT NULL CHECK (tone IN ('concise', 'warm', 'direct')),
  status TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  top_company TEXT,
  top_fit_score INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sr_user_created
  ON public.search_runs (user_id, created_at DESC);

-- 3. Discovered Opportunities (deduplicated per user by source_url)
CREATE TABLE IF NOT EXISTS public.discovered_opportunities (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL,
  source_url TEXT NOT NULL,
  fit_score INTEGER NOT NULL DEFAULT 0,
  payload JSONB NOT NULL,
  discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, source_url)
);

CREATE INDEX IF NOT EXISTS idx_opp_user_discovered
  ON public.discovered_opportunities (user_id, discovered_at DESC);

-- 4. Application Pipeline Tracker (Saved -> Interested -> Applied -> Assessment -> Interview -> Offer -> Rejected)
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL,
  company TEXT NOT NULL,
  role_title TEXT NOT NULL,
  location TEXT NOT NULL,
  work_arrangement TEXT NOT NULL DEFAULT 'unspecified' CHECK (work_arrangement IN ('remote', 'hybrid', 'onsite', 'unspecified')),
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
  UNIQUE (user_id, source_url)
);

CREATE INDEX IF NOT EXISTS idx_apps_user_updated
  ON public.applications (user_id, updated_at DESC);

-- 5. One-Time Confirmation Nonces (prevents replay attacks)
CREATE TABLE IF NOT EXISTS public.confirmation_consumptions (
  action_id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conf_expires
  ON public.confirmation_consumptions (expires_at);

CREATE INDEX IF NOT EXISTS idx_conf_user_id
  ON public.confirmation_consumptions (user_id);

-- 6. Irreversible Action Audit Trail
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_count INTEGER NOT NULL DEFAULT 0,
  recipients JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('executed', 'blocked_replay', 'blocked_expired', 'blocked_security')),
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_user_created
  ON public.audit_logs (user_id, created_at DESC);

-- =========================================================================
-- STRICT ROW LEVEL SECURITY (RLS) POLICIES USING auth.uid()
-- =========================================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.search_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_runs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.discovered_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovered_opportunities FORCE ROW LEVEL SECURITY;

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications FORCE ROW LEVEL SECURITY;

ALTER TABLE public.confirmation_consumptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.confirmation_consumptions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

-- user_profiles policies
DROP POLICY IF EXISTS "user_profiles_select_own" ON public.user_profiles;
CREATE POLICY "user_profiles_select_own" ON public.user_profiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_profiles_insert_own" ON public.user_profiles;
CREATE POLICY "user_profiles_insert_own" ON public.user_profiles
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_profiles_update_own" ON public.user_profiles;
CREATE POLICY "user_profiles_update_own" ON public.user_profiles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- search_runs policies
DROP POLICY IF EXISTS "search_runs_select_own" ON public.search_runs;
CREATE POLICY "search_runs_select_own" ON public.search_runs
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "search_runs_insert_own" ON public.search_runs;
CREATE POLICY "search_runs_insert_own" ON public.search_runs
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "search_runs_update_own" ON public.search_runs;
CREATE POLICY "search_runs_update_own" ON public.search_runs
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- discovered_opportunities policies
DROP POLICY IF EXISTS "discovered_opportunities_all_own" ON public.discovered_opportunities;
CREATE POLICY "discovered_opportunities_all_own" ON public.discovered_opportunities
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- applications policies
DROP POLICY IF EXISTS "applications_select_own" ON public.applications;
CREATE POLICY "applications_select_own" ON public.applications
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "applications_insert_own" ON public.applications;
CREATE POLICY "applications_insert_own" ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "applications_update_own" ON public.applications;
CREATE POLICY "applications_update_own" ON public.applications
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "applications_delete_own" ON public.applications;
CREATE POLICY "applications_delete_own" ON public.applications
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- confirmation_consumptions policies (insert & select own only; never update/delete)
DROP POLICY IF EXISTS "confirmation_consumptions_select_own" ON public.confirmation_consumptions;
CREATE POLICY "confirmation_consumptions_select_own" ON public.confirmation_consumptions
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "confirmation_consumptions_insert_own" ON public.confirmation_consumptions;
CREATE POLICY "confirmation_consumptions_insert_own" ON public.confirmation_consumptions
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- audit_logs policies (append-only own audit logs)
DROP POLICY IF EXISTS "audit_logs_select_own" ON public.audit_logs;
CREATE POLICY "audit_logs_select_own" ON public.audit_logs
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "audit_logs_insert_own" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_own" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- Explicitly grant authenticated users Data API privileges (RLS still restricts every row to auth.uid() = user_id)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_profiles, public.search_runs, public.discovered_opportunities, public.applications TO authenticated;
GRANT SELECT, INSERT ON public.confirmation_consumptions, public.audit_logs TO authenticated;

-- Prevent unauthenticated anon role direct table access
REVOKE ALL ON public.user_profiles, public.search_runs, public.discovered_opportunities, public.applications, public.confirmation_consumptions, public.audit_logs FROM anon;
