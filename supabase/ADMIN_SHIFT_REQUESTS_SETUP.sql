-- Admin Shift Requests Setup
-- Run this script in Supabase SQL Editor to ensure proper admin access to shift requests

-- 1. Create shift_requests table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.shift_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nurse_id uuid NOT NULL,
  shift_date date NOT NULL,
  start_time time without time zone NOT NULL,
  end_time time without time zone NOT NULL,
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
  CONSTRAINT check_future_shift check ((shift_date >= CURRENT_DATE)),
  CONSTRAINT shift_requests_status_check check (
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
  CONSTRAINT check_shift_times check ((end_time > start_time)),
  CONSTRAINT shift_requests_max_patients_check check (
    (
      (max_patients > 0)
      and (max_patients <= 20)
    )
  ),
  CONSTRAINT shift_requests_priority_check check (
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

-- 2. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_shift_requests_date ON public.shift_requests USING btree (shift_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_department ON public.shift_requests USING btree (department) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON public.shift_requests USING btree (nurse_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_priority ON public.shift_requests USING btree (priority) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_requested_at ON public.shift_requests USING btree (requested_at) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_shift_date ON public.shift_requests USING btree (shift_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON public.shift_requests USING btree (status) TABLESPACE pg_default;

-- 3. Enable RLS
ALTER TABLE public.shift_requests ENABLE ROW LEVEL SECURITY;

-- 4. Drop existing policies if they exist
DROP POLICY IF EXISTS "Nurses can view their own shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Nurses can create their own shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Nurses can update their own shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Admins can view all shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Admins can update all shift requests" ON public.shift_requests;

-- 5. Create RLS policies
-- Nurses can view their own shift requests
CREATE POLICY "Nurses can view their own shift requests" ON public.shift_requests
    FOR SELECT USING (auth.uid() = nurse_id);

-- Nurses can create their own shift requests
CREATE POLICY "Nurses can create their own shift requests" ON public.shift_requests
    FOR INSERT WITH CHECK (auth.uid() = nurse_id);

-- Nurses can update their own shift requests (but not status if approved/rejected)
CREATE POLICY "Nurses can update their own shift requests" ON public.shift_requests
    FOR UPDATE USING (auth.uid() = nurse_id AND status IN ('pending', 'cancelled'));

-- Admins can view all shift requests
CREATE POLICY "Admins can view all shift requests" ON public.shift_requests
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Admins can update all shift requests (for status changes)
CREATE POLICY "Admins can update all shift requests" ON public.shift_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- 6. Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_shift_requests_updated_at ON public.shift_requests;
CREATE TRIGGER update_shift_requests_updated_at 
    BEFORE UPDATE ON public.shift_requests 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- 7. Create trigger for shift completion stats (if function exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_stats_on_shift_completion') THEN
        DROP TRIGGER IF EXISTS trigger_shift_completion_stats ON public.shift_requests;
        CREATE TRIGGER trigger_shift_completion_stats
            AFTER UPDATE ON public.shift_requests 
            FOR EACH ROW 
            EXECUTE FUNCTION update_stats_on_shift_completion();
    END IF;
END $$;

-- 8. Insert some sample data for testing (optional)
INSERT INTO public.shift_requests (
    nurse_id,
    shift_date,
    start_time,
    end_time,
    shift_type,
    department,
    location,
    max_patients,
    priority,
    notes,
    status
) 
SELECT 
    p.id,
    CURRENT_DATE + INTERVAL '1 day',
    '08:00:00',
    '16:00:00',
    'Day Shift',
    'Emergency',
    'Emergency Ward A',
    8,
    'high',
    'Emergency coverage needed',
    'pending'
FROM profiles p 
WHERE p.role = 'nurse' 
LIMIT 1
ON CONFLICT DO NOTHING;

-- 9. Verify setup
SELECT 
    'Shift Requests Table Setup Complete' as status,
    COUNT(*) as total_shift_requests,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_requests,
    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_requests
FROM public.shift_requests;
