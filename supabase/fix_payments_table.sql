-- Fix payments table by adding missing 'description' column
-- Run this in your Supabase SQL Editor

-- Add missing columns to payments table
ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS description text;

ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS due_date date;

ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS appointment_id uuid;

ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'pending';

ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS paid_date timestamp with time zone;

-- Update any existing payments with default values
UPDATE public.payments 
SET description = 'Payment for medical services' 
WHERE description IS NULL;

UPDATE public.payments 
SET due_date = CURRENT_DATE 
WHERE due_date IS NULL;

UPDATE public.payments 
SET payment_method = 'pending' 
WHERE payment_method IS NULL;

-- Create/update the appointments table with the correct schema
CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid not null default extensions.uuid_generate_v4 (),
  patient_id uuid null,
  doctor_id uuid null,
  appointment_date date not null,
  appointment_time time without time zone,
  duration_minutes integer null default 30,
  appointment_type text,
  status public.appointment_status null default 'pending'::appointment_status,
  notes text null,
  diagnosis text null,
  prescription text null,
  follow_up_date date null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  constraint appointments_pkey primary key (id)
);

-- ===================================================================
-- ADD MISSING COLUMNS TO EXISTING APPOINTMENTS TABLE
-- ===================================================================

-- Add appointment_time column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'appointment_time'
    ) THEN
        ALTER TABLE public.appointments 
        ADD COLUMN appointment_time time without time zone;
        RAISE NOTICE '✅ Added appointment_time column';
        
        -- If start_time exists, copy its data to appointment_time
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'appointments' 
            AND column_name = 'start_time'
        ) THEN
            UPDATE public.appointments 
            SET appointment_time = start_time 
            WHERE appointment_time IS NULL;
            RAISE NOTICE '📋 Copied start_time data to appointment_time';
        END IF;
    ELSE
        RAISE NOTICE '✅ appointment_time column already exists';
    END IF;
END $$;

-- Add appointment_type column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'appointment_type'
    ) THEN
        ALTER TABLE public.appointments 
        ADD COLUMN appointment_type text DEFAULT 'Consultation';
        RAISE NOTICE '✅ Added appointment_type column';
        
        -- Update existing records with default value
        UPDATE public.appointments 
        SET appointment_type = 'Consultation' 
        WHERE appointment_type IS NULL;
        RAISE NOTICE '📋 Set default appointment_type for existing records';
    ELSE
        RAISE NOTICE '✅ appointment_type column already exists';
    END IF;
END $$;

-- Add duration_minutes column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'duration_minutes'
    ) THEN
        ALTER TABLE public.appointments 
        ADD COLUMN duration_minutes integer DEFAULT 30;
        RAISE NOTICE '✅ Added duration_minutes column';
        
        -- Update existing records with default value
        UPDATE public.appointments 
        SET duration_minutes = 30 
        WHERE duration_minutes IS NULL;
        RAISE NOTICE '📋 Set default duration_minutes for existing records';
    ELSE
        RAISE NOTICE '✅ duration_minutes column already exists';
    END IF;
END $$;

-- Create indexes for appointments table
CREATE INDEX IF NOT EXISTS idx_appointments_date ON public.appointments USING btree (appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON public.appointments USING btree (doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date ON public.appointments USING btree (doctor_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments USING btree (patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_date ON public.appointments USING btree (patient_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_date_status ON public.appointments USING btree (appointment_date, status);

-- Add foreign key constraints if they don't exist
DO $$
BEGIN
    -- Add patient foreign key constraint
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'appointments_patient_id_fkey' 
        AND table_name = 'appointments'
    ) THEN
        ALTER TABLE public.appointments 
        ADD CONSTRAINT appointments_patient_id_fkey 
        FOREIGN KEY (patient_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
        RAISE NOTICE '✅ Patient foreign key constraint created';
    ELSE
        RAISE NOTICE '⚠️ Patient foreign key constraint already exists';
    END IF;

    -- Add doctor foreign key constraint
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'appointments_doctor_id_fkey' 
        AND table_name = 'appointments'
    ) THEN
        ALTER TABLE public.appointments 
        ADD CONSTRAINT appointments_doctor_id_fkey 
        FOREIGN KEY (doctor_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
        RAISE NOTICE '✅ Doctor foreign key constraint created';
    ELSE
        RAISE NOTICE '⚠️ Doctor foreign key constraint already exists';
    END IF;

    -- Add appointment foreign key constraint for payments
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'payments_appointment_id_fkey' 
        AND table_name = 'payments'
    ) THEN
        ALTER TABLE public.payments 
        ADD CONSTRAINT payments_appointment_id_fkey 
        FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;
        RAISE NOTICE '✅ Payments appointment foreign key constraint created';
    ELSE
        RAISE NOTICE '⚠️ Payments appointment foreign key constraint already exists';
    END IF;
END $$;

-- Create trigger functions if they don't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;   
END;
$$ language plpgsql;

-- Add triggers
DROP TRIGGER IF EXISTS update_appointments_updated_at ON appointments;
CREATE TRIGGER update_appointments_updated_at 
    BEFORE UPDATE ON appointments 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for appointments
DROP POLICY IF EXISTS "Users can view their own appointments" ON appointments;
CREATE POLICY "Users can view their own appointments" ON appointments
    FOR SELECT USING (
        auth.uid() = patient_id OR 
        auth.uid() = doctor_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );

DROP POLICY IF EXISTS "Users can create appointments" ON appointments;
CREATE POLICY "Users can create appointments" ON appointments
    FOR INSERT WITH CHECK (
        auth.uid() = patient_id OR 
        auth.uid() = doctor_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'doctor'))
    );

DROP POLICY IF EXISTS "Users can update their own appointments" ON appointments;
CREATE POLICY "Users can update their own appointments" ON appointments
    FOR UPDATE USING (
        auth.uid() = patient_id OR 
        auth.uid() = doctor_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );

-- Create RLS policies for payments
DROP POLICY IF EXISTS "Users can view their own payments" ON payments;
CREATE POLICY "Users can view their own payments" ON payments
    FOR SELECT USING (
        auth.uid() = patient_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );

DROP POLICY IF EXISTS "Users can create payments" ON payments;
CREATE POLICY "Users can create payments" ON payments
    FOR INSERT WITH CHECK (
        auth.uid() = patient_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'doctor'))
    );

-- Grant necessary permissions
GRANT ALL ON public.appointments TO authenticated;
GRANT ALL ON public.payments TO authenticated;

-- ===================================================================
-- STORAGE BUCKET SETUP FOR AVATAR UPLOADS
-- ===================================================================

-- Create the avatars bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars', 
  true,
  10485760, -- 10MB limit (10 * 1024 * 1024)
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Note: Storage policies setup (may require admin privileges)
-- If you get permission errors, the bucket should still work for basic operations
DO $$
BEGIN
  -- Try to create storage policies with error handling
  BEGIN
    -- Create policy to allow users to upload their own avatars
    DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
    CREATE POLICY "Users can upload their own avatar" ON storage.objects
      FOR INSERT WITH CHECK (
        bucket_id = 'avatars' AND 
        (name LIKE auth.uid()::text || '%' OR split_part(name, '-', 1) = auth.uid()::text)
      );
    RAISE NOTICE '✅ Upload policy created successfully!';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create upload policy: %', SQLERRM;
  END;

  BEGIN
    -- Create policy to allow public read access to avatars
    DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
    CREATE POLICY "Anyone can view avatars" ON storage.objects
      FOR SELECT USING (bucket_id = 'avatars');
    RAISE NOTICE '✅ Read policy created successfully!';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create read policy: %', SQLERRM;
  END;

  -- Additional policies for update/delete
  BEGIN
    DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
    CREATE POLICY "Users can update their own avatar" ON storage.objects
      FOR UPDATE USING (
        bucket_id = 'avatars' AND 
        (name LIKE auth.uid()::text || '%' OR split_part(name, '-', 1) = auth.uid()::text)
      );
    DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
    CREATE POLICY "Users can delete their own avatar" ON storage.objects
      FOR DELETE USING (
        bucket_id = 'avatars' AND 
        (name LIKE auth.uid()::text || '%' OR split_part(name, '-', 1) = auth.uid()::text)
      );
    RAISE NOTICE '✅ Update/Delete policies created successfully!';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create update/delete policies: %', SQLERRM;
  END;

END $$;

-- ===================================================================
-- CREATE MISSING PROFILE FUNCTIONS
-- ===================================================================

-- Create update_user_profile function (CORRECTED - ONLY EXISTING COLUMNS)
CREATE OR REPLACE FUNCTION public.update_user_profile(
    user_id uuid,
    profile_data jsonb
)
RETURNS profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result profiles;
BEGIN
    -- Check if user is updating their own profile or is admin
    IF auth.uid() != user_id AND NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Access denied. You can only update your own profile.';
    END IF;

    -- Update the profile with the provided data (ONLY EXISTING COLUMNS)
    UPDATE profiles
    SET 
        full_name = COALESCE((profile_data->>'full_name')::text, full_name),
        email = COALESCE((profile_data->>'email')::text, email),
        phone = COALESCE((profile_data->>'phone')::text, phone),
        date_of_birth = COALESCE((profile_data->>'date_of_birth')::date, date_of_birth),
        address = COALESCE((profile_data->>'address')::text, address),
        emergency_contact = COALESCE((profile_data->>'emergency_contact')::text, emergency_contact),
        emergency_phone = COALESCE((profile_data->>'emergency_phone')::text, emergency_phone),
        
        -- Professional fields (for doctors/nurses)
        specialization = COALESCE((profile_data->>'specialization')::text, specialization),
        department = COALESCE((profile_data->>'department')::text, department),
        experience_years = COALESCE((profile_data->>'experience_years')::integer, experience_years),
        license_number = COALESCE((profile_data->>'license_number')::text, license_number),
        bio = COALESCE((profile_data->>'bio')::text, bio),
        education = COALESCE((profile_data->>'education')::text, education),
        
        -- Medical practice fields (for doctors)
        consultation_fee = COALESCE((profile_data->>'consultation_fee')::numeric, consultation_fee),
        available_for_emergency = COALESCE((profile_data->>'available_for_emergency')::boolean, available_for_emergency),
        telemedicine_available = COALESCE((profile_data->>'telemedicine_available')::boolean, telemedicine_available),
        
        -- Clinic information
        clinic_name = COALESCE((profile_data->>'clinic_name')::text, clinic_name),
        clinic_address = COALESCE((profile_data->>'clinic_address')::text, clinic_address),
        office_hours = COALESCE((profile_data->>'office_hours')::jsonb, office_hours),
        
        -- Professional details
        research_interests = COALESCE((profile_data->>'research_interests')::text, research_interests),
        publications = COALESCE((profile_data->>'publications')::text, publications),
        medical_school = COALESCE((profile_data->>'medical_school')::text, medical_school),
        residency_completed = COALESCE((profile_data->>'residency_completed')::text, residency_completed),
        fellowship_completed = COALESCE((profile_data->>'fellowship_completed')::text, fellowship_completed),
        
        -- Arrays (handle carefully)
        languages_spoken = CASE 
            WHEN profile_data ? 'languages_spoken' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'languages_spoken'))
            ELSE languages_spoken 
        END,
        certifications = CASE 
            WHEN profile_data ? 'certifications' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'certifications'))
            ELSE certifications 
        END,
        awards = CASE 
            WHEN profile_data ? 'awards' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'awards'))
            ELSE awards 
        END,
        professional_memberships = CASE 
            WHEN profile_data ? 'professional_memberships' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'professional_memberships'))
            ELSE professional_memberships 
        END,
        board_certifications = CASE 
            WHEN profile_data ? 'board_certifications' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'board_certifications'))
            ELSE board_certifications 
        END,
        insurance_accepted = CASE 
            WHEN profile_data ? 'insurance_accepted' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'insurance_accepted'))
            ELSE insurance_accepted 
        END,
        
        -- Profile settings and preferences
        email_notifications = COALESCE((profile_data->>'email_notifications')::boolean, email_notifications),
        sms_notifications = COALESCE((profile_data->>'sms_notifications')::boolean, sms_notifications),
        appointment_reminders = COALESCE((profile_data->>'appointment_reminders')::boolean, appointment_reminders),
        medical_updates = COALESCE((profile_data->>'medical_updates')::boolean, medical_updates),
        marketing_emails = COALESCE((profile_data->>'marketing_emails')::boolean, marketing_emails),
        data_sharing = COALESCE((profile_data->>'data_sharing')::boolean, data_sharing),
        
        -- Media
        avatar_url = COALESCE((profile_data->>'avatar_url')::text, avatar_url),
        
        -- Automatically update timestamp
        updated_at = now()
    WHERE id = user_id
    RETURNING * INTO result;

    -- Check if update was successful
    IF result IS NULL THEN
        RAISE EXCEPTION 'Profile not found or update failed for user ID: %', user_id;
    END IF;

    RETURN result;
END;
$$;

-- Create update_user_avatar_url function (used in photo upload)
CREATE OR REPLACE FUNCTION public.update_user_avatar_url(
    user_id uuid,
    new_avatar_url text
)
RETURNS profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result profiles;
BEGIN
    -- Check if user is updating their own avatar or is admin
    IF auth.uid() != user_id AND NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Access denied. You can only update your own avatar.';
    END IF;

    -- Update the avatar URL
    UPDATE profiles
    SET 
        avatar_url = new_avatar_url,
        updated_at = now()
    WHERE id = user_id
    RETURNING * INTO result;

    -- Check if update was successful
    IF result IS NULL THEN
        RAISE EXCEPTION 'Profile not found or avatar update failed for user ID: %', user_id;
    END IF;

    RETURN result;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.update_user_profile(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_avatar_url(uuid, text) TO authenticated;

-- ===================================================================
-- SETUP REVIEWS TABLE RLS POLICIES
-- ===================================================================

-- Enable RLS on reviews table
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$ 
BEGIN
    -- Drop policies if they exist
    BEGIN
        DROP POLICY IF EXISTS "reviews_select_policy" ON public.reviews;
        DROP POLICY IF EXISTS "reviews_insert_policy" ON public.reviews;
        DROP POLICY IF EXISTS "reviews_update_policy" ON public.reviews;
        DROP POLICY IF EXISTS "reviews_delete_policy" ON public.reviews;
        RAISE NOTICE 'Existing review policies dropped (if any)';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE 'No existing policies to drop or error: %', SQLERRM;
    END;
END $$;

-- Create RLS policies for reviews table

-- 1. SELECT policy: Users can read published reviews, and their own reviews regardless of status
CREATE POLICY "reviews_select_policy" ON public.reviews
    FOR SELECT
    USING (
        -- Anyone can read published reviews
        status = 'published'
        OR
        -- Users can read their own reviews (as reviewer)
        (auth.uid() = reviewer_id)
        OR
        -- Users can read reviews about them (as reviewee)
        (auth.uid() = reviewee_id)
        OR
        -- Admins can read all reviews
        (
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
    );

-- 2. INSERT policy: Authenticated users can create reviews where they are the reviewer
CREATE POLICY "reviews_insert_policy" ON public.reviews
    FOR INSERT
    WITH CHECK (
        -- Must be authenticated
        auth.uid() IS NOT NULL
        AND
        -- User must be the reviewer
        auth.uid() = reviewer_id
        AND
        -- Reviewer must exist in profiles
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = reviewer_id
        )
        AND
        -- Reviewee must exist in profiles
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = reviewee_id
        )
        AND
        -- Rating must be valid (1-5)
        rating >= 1 AND rating <= 5
        AND
        -- Title must not be empty
        title IS NOT NULL AND trim(title) != ''
    );

-- 3. UPDATE policy: Users can update their own reviews
CREATE POLICY "reviews_update_policy" ON public.reviews
    FOR UPDATE
    USING (
        -- Must be authenticated
        auth.uid() IS NOT NULL
        AND
        (
            -- Users can update their own reviews
            auth.uid() = reviewer_id
            OR
            -- Admins can update any review
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
    )
    WITH CHECK (
        -- Same conditions as USING clause
        auth.uid() IS NOT NULL
        AND
        (
            auth.uid() = reviewer_id
            OR
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
        AND
        -- Ensure data integrity on update
        rating >= 1 AND rating <= 5
        AND
        title IS NOT NULL AND trim(title) != ''
    );

-- 4. DELETE policy: Users can delete their own reviews, admins can delete any
CREATE POLICY "reviews_delete_policy" ON public.reviews
    FOR DELETE
    USING (
        -- Must be authenticated
        auth.uid() IS NOT NULL
        AND
        (
            -- Users can delete their own reviews
            auth.uid() = reviewer_id
            OR
            -- Admins can delete any review
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
    );

-- Refresh schema cache
NOTIFY pgrst, 'reload schema';
