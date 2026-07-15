-- Political Accountability & Promise Tracker
-- PostgreSQL Schema for Supabase

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enum type for promise status
DO $$ BEGIN
  CREATE TYPE promise_status AS ENUM ('kept', 'in_progress', 'broken');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Enum type for policy category
DO $$ BEGIN
  CREATE TYPE policy_category AS ENUM ('Healthcare', 'Economy', 'Governance', 'Infrastructure');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Main promises table
CREATE TABLE IF NOT EXISTS promises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  politician TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status promise_status NOT NULL DEFAULT 'in_progress',
  category policy_category NOT NULL,
  evidence_urls TEXT[] NOT NULL DEFAULT '{}',
  date_made DATE,
  date_by DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast filtering by status
CREATE INDEX IF NOT EXISTS idx_promises_status ON promises (status);

-- Index for fast filtering by category
CREATE INDEX IF NOT EXISTS idx_promises_category ON promises (category);

-- Composite index for common filter combinations
CREATE INDEX IF NOT EXISTS idx_promises_status_category ON promises (status, category);

-- Index for ordering by creation date
CREATE INDEX IF NOT EXISTS idx_promises_created_at ON promises (created_at DESC);

-- Auto-update the updated_at timestamp on row modification
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_promises_updated_at ON promises;
CREATE TRIGGER set_promises_updated_at
  BEFORE UPDATE ON promises
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ─── Row Level Security ─────────────────────────────────────────────────────

-- Enable RLS on the promises table
ALTER TABLE promises ENABLE ROW LEVEL SECURITY;

-- Public read-only policy: anyone can SELECT
DROP POLICY IF EXISTS "Public read access for promises" ON promises;
CREATE POLICY "Public read access for promises"
  ON promises
  FOR SELECT
  USING (true);

-- Explicitly deny all write operations for public/anonymous users
DROP POLICY IF EXISTS "No public insert" ON promises;
CREATE POLICY "No public insert"
  ON promises
  FOR INSERT
  WITH CHECK (false);

DROP POLICY IF EXISTS "No public update" ON promises;
CREATE POLICY "No public update"
  ON promises
  FOR UPDATE
  USING (false);

DROP POLICY IF EXISTS "No public delete" ON promises;
CREATE POLICY "No public delete"
  ON promises
  FOR DELETE
  USING (false);

-- ─── Admin Table ────────────────────────────────────────────────────────────

-- Table to track admin users (optional — Supabase Auth is the primary auth)
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- Admins can see the admin list
DROP POLICY IF EXISTS "Admins can view admins" ON admins;
CREATE POLICY "Admins can view admins"
  ON admins
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only authenticated users matching the admin email can insert/update/delete
-- (Handled by application logic via Service Role API, not directly by RLS)
