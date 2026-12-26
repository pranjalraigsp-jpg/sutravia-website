-- Stage 2 Migration: 001_leads.sql
-- Least-privilege schema & Row Level Security for Sutravia Portfolio (Supabase Postgres)
-- NOTE: Run the role creation step ONCE manually in the Supabase SQL Editor with your own
-- strong random password (NEVER commit any database password to Git).

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Leads table (strictly minimized to fields collected by popup/contact/chatbot)
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (char_length(trim(email)) BETWEEN 3 AND 254),
  phone text NULL CHECK (phone IS NULL OR char_length(phone) <= 32),
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 2000),
  source text NOT NULL CHECK (source IN ('welcome-gate', 'contact-form', 'book-button', 'chatbot')),
  ip_hash text NOT NULL CHECK (ip_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'archived'))
);

CREATE INDEX IF NOT EXISTS idx_leads_created_at_desc
  ON public.leads (created_at DESC);

-- 3. Enable Row Level Security on EVERY table
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke all access from public, anon, and authenticated roles (NO policies for them)
REVOKE ALL ON TABLE public.leads FROM PUBLIC;
REVOKE ALL ON TABLE public.leads FROM anon;
REVOKE ALL ON TABLE public.leads FROM authenticated;

-- 4. Least-privilege role permissions for `app_backend`
-- Create the role manually first in Supabase SQL Editor:
--   CREATE ROLE app_backend WITH LOGIN PASSWORD '<YOUR_STRONG_RANDOM_PASSWORD>' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO app_backend;

-- Restrict app_backend strictly to INSERT on user-provided + server-hashed columns (NO SELECT/UPDATE/DELETE, NO DDL)
REVOKE ALL ON TABLE public.leads FROM app_backend;
GRANT INSERT (name, email, phone, message, source, ip_hash) ON TABLE public.leads TO app_backend;

-- RLS policy permitting INSERT only for app_backend (anon & authenticated retain zero policies)
DROP POLICY IF EXISTS app_backend_insert_leads ON public.leads;
CREATE POLICY app_backend_insert_leads
  ON public.leads
  FOR INSERT
  TO app_backend
  WITH CHECK (
    char_length(trim(name)) BETWEEN 1 AND 100
    AND char_length(trim(email)) BETWEEN 3 AND 254
    AND (phone IS NULL OR char_length(phone) <= 32)
    AND char_length(message) <= 2000
    AND source IN ('welcome-gate', 'contact-form', 'book-button', 'chatbot')
    AND ip_hash ~ '^[a-f0-9]{64}$'
  );
