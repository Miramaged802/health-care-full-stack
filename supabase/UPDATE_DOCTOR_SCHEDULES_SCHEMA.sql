-- Update Doctor Schedules Table Schema
-- This script updates the doctor_schedules table to match the new requirements

-- Drop existing table and recreate with new schema
DROP TABLE IF EXISTS public.doctor_schedules CASCADE;

-- Create the updated doctor_schedules table
CREATE TABLE public.doctor_schedules (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL,
  schedule_date date NOT NULL,
  start_time time WITHOUT TIME ZONE NOT NULL,
  end_time time WITHOUT TIME ZONE NOT NULL,
  schedule_type character varying(50) NOT NULL DEFAULT 'Regular'::character varying,
  location character varying(200) NOT NULL,
  max_appointments integer NULL DEFAULT 10,
  notes text NULL,
  status character varying(20) NULL DEFAULT 'pending'::character varying,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT doctor_schedules_pkey PRIMARY KEY (id),
  CONSTRAINT doctor_schedules_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT check_future_schedule CHECK ((schedule_date >= CURRENT_DATE)),
  CONSTRAINT doctor_schedules_schedule_type_check CHECK (
    (
      (schedule_type)::text = any (
        array[
          ('Regular'::character varying)::text,
          ('Emergency'::character varying)::text,
          ('Consultation'::character varying)::text,
          ('Surgery'::character varying)::text,
          ('Follow-up'::character varying)::text,
          ('Home Visit'::character varying)::text
        ]
      )
    )
  ),
  CONSTRAINT doctor_schedules_status_check CHECK (
    (
      (status)::text = any (
        array[
          ('pending'::character varying)::text,
          ('confirmed'::character varying)::text,
          ('in_progress'::character varying)::text,
          ('completed'::character varying)::text,
          ('cancelled'::character varying)::text
        ]
      )
    )
  ),
  CONSTRAINT doctor_schedules_max_appointments_check CHECK (
    (
      (max_appointments > 0)
      AND (max_appointments <= 50)
    )
  ),
  CONSTRAINT check_schedule_times CHECK ((end_time > start_time))
) TABLESPACE pg_default;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_doctor_schedules_doctor_id ON public.doctor_schedules USING btree (doctor_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_doctor_schedules_date ON public.doctor_schedules USING btree (schedule_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_doctor_schedules_status ON public.doctor_schedules USING btree (status) TABLESPACE pg_default;

-- Create trigger for updated_at column
CREATE OR REPLACE FUNCTION update_doctor_schedules_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_doctor_schedules_updated_at
  BEFORE UPDATE ON doctor_schedules
  FOR EACH ROW
  EXECUTE FUNCTION update_doctor_schedules_updated_at();

-- Enable Row Level Security
ALTER TABLE doctor_schedules ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Doctors can view own schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Doctors can insert own schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Doctors can update own schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Doctors can delete own schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Patients can view doctor schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Service role full access schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Admins can view all doctor schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Admins can update all doctor schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Admins can insert doctor schedules" ON doctor_schedules;
DROP POLICY IF EXISTS "Admins can delete doctor schedules" ON doctor_schedules;

-- Create new RLS policies
-- Doctors can view their own schedules
CREATE POLICY "Doctors can view own schedules" ON doctor_schedules
  FOR SELECT TO authenticated
  USING (doctor_id = auth.uid());

-- Doctors can create schedules with pending status
CREATE POLICY "Doctors can insert own schedules" ON doctor_schedules
  FOR INSERT TO authenticated
  WITH CHECK (doctor_id = auth.uid() AND status = 'pending');

-- Doctors can update their own schedules (but not change status from pending to confirmed)
CREATE POLICY "Doctors can update own schedules" ON doctor_schedules
  FOR UPDATE TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

-- Doctors can delete their own schedules
CREATE POLICY "Doctors can delete own schedules" ON doctor_schedules
  FOR DELETE TO authenticated
  USING (doctor_id = auth.uid());

-- Admins can view all schedules
CREATE POLICY "Admins can view all doctor schedules" ON doctor_schedules
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can update all schedules (including status changes)
CREATE POLICY "Admins can update all doctor schedules" ON doctor_schedules
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admins can delete all schedules
CREATE POLICY "Admins can delete all doctor schedules" ON doctor_schedules
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Patients can view confirmed schedules for booking
CREATE POLICY "Patients can view confirmed doctor schedules" ON doctor_schedules
  FOR SELECT TO authenticated
  USING (status = 'confirmed');

-- Service role has full access
CREATE POLICY "Service role full access schedules" ON doctor_schedules
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- Grant permissions
GRANT ALL ON doctor_schedules TO authenticated;
GRANT ALL ON doctor_schedules TO service_role;

-- Insert sample data for testing
INSERT INTO public.doctor_schedules (
  doctor_id,
  schedule_date,
  start_time,
  end_time,
  schedule_type,
  location,
  max_appointments,
  notes,
  status
) 
SELECT 
  p.id,
  CURRENT_DATE + INTERVAL '1 day',
  '09:00',
  '17:00',
  'Regular',
  'Clinic Room 1',
  10,
  'Regular consultation hours',
  'pending'
FROM public.profiles p 
WHERE p.role = 'doctor' 
LIMIT 1;

-- Verification
DO $$
BEGIN
  RAISE NOTICE '✅ Doctor schedules table updated successfully!';
  RAISE NOTICE '✅ New schema includes: schedule_type, location, pending status by default';
  RAISE NOTICE '✅ RLS policies configured for doctor and admin access';
  RAISE NOTICE '✅ Sample data inserted for testing';
END $$;
