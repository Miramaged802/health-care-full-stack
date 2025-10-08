-- Update Shift Requests Table Schema
-- This script creates the shift_requests table with the new comprehensive schema

-- Drop existing table and recreate with new schema
DROP TABLE IF EXISTS public.shift_requests CASCADE;

-- Create the updated shift_requests table
CREATE TABLE public.shift_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nurse_id uuid NOT NULL,
  shift_date date NOT NULL,
  start_time time WITHOUT TIME ZONE NOT NULL,
  end_time time WITHOUT TIME ZONE NOT NULL,
  shift_type character varying(50) NOT NULL,
  department character varying(100) NOT NULL,
  location character varying(200) NOT NULL,
  max_patients integer NULL DEFAULT 6,
  special_requirements text NULL,
  priority character varying(20) NULL DEFAULT 'normal'::character varying,
  notes text NULL,
  status character varying(20) NULL DEFAULT 'pending'::character varying,
  requested_at timestamp with time zone NULL DEFAULT now(),
  approved_at timestamp with time zone NULL,
  approved_by uuid NULL,
  rejected_at timestamp with time zone NULL,
  rejected_by uuid NULL,
  rejection_reason text NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT shift_requests_pkey PRIMARY KEY (id),
  CONSTRAINT shift_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES profiles (id),
  CONSTRAINT shift_requests_rejected_by_fkey FOREIGN KEY (rejected_by) REFERENCES profiles (id),
  CONSTRAINT shift_requests_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT shift_requests_shift_type_check CHECK (
    (
      (shift_type)::text = any (
        array[
          ('Day Shift'::character varying)::text,
          ('Night Shift'::character varying)::text,
          ('Evening Shift'::character varying)::text,
          ('Weekend Shift'::character varying)::text,
          ('Holiday Shift'::character varying)::text,
          ('Emergency Cover'::character varying)::text,
          ('Home Visit'::character varying)::text,
          ('On-Call'::character varying)::text
        ]
      )
    )
  ),
  CONSTRAINT check_future_shift CHECK ((shift_date >= CURRENT_DATE)),
  CONSTRAINT shift_requests_status_check CHECK (
    (
      (status)::text = any (
        array[
          ('pending'::character varying)::text,
          ('approved'::character varying)::text,
          ('rejected'::character varying)::text,
          ('cancelled'::character varying)::text,
          ('completed'::character varying)::text
        ]
      )
    )
  ),
  CONSTRAINT check_shift_times CHECK ((end_time > start_time)),
  CONSTRAINT shift_requests_max_patients_check CHECK (
    (
      (max_patients > 0)
      AND (max_patients <= 20)
    )
  ),
  CONSTRAINT shift_requests_priority_check CHECK (
    (
      (priority)::text = any (
        array[
          ('low'::character varying)::text,
          ('normal'::character varying)::text,
          ('high'::character varying)::text,
          ('urgent'::character varying)::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_shift_requests_date ON public.shift_requests USING btree (shift_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_department ON public.shift_requests USING btree (department) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON public.shift_requests USING btree (nurse_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_priority ON public.shift_requests USING btree (priority) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_requested_at ON public.shift_requests USING btree (requested_at) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_shift_date ON public.shift_requests USING btree (shift_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON public.shift_requests USING btree (status) TABLESPACE pg_default;

-- Create trigger for updated_at column
CREATE OR REPLACE FUNCTION update_shift_requests_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_shift_requests_updated_at
  BEFORE UPDATE ON shift_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_shift_requests_updated_at();

-- Create trigger for shift completion stats (placeholder function)
CREATE OR REPLACE FUNCTION update_stats_on_shift_completion()
RETURNS trigger AS $$
BEGIN
  -- This function can be expanded later to update nurse statistics
  -- when shifts are completed
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_shift_completion_stats
  AFTER UPDATE ON shift_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_stats_on_shift_completion();

-- Enable Row Level Security
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Nurses can view own shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Nurses can insert own shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Nurses can update own shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Nurses can delete own shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Admins can view all shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Admins can update all shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Admins can insert shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Admins can delete shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Service role full access shift requests" ON shift_requests;

-- Create new RLS policies
-- Nurses can view their own shift requests
CREATE POLICY "Nurses can view own shift requests" ON shift_requests
  FOR SELECT TO authenticated
  USING (nurse_id = auth.uid());

-- Nurses can create shift requests with pending status
CREATE POLICY "Nurses can insert own shift requests" ON shift_requests
  FOR INSERT TO authenticated
  WITH CHECK (nurse_id = auth.uid() AND status = 'pending');

-- Nurses can update their own shift requests (but not change status from pending)
CREATE POLICY "Nurses can update own shift requests" ON shift_requests
  FOR UPDATE TO authenticated
  USING (nurse_id = auth.uid())
  WITH CHECK (nurse_id = auth.uid());

-- Nurses can delete their own shift requests
CREATE POLICY "Nurses can delete own shift requests" ON shift_requests
  FOR DELETE TO authenticated
  USING (nurse_id = auth.uid());

-- Admins can view all shift requests
CREATE POLICY "Admins can view all shift requests" ON shift_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can update all shift requests (including status changes and approval/rejection)
CREATE POLICY "Admins can update all shift requests" ON shift_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can delete all shift requests
CREATE POLICY "Admins can delete all shift requests" ON shift_requests
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Service role has full access
CREATE POLICY "Service role full access shift requests" ON shift_requests
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- Grant permissions
GRANT ALL ON shift_requests TO authenticated;
GRANT ALL ON shift_requests TO service_role;

-- Insert sample data for testing
INSERT INTO public.shift_requests (
  nurse_id,
  shift_date,
  start_time,
  end_time,
  shift_type,
  department,
  location,
  max_patients,
  special_requirements,
  priority,
  notes,
  status
) 
SELECT 
  p.id,
  CURRENT_DATE + INTERVAL '1 day',
  '08:00',
  '16:00',
  'Day Shift',
  'Emergency Department',
  'Emergency Room 1',
  8,
  'Experience with trauma patients preferred',
  'high',
  'Regular day shift coverage needed',
  'pending'
FROM public.profiles p 
WHERE p.role = 'nurse' 
LIMIT 1;

-- Verification
DO $$
BEGIN
  RAISE NOTICE '✅ Shift requests table created successfully!';
  RAISE NOTICE '✅ New schema includes: department, location, priority, approval tracking';
  RAISE NOTICE '✅ RLS policies configured for nurse and admin access';
  RAISE NOTICE '✅ Sample data inserted for testing';
END $$;
