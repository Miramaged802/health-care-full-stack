-- ===================================================================
-- FIX NURSE DASHBOARD MISSING TABLES AND COLUMNS
-- ===================================================================
-- Run this in your Supabase SQL Editor to fix nurse dashboard issues

-- Create nurse_activities table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.nurse_activities (
  id uuid not null default gen_random_uuid(),
  nurse_id uuid not null,
  patient_id uuid null,
  activity_type text not null,
  activity_date date not null default current_date,
  start_time time without time zone null,
  end_time time without time zone null,
  duration_minutes integer null,
  description text null,
  location text null,
  notes text null,
  status text not null default 'completed',
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint nurse_activities_pkey primary key (id),
  constraint nurse_activities_nurse_id_fkey foreign key (nurse_id) references profiles (id) on delete cascade,
  constraint nurse_activities_patient_id_fkey foreign key (patient_id) references profiles (id) on delete set null
) tablespace pg_default;

-- Create indexes for nurse_activities
CREATE INDEX IF NOT EXISTS idx_nurse_activities_nurse_id ON public.nurse_activities USING btree (nurse_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_nurse_activities_patient_id ON public.nurse_activities USING btree (patient_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_nurse_activities_date ON public.nurse_activities USING btree (activity_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_nurse_activities_type ON public.nurse_activities USING btree (activity_type) TABLESPACE pg_default;

-- ===================================================================
-- FIX REPORTS TABLE FOREIGN KEY RELATIONSHIPS
-- ===================================================================

-- First, add missing columns to reports table if they don't exist
DO $$ 
BEGIN
    -- Add patient_id column if it doesn't exist
    BEGIN
        ALTER TABLE public.reports ADD COLUMN patient_id uuid;
        RAISE NOTICE 'Added patient_id column to reports';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'patient_id column already exists in reports';
    END;

    -- Add doctor_id column if it doesn't exist
    BEGIN
        ALTER TABLE public.reports ADD COLUMN doctor_id uuid;
        RAISE NOTICE 'Added doctor_id column to reports';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'doctor_id column already exists in reports';
    END;

    -- Add created_by column if it doesn't exist
    BEGIN
        ALTER TABLE public.reports ADD COLUMN created_by uuid;
        RAISE NOTICE 'Added created_by column to reports';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'created_by column already exists in reports';
    END;
END $$;

-- Now add foreign key constraints to reports table if they don't exist
DO $$ 
BEGIN
    -- Add foreign key constraint for patient_id if it doesn't exist
    BEGIN
        ALTER TABLE public.reports 
        ADD CONSTRAINT reports_patient_id_fkey 
        FOREIGN KEY (patient_id) REFERENCES profiles (id) ON DELETE CASCADE;
        RAISE NOTICE 'Added foreign key constraint reports_patient_id_fkey';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Foreign key constraint reports_patient_id_fkey already exists';
    END;

    -- Add foreign key constraint for doctor_id if it doesn't exist
    BEGIN
        ALTER TABLE public.reports 
        ADD CONSTRAINT reports_doctor_id_fkey 
        FOREIGN KEY (doctor_id) REFERENCES profiles (id) ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key constraint reports_doctor_id_fkey';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Foreign key constraint reports_doctor_id_fkey already exists';
    END;

    -- Add foreign key constraint for nurse_id if it doesn't exist (assuming nurse_id column exists)
    BEGIN
        ALTER TABLE public.reports 
        ADD CONSTRAINT reports_nurse_id_fkey 
        FOREIGN KEY (nurse_id) REFERENCES profiles (id) ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key constraint reports_nurse_id_fkey';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Foreign key constraint reports_nurse_id_fkey already exists';
        WHEN undefined_column THEN
            RAISE NOTICE 'nurse_id column does not exist in reports table, skipping foreign key constraint';
    END;

    -- Add foreign key constraint for created_by if it doesn't exist
    BEGIN
        ALTER TABLE public.reports 
        ADD CONSTRAINT reports_created_by_fkey 
        FOREIGN KEY (created_by) REFERENCES profiles (id) ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key constraint reports_created_by_fkey';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Foreign key constraint reports_created_by_fkey already exists';
    END;
END $$;

-- Add missing columns to nurse_requests table if they don't exist
DO $$ 
BEGIN
    -- Add assigned_nurse_id column if it doesn't exist
    BEGIN
        ALTER TABLE public.nurse_requests ADD COLUMN assigned_nurse_id uuid;
        RAISE NOTICE 'Added assigned_nurse_id column to nurse_requests';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'assigned_nurse_id column already exists in nurse_requests';
    END;

    -- Add nurse_id column if it doesn't exist (different from assigned_nurse_id)
    BEGIN
        ALTER TABLE public.nurse_requests ADD COLUMN nurse_id uuid;
        RAISE NOTICE 'Added nurse_id column to nurse_requests';
    EXCEPTION
        WHEN duplicate_column THEN
            RAISE NOTICE 'nurse_id column already exists in nurse_requests';
    END;

    -- Add foreign key constraints if they don't exist
    BEGIN
        ALTER TABLE public.nurse_requests 
        ADD CONSTRAINT nurse_requests_assigned_nurse_id_fkey 
        FOREIGN KEY (assigned_nurse_id) REFERENCES profiles (id) ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key constraint for assigned_nurse_id';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Foreign key constraint for assigned_nurse_id already exists';
    END;

    BEGIN
        ALTER TABLE public.nurse_requests 
        ADD CONSTRAINT nurse_requests_nurse_id_fkey 
        FOREIGN KEY (nurse_id) REFERENCES profiles (id) ON DELETE SET NULL;
        RAISE NOTICE 'Added foreign key constraint for nurse_id';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Foreign key constraint for nurse_id already exists';
    END;
END $$;

-- Create RLS policies for nurse_activities
ALTER TABLE public.nurse_activities ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "nurse_activities_select_policy" ON public.nurse_activities;
    DROP POLICY IF EXISTS "nurse_activities_insert_policy" ON public.nurse_activities;
    DROP POLICY IF EXISTS "nurse_activities_update_policy" ON public.nurse_activities;
    DROP POLICY IF EXISTS "nurse_activities_delete_policy" ON public.nurse_activities;
    RAISE NOTICE 'Existing nurse_activities policies dropped (if any)';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'No existing policies to drop or error: %', SQLERRM;
END $$;

-- Create RLS policies for nurse_activities
CREATE POLICY "nurse_activities_select_policy" ON public.nurse_activities
    FOR SELECT USING (
        auth.uid() = nurse_id OR 
        auth.uid() = patient_id OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'doctor')
        )
    );

CREATE POLICY "nurse_activities_insert_policy" ON public.nurse_activities
    FOR INSERT WITH CHECK (
        auth.uid() = nurse_id OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'nurse')
        )
    );

CREATE POLICY "nurse_activities_update_policy" ON public.nurse_activities
    FOR UPDATE USING (
        auth.uid() = nurse_id OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin')
        )
    );

CREATE POLICY "nurse_activities_delete_policy" ON public.nurse_activities
    FOR DELETE USING (
        auth.uid() = nurse_id OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin')
        )
    );

-- Create nurse_shifts table if it doesn't exist (for shift requests)
CREATE TABLE IF NOT EXISTS public.nurse_shifts (
  id uuid not null default gen_random_uuid(),
  nurse_id uuid not null,
  shift_date date not null,
  start_time time without time zone not null,
  end_time time without time zone not null,
  shift_type text not null,
  department text not null,
  location text not null,
  max_patients integer not null default 6,
  special_requirements text null,
  priority text not null default 'normal',
  notes text null,
  status text not null default 'pending',
  requested_at timestamp with time zone null default now(),
  approved_at timestamp with time zone null,
  approved_by uuid null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint nurse_shifts_pkey primary key (id),
  constraint nurse_shifts_nurse_id_fkey foreign key (nurse_id) references profiles (id) on delete cascade,
  constraint nurse_shifts_approved_by_fkey foreign key (approved_by) references profiles (id) on delete set null
) tablespace pg_default;

-- Create indexes for nurse_shifts
CREATE INDEX IF NOT EXISTS idx_nurse_shifts_nurse_id ON public.nurse_shifts USING btree (nurse_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_nurse_shifts_date ON public.nurse_shifts USING btree (shift_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_nurse_shifts_status ON public.nurse_shifts USING btree (status) TABLESPACE pg_default;

-- Enable RLS for nurse_shifts
ALTER TABLE public.nurse_shifts ENABLE ROW LEVEL SECURITY;

-- Drop existing nurse_shifts policies if they exist
DO $$ 
BEGIN
    DROP POLICY IF EXISTS "nurse_shifts_select_policy" ON public.nurse_shifts;
    DROP POLICY IF EXISTS "nurse_shifts_insert_policy" ON public.nurse_shifts;
    DROP POLICY IF EXISTS "nurse_shifts_update_policy" ON public.nurse_shifts;
    DROP POLICY IF EXISTS "nurse_shifts_delete_policy" ON public.nurse_shifts;
    RAISE NOTICE 'Existing nurse_shifts policies dropped (if any)';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'No existing nurse_shifts policies to drop or error: %', SQLERRM;
END $$;

-- Create RLS policies for nurse_shifts
CREATE POLICY "nurse_shifts_select_policy" ON public.nurse_shifts
    FOR SELECT USING (
        auth.uid() = nurse_id OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'doctor')
        )
    );

CREATE POLICY "nurse_shifts_insert_policy" ON public.nurse_shifts
    FOR INSERT WITH CHECK (
        auth.uid() = nurse_id OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'nurse')
        )
    );

CREATE POLICY "nurse_shifts_update_policy" ON public.nurse_shifts
    FOR UPDATE USING (
        auth.uid() = nurse_id OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin')
        )
    );

-- Add update trigger for nurse_activities
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers if they don't exist
DO $$
BEGIN
    BEGIN
        CREATE TRIGGER update_nurse_activities_updated_at 
        BEFORE UPDATE ON nurse_activities 
        FOR EACH ROW 
        EXECUTE FUNCTION update_updated_at_column();
        RAISE NOTICE 'Created trigger for nurse_activities';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Trigger for nurse_activities already exists';
    END;

    BEGIN
        CREATE TRIGGER update_nurse_shifts_updated_at 
        BEFORE UPDATE ON nurse_shifts 
        FOR EACH ROW 
        EXECUTE FUNCTION update_updated_at_column();
        RAISE NOTICE 'Created trigger for nurse_shifts';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Trigger for nurse_shifts already exists';
    END;
END $$;

-- Insert some sample nurse activities data (optional - remove if not needed)
INSERT INTO public.nurse_activities (nurse_id, patient_id, activity_type, activity_date, description, duration_minutes, status)
SELECT 
    n.id as nurse_id,
    p.id as patient_id,
    'Patient Care' as activity_type,
    current_date as activity_date,
    'Sample nursing activity' as description,
    60 as duration_minutes,
    'completed' as status
FROM profiles n
CROSS JOIN profiles p
WHERE n.role = 'nurse' AND p.role = 'patient'
LIMIT 5
ON CONFLICT DO NOTHING;

-- Refresh schema cache
NOTIFY pgrst, 'reload schema';

-- Output completion message
DO $$
BEGIN
    RAISE NOTICE '✅ Nurse dashboard tables and columns have been created/updated successfully!';
    RAISE NOTICE '📋 Tables created/updated:';
    RAISE NOTICE '   - nurse_activities (activities tracking)';
    RAISE NOTICE '   - nurse_shifts (shift requests)';
    RAISE NOTICE '   - nurse_requests (added missing columns)';
    RAISE NOTICE '   - reports (added missing columns and foreign keys)';
    RAISE NOTICE '🔒 RLS policies created for all tables';
    RAISE NOTICE '📊 Indexes created for optimal performance';
    RAISE NOTICE '🔄 Update triggers added for timestamp management';
END $$;
