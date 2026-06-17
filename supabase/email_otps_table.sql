-- ============================================================
-- RUN THIS IN YOUR SUPABASE SQL EDITOR
-- Dashboard → SQL Editor → New query → Paste → Run
-- ============================================================

-- Table to store pending OTPs before student account creation
CREATE TABLE IF NOT EXISTS public.email_otps (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email      TEXT NOT NULL,
  otp        TEXT NOT NULL,
  form_data  JSONB NOT NULL,        -- stores full registration form data
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast email lookups
CREATE INDEX IF NOT EXISTS email_otps_email_idx ON public.email_otps (email);

-- Row Level Security: this table is accessed only via service_role (API routes)
-- so no public access is needed
ALTER TABLE public.email_otps ENABLE ROW LEVEL SECURITY;

-- Deny all direct access (API routes use service_role which bypasses RLS)
CREATE POLICY "No direct access to email_otps"
  ON public.email_otps FOR ALL
  USING (false);
