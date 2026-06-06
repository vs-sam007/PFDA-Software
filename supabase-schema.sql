-- ============================================================
-- PFDA Academy — Supabase Cloud Schema
-- Run this script in your Supabase SQL Editor
-- ============================================================

-- STEP 1: Create tables

-- Branches
CREATE TABLE IF NOT EXISTS branches (
  id BIGSERIAL PRIMARY KEY,
  branch_code TEXT NOT NULL UNIQUE,
  branch_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Users (mirrors local users for RLS context)
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK(role IN ('owner', 'branch_admin', 'admin', 'teacher')),
  branch_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Fee Transactions (synchronized from local SQLite)
CREATE TABLE IF NOT EXISTS fee_transactions (
  id BIGINT PRIMARY KEY,
  branch_id TEXT NOT NULL,
  student_id BIGINT NOT NULL,
  student_name TEXT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  payment_mode TEXT NOT NULL,
  receipt_no TEXT NOT NULL,
  payment_date DATE NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'synced' CHECK(sync_status IN ('pending', 'synced', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_fee_tx_branch ON fee_transactions(branch_id);
CREATE INDEX IF NOT EXISTS idx_fee_tx_date ON fee_transactions(payment_date);
CREATE INDEX IF NOT EXISTS idx_fee_tx_receipt ON fee_transactions(receipt_no);

-- STEP 2: Seed branches
INSERT INTO branches (branch_code, branch_name) VALUES ('001', 'Main Branch') ON CONFLICT (branch_code) DO NOTHING;
INSERT INTO branches (branch_code, branch_name) VALUES ('002', 'Sub Branch') ON CONFLICT (branch_code) DO NOTHING;

-- STEP 3: Seed users (for RLS mapping)
INSERT INTO users (username, role, branch_id) VALUES ('owner', 'owner', NULL) ON CONFLICT (username) DO NOTHING;
INSERT INTO users (username, role, branch_id) VALUES ('branch001', 'branch_admin', '001') ON CONFLICT (username) DO NOTHING;
INSERT INTO users (username, role, branch_id) VALUES ('branch002', 'branch_admin', '002') ON CONFLICT (username) DO NOTHING;

-- ============================================================
-- STEP 4: Row Level Security (RLS) Policies
-- ============================================================

-- Enable RLS on fee_transactions
ALTER TABLE fee_transactions ENABLE ROW LEVEL SECURITY;

-- Helper function: get the current user's role from the users table
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM users 
  WHERE username = (
    SELECT SPLIT_PART(auth.email(), '@', 1)
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- Helper function: get the current user's branch_id
CREATE OR REPLACE FUNCTION get_user_branch_id()
RETURNS TEXT AS $$
  SELECT branch_id FROM users 
  WHERE username = (
    SELECT SPLIT_PART(auth.email(), '@', 1)
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- Policy: OWNER can see everything
CREATE POLICY "owner_full_access" ON fee_transactions
  FOR ALL
  USING (get_user_role() = 'owner')
  WITH CHECK (get_user_role() = 'owner');

-- Policy: BRANCH_ADMIN, ADMIN, TEACHER can only see/manage their own branch
CREATE POLICY "branch_specific_access" ON fee_transactions
  FOR ALL
  USING (
    get_user_role() IN ('branch_admin', 'admin', 'teacher') 
    AND branch_id = get_user_branch_id()
  )
  WITH CHECK (
    get_user_role() IN ('branch_admin', 'admin', 'teacher') 
    AND branch_id = get_user_branch_id()
  );

-- ============================================================
-- STEP 5: Enable Realtime on fee_transactions
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE fee_transactions;

-- ============================================================
-- Done! Your Supabase cloud schema is now ready.
-- ============================================================
