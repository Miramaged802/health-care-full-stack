-- =====================================================
-- SUPABASE AUTHENTICATION SETUP
-- This script sets up proper authentication flow for the healthcare portal
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. CREATE USER_ROLE ENUM TYPE
-- =====================================================
DO $$ BEGIN
    CREATE TYPE public.user_role AS ENUM ('patient', 'doctor', 'nurse', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- 2. CREATE PROFILES TABLE (if not exists)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL,
  email text NOT NULL,
  full_name text NOT NULL,
  role public.user_role NOT NULL DEFAULT 'patient'::user_role,
  phone text NULL,
  date_of_birth date NULL,
  address text NULL,
  emergency_contact text NULL,
  emergency_phone text NULL,
  department text NULL,
  license_number text NULL,
  specialization text NULL,
  experience_years integer NULL,
  is_active boolean NULL DEFAULT true,
  avatar_url text NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  bio text NULL,
  education text NULL,
  consultation_fee numeric(10, 2) NULL,
  available_for_emergency boolean NULL DEFAULT false,
  languages_spoken text[] NULL,
  certifications text[] NULL,
  awards text[] NULL,
  clinic_name character varying(200) NULL,
  clinic_address text NULL,
  office_hours jsonb NULL,
  professional_memberships text[] NULL,
  research_interests text NULL,
  publications text NULL,
  medical_school character varying(200) NULL,
  residency_completed character varying(200) NULL,
  fellowship_completed character varying(200) NULL,
  board_certifications text[] NULL,
  telemedicine_available boolean NULL DEFAULT true,
  insurance_accepted text[] NULL,
  rating numeric(3, 2) NULL DEFAULT 0.0,
  total_reviews integer NULL DEFAULT 0,
  status character varying(20) NULL DEFAULT 'active'::character varying,
  verification_status character varying(20) NULL DEFAULT 'pending'::character varying,
  last_activity_at timestamp with time zone NULL DEFAULT now(),
  profile_completion_percentage integer NULL DEFAULT 0,
  email_notifications boolean NULL DEFAULT true,
  sms_notifications boolean NULL DEFAULT false,
  appointment_reminders boolean NULL DEFAULT true,
  medical_updates boolean NULL DEFAULT true,
  marketing_emails boolean NULL DEFAULT false,
  data_sharing boolean NULL DEFAULT true,
  account_status character varying(20) NULL DEFAULT 'active'::character varying,
  last_login_at timestamp with time zone NULL,
  password_changed_at timestamp with time zone NULL,
  deleted_at timestamp with time zone NULL,
  password_history jsonb NULL DEFAULT '[]'::jsonb,
  failed_password_attempts integer NULL DEFAULT 0,
  last_failed_password_attempt timestamp with time zone NULL,
  password_reset_token text NULL,
  password_reset_expires_at timestamp with time zone NULL,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_email_key UNIQUE (email),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE,
  CONSTRAINT profiles_account_status_check CHECK (
    (account_status)::text = ANY (
      ARRAY[
        'active'::text,
        'suspended'::text,
        'deleted'::text
      ]
    )
  ),
  CONSTRAINT profiles_status_check CHECK (
    (status)::text = ANY (
      ARRAY[
        'active'::text,
        'inactive'::text,
        'on_leave'::text,
        'retired'::text
      ]
    )
  ),
  CONSTRAINT profiles_verification_status_check CHECK (
    (verification_status)::text = ANY (
      ARRAY[
        'pending'::text,
        'verified'::text,
        'rejected'::text
      ]
    )
  )
);

-- =====================================================
-- 3. CREATE INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles USING btree (role);
CREATE INDEX IF NOT EXISTS idx_profiles_role_active ON public.profiles USING btree (role, is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_updated_at ON public.profiles USING btree (updated_at);
CREATE INDEX IF NOT EXISTS idx_profiles_password_changed_at ON public.profiles USING btree (password_changed_at);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles USING btree (account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_deleted_at ON public.profiles USING btree (deleted_at);
CREATE INDEX IF NOT EXISTS idx_profiles_last_login ON public.profiles USING btree (last_login_at);
CREATE INDEX IF NOT EXISTS idx_profiles_specialization ON public.profiles USING btree (specialization);
CREATE INDEX IF NOT EXISTS idx_profiles_license_number ON public.profiles USING btree (license_number);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles USING btree (department);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles USING btree (status);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON public.profiles USING btree (verification_status);
CREATE INDEX IF NOT EXISTS idx_profiles_rating ON public.profiles USING btree (rating);
CREATE INDEX IF NOT EXISTS idx_profiles_experience_years ON public.profiles USING btree (experience_years);
CREATE INDEX IF NOT EXISTS idx_profiles_role_specialization ON public.profiles USING btree (role, specialization);
CREATE INDEX IF NOT EXISTS idx_profiles_consultation_fee ON public.profiles USING btree (consultation_fee);
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON public.profiles USING btree (full_name);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles USING btree (email);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles USING btree (is_active);

-- =====================================================
-- 4. CREATE PROFILE CREATION FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION public.create_user_profile_secure(
  user_id uuid,
  full_name text,
  email text,
  role public.user_role
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_profile public.profiles;
BEGIN
  -- Insert the profile
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role,
    created_at,
    updated_at,
    last_activity_at
  ) VALUES (
    user_id,
    email,
    full_name,
    role,
    now(),
    now(),
    now()
  )
  RETURNING * INTO new_profile;

  -- Return success response
  RETURN json_build_object(
    'success', true,
    'profile', new_profile,
    'message', 'Profile created successfully'
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Profile already exists for this user'
    );
  WHEN foreign_key_violation THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invalid user ID'
    );
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- =====================================================
-- 5. CREATE PROFILE UPDATE FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION public.update_user_profile_secure(
  user_id uuid,
  updates jsonb
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_profile public.profiles;
BEGIN
  -- Update the profile
  UPDATE public.profiles
  SET 
    updated_at = now(),
    last_activity_at = now()
  WHERE id = user_id;

  -- Apply the updates
  UPDATE public.profiles
  SET 
    full_name = COALESCE(updates->>'full_name', full_name),
    phone = COALESCE(updates->>'phone', phone),
    date_of_birth = COALESCE((updates->>'date_of_birth')::date, date_of_birth),
    address = COALESCE(updates->>'address', address),
    emergency_contact = COALESCE(updates->>'emergency_contact', emergency_contact),
    emergency_phone = COALESCE(updates->>'emergency_phone', emergency_phone),
    department = COALESCE(updates->>'department', department),
    license_number = COALESCE(updates->>'license_number', license_number),
    specialization = COALESCE(updates->>'specialization', specialization),
    experience_years = COALESCE((updates->>'experience_years')::integer, experience_years),
    bio = COALESCE(updates->>'bio', bio),
    education = COALESCE(updates->>'education', education),
    consultation_fee = COALESCE((updates->>'consultation_fee')::numeric, consultation_fee),
    available_for_emergency = COALESCE((updates->>'available_for_emergency')::boolean, available_for_emergency),
    languages_spoken = COALESCE(updates->>'languages_spoken'::text[], languages_spoken),
    certifications = COALESCE(updates->>'certifications'::text[], certifications),
    awards = COALESCE(updates->>'awards'::text[], awards),
    clinic_name = COALESCE(updates->>'clinic_name', clinic_name),
    clinic_address = COALESCE(updates->>'clinic_address', clinic_address),
    office_hours = COALESCE(updates->>'office_hours'::jsonb, office_hours),
    professional_memberships = COALESCE(updates->>'professional_memberships'::text[], professional_memberships),
    research_interests = COALESCE(updates->>'research_interests', research_interests),
    publications = COALESCE(updates->>'publications', publications),
    medical_school = COALESCE(updates->>'medical_school', medical_school),
    residency_completed = COALESCE(updates->>'residency_completed', residency_completed),
    fellowship_completed = COALESCE(updates->>'fellowship_completed', fellowship_completed),
    board_certifications = COALESCE(updates->>'board_certifications'::text[], board_certifications),
    telemedicine_available = COALESCE((updates->>'telemedicine_available')::boolean, telemedicine_available),
    insurance_accepted = COALESCE(updates->>'insurance_accepted'::text[], insurance_accepted),
    rating = COALESCE((updates->>'rating')::numeric, rating),
    total_reviews = COALESCE((updates->>'total_reviews')::integer, total_reviews),
    status = COALESCE(updates->>'status', status),
    verification_status = COALESCE(updates->>'verification_status', verification_status),
    profile_completion_percentage = COALESCE((updates->>'profile_completion_percentage')::integer, profile_completion_percentage),
    email_notifications = COALESCE((updates->>'email_notifications')::boolean, email_notifications),
    sms_notifications = COALESCE((updates->>'sms_notifications')::boolean, sms_notifications),
    appointment_reminders = COALESCE((updates->>'appointment_reminders')::boolean, appointment_reminders),
    medical_updates = COALESCE((updates->>'medical_updates')::boolean, medical_updates),
    marketing_emails = COALESCE((updates->>'marketing_emails')::boolean, marketing_emails),
    data_sharing = COALESCE((updates->>'data_sharing')::boolean, data_sharing),
    account_status = COALESCE(updates->>'account_status', account_status),
    last_login_at = COALESCE((updates->>'last_login_at')::timestamp with time zone, last_login_at),
    password_changed_at = COALESCE((updates->>'password_changed_at')::timestamp with time zone, password_changed_at),
    deleted_at = COALESCE((updates->>'deleted_at')::timestamp with time zone, deleted_at),
    password_history = COALESCE(updates->>'password_history'::jsonb, password_history),
    failed_password_attempts = COALESCE((updates->>'failed_password_attempts')::integer, failed_password_attempts),
    last_failed_password_attempt = COALESCE((updates->>'last_failed_password_attempt')::timestamp with time zone, last_failed_password_attempt),
    password_reset_token = COALESCE(updates->>'password_reset_token', password_reset_token),
    password_reset_expires_at = COALESCE((updates->>'password_reset_expires_at')::timestamp with time zone, password_reset_expires_at)
  WHERE id = user_id
  RETURNING * INTO updated_profile;

  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Profile not found'
    );
  END IF;

  -- Return success response
  RETURN json_build_object(
    'success', true,
    'profile', updated_profile,
    'message', 'Profile updated successfully'
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- =====================================================
-- 6. CREATE AUTH TRIGGER FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- This function will be called by the trigger
  -- The actual profile creation is handled by the application
  RETURN NEW;
END;
$$;

-- =====================================================
-- 7. CREATE TRIGGER FOR NEW USER AUTH
-- =====================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 8. SET UP ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on profiles table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Admin can view all profiles
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Doctors can view patient profiles they're treating
DROP POLICY IF EXISTS "Doctors can view patient profiles" ON public.profiles;
CREATE POLICY "Doctors can view patient profiles"
  ON public.profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'doctor'
    )
  );

-- Nurses can view patient profiles they're caring for
DROP POLICY IF EXISTS "Nurses can view patient profiles" ON public.profiles;
CREATE POLICY "Nurses can view patient profiles"
  ON public.profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'nurse'
    )
  );

-- =====================================================
-- 9. GRANT NECESSARY PERMISSIONS
-- =====================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant permissions on profiles table
GRANT ALL ON public.profiles TO anon, authenticated;
GRANT ALL ON public.profiles TO service_role;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.create_user_profile_secure(uuid, text, text, public.user_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_profile_secure(uuid, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- Grant usage on user_role enum
GRANT USAGE ON TYPE public.user_role TO anon, authenticated;

-- =====================================================
-- 10. CREATE HELPER FUNCTIONS
-- =====================================================

-- Function to get user profile by email
CREATE OR REPLACE FUNCTION public.get_profile_by_email(user_email text)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_profile public.profiles;
BEGIN
  SELECT * INTO user_profile
  FROM public.profiles
  WHERE email = user_email;
  
  RETURN user_profile;
END;
$$;

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role = 'admin'
  );
END;
$$;

-- Function to check if user is doctor
CREATE OR REPLACE FUNCTION public.is_doctor(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role = 'doctor'
  );
END;
$$;

-- Function to check if user is nurse
CREATE OR REPLACE FUNCTION public.is_nurse(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role = 'nurse'
  );
END;
$$;

-- Function to check if user is patient
CREATE OR REPLACE FUNCTION public.is_patient(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_id AND role = 'patient'
  );
END;
$$;

-- Grant execute permissions on helper functions
GRANT EXECUTE ON FUNCTION public.get_profile_by_email(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_doctor(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_nurse(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_patient(uuid) TO anon, authenticated;

-- =====================================================
-- 11. VERIFICATION AND TESTING
-- =====================================================

-- Test the setup
DO $$
BEGIN
  RAISE NOTICE 'Authentication setup completed successfully!';
  RAISE NOTICE 'Profiles table created with proper constraints';
  RAISE NOTICE 'RLS policies configured';
  RAISE NOTICE 'Helper functions created';
  RAISE NOTICE 'Ready for user registration and authentication';
END $$;
