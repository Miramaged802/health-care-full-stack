-- 🔐 CREATE PASSWORD AUDIT LOG TABLE 🔐
-- Run this in Supabase SQL Editor

-- Create password_audit_log table
CREATE TABLE IF NOT EXISTS public.password_audit_log (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  user_id uuid NOT NULL,
  action text NOT NULL,
  status text NOT NULL,
  ip_address inet NULL,
  user_agent text NULL,
  details jsonb NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT password_audit_log_pkey PRIMARY KEY (id),
  CONSTRAINT password_audit_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_password_audit_log_user_id 
ON public.password_audit_log USING btree (user_id) 
TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_password_audit_log_created_at 
ON public.password_audit_log USING btree (created_at) 
TABLESPACE pg_default;

-- Enable RLS
ALTER TABLE public.password_audit_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view own audit logs" ON public.password_audit_log;
CREATE POLICY "Users can view own audit logs" 
ON public.password_audit_log FOR SELECT 
USING (auth.uid() = user_id);

-- Allow service role to insert audit logs
DROP POLICY IF EXISTS "Service can insert audit logs" ON public.password_audit_log;
CREATE POLICY "Service can insert audit logs" 
ON public.password_audit_log FOR INSERT 
WITH CHECK (true);

-- Verify table creation
SELECT 
    'password_audit_log table created successfully' as status,
    COUNT(*) as record_count
FROM public.password_audit_log;

-- Test insert (optional)
-- INSERT INTO public.password_audit_log (user_id, action, status, details) 
-- VALUES (
--     '00000000-0000-0000-0000-000000000000'::uuid, 
--     'test', 
--     'success', 
--     '{"test": true}'::jsonb
-- );
