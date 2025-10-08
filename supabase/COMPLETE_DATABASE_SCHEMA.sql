-- =====================================================
-- COMPLETE DATABASE SCHEMA FOR HEALTHCARE PORTAL
-- =====================================================
-- This file contains the complete database schema for the healthcare portal
-- Run this in Supabase SQL Editor to set up the entire database

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. ENUM TYPES
-- =====================================================

-- User role enum
DO $$ BEGIN
    CREATE TYPE public.user_role AS ENUM ('patient', 'doctor', 'nurse', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Appointment status enum
DO $$ BEGIN
    CREATE TYPE public.appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Payment status enum
DO $$ BEGIN
    CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'overdue', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Room status enum
DO $$ BEGIN
    CREATE TYPE public.room_status AS ENUM ('available', 'occupied', 'maintenance', 'reserved');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Request status enum
DO $$ BEGIN
    CREATE TYPE public.request_status AS ENUM ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Priority level enum
DO $$ BEGIN
    CREATE TYPE public.priority_level AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Shift type enum
DO $$ BEGIN
    CREATE TYPE public.shift_type AS ENUM ('morning', 'afternoon', 'night', 'full_day', 'Day Shift', 'Night Shift', 'Evening Shift', 'Weekend Shift', 'Holiday Shift', 'Emergency Cover', 'Home Visit', 'On-Call');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- 2. PROFILES TABLE (MAIN USER TABLE)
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
-- 3. ROOMS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.rooms (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    room_number text NOT NULL,
    room_type text NOT NULL,
    floor integer NOT NULL,
    capacity integer NULL DEFAULT 1,
    daily_rate numeric(10, 2) NOT NULL,
    equipment text[] NULL DEFAULT '{}'::text[],
    status public.room_status NULL DEFAULT 'available'::room_status,
    description text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT rooms_pkey PRIMARY KEY (id),
    CONSTRAINT rooms_room_number_key UNIQUE (room_number)
);

-- =====================================================
-- 4. APPOINTMENTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.appointments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    doctor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    appointment_date date NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    status public.appointment_status NOT NULL DEFAULT 'pending'::appointment_status,
    notes text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT appointments_pkey PRIMARY KEY (id),
    CONSTRAINT check_appointment_times CHECK (end_time > start_time)
);

-- =====================================================
-- 5. MEDICAL RECORDS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.medical_records (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    doctor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    record_type text NOT NULL,
    title text NOT NULL,
    description text NULL,
    test_results jsonb NULL,
    record_date date NOT NULL,
    is_critical boolean NULL DEFAULT false,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT medical_records_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 6. ROOM BOOKINGS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.room_bookings (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    check_in_date date NOT NULL,
    check_out_date date NOT NULL,
    total_cost numeric(10, 2) NOT NULL,
    status public.request_status NOT NULL DEFAULT 'pending'::request_status,
    special_requirements text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT room_bookings_pkey PRIMARY KEY (id),
    CONSTRAINT check_booking_dates CHECK (check_out_date > check_in_date)
);

-- =====================================================
-- 7. NURSE REQUESTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.nurse_requests (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    nurse_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    request_type text NOT NULL,
    description text NOT NULL,
    address text NOT NULL,
    requested_date date NOT NULL,
    requested_time time NOT NULL,
    duration_hours integer NOT NULL DEFAULT 1,
    priority text NOT NULL DEFAULT 'normal',
    status text NOT NULL DEFAULT 'pending',
    services text[] NULL DEFAULT '{}'::text[],
    special_instructions text NULL,
    estimated_cost numeric(10, 2) NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT nurse_requests_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 8. PAYMENTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.payments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount numeric(10, 2) NOT NULL,
    payment_method text NOT NULL,
    status public.payment_status NOT NULL DEFAULT 'pending'::payment_status,
    invoice_number text NULL,
    payment_date timestamp with time zone NULL,
    appointment_id uuid NULL REFERENCES public.appointments(id) ON DELETE SET NULL,
    room_booking_id uuid NULL REFERENCES public.room_bookings(id) ON DELETE SET NULL,
    nurse_request_id uuid NULL REFERENCES public.nurse_requests(id) ON DELETE SET NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT payments_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 9. MESSAGES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.messages (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    sender_role text NOT NULL,
    recipient_role text NOT NULL,
    subject text NOT NULL,
    message text NOT NULL,
    priority text NOT NULL DEFAULT 'normal',
    status text NOT NULL DEFAULT 'sent',
    is_read boolean NULL DEFAULT false,
    read_at timestamp with time zone NULL,
    sent_at timestamp with time zone NULL DEFAULT now(),
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT messages_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 11. SHIFT REQUESTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.shift_requests (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nurse_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    shift_date date NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    shift_type text NOT NULL,
    department text NOT NULL,
    location text NOT NULL,
    max_patients integer NULL DEFAULT 6,
    special_requirements text NULL,
    priority text NULL DEFAULT 'normal',
    notes text NULL,
    status text NULL DEFAULT 'pending',
    requested_at timestamp with time zone NULL DEFAULT now(),
    approved_at timestamp with time zone NULL,
    approved_by uuid NULL REFERENCES public.profiles(id),
    rejected_at timestamp with time zone NULL,
    rejected_by uuid NULL REFERENCES public.profiles(id),
    rejection_reason text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT shift_requests_pkey PRIMARY KEY (id),
    CONSTRAINT check_future_shift CHECK (shift_date >= CURRENT_DATE),
    CONSTRAINT check_shift_times CHECK (end_time > start_time),
    CONSTRAINT shift_requests_max_patients_check CHECK (
        (max_patients > 0) AND (max_patients <= 20)
    )
);

-- =====================================================
-- 12. NURSE REPORTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.nurse_reports (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nurse_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    report_type text NOT NULL,
    title text NOT NULL,
    content text NOT NULL,
    vital_signs jsonb NULL,
    medications text[] NULL,
    recommendations text NULL,
    status text NOT NULL DEFAULT 'draft',
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT nurse_reports_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 13. MEDICAL NOTES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.medical_notes (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    doctor_id uuid NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    nurse_id uuid NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    appointment_id uuid NULL REFERENCES public.appointments(id) ON DELETE SET NULL,
    content text NOT NULL,
    is_private boolean NULL DEFAULT false,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT medical_notes_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 14. PRESCRIPTIONS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.prescriptions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    doctor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    appointment_id uuid NULL REFERENCES public.appointments(id) ON DELETE SET NULL,
    medication_name text NOT NULL,
    dosage text NOT NULL,
    frequency text NOT NULL,
    duration text NOT NULL,
    instructions text NULL,
    start_date date NOT NULL,
    end_date date NULL,
    status text NOT NULL DEFAULT 'active',
    refills_remaining integer NULL DEFAULT 0,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT prescriptions_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 15. REVIEWS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.reviews (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reviewer_role text NOT NULL,
    reviewee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reviewee_role text NOT NULL,
    rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title text NOT NULL,
    comment text NULL,
    service_type text NULL,
    related_appointment_id uuid NULL REFERENCES public.appointments(id) ON DELETE SET NULL,
    related_nurse_request_id uuid NULL REFERENCES public.nurse_requests(id) ON DELETE SET NULL,
    status text NOT NULL DEFAULT 'pending',
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT reviews_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 16. NURSE STATS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.nurse_stats (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    nurse_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    stats_month integer NOT NULL CHECK (stats_month >= 1 AND stats_month <= 12),
    stats_year integer NOT NULL CHECK (stats_year >= 2020),
    total_shifts integer NULL DEFAULT 0,
    total_hours_worked numeric(8,2) NULL DEFAULT 0,
    total_patients_cared_for integer NULL DEFAULT 0,
    total_reports_created integer NULL DEFAULT 0,
    total_messages_sent integer NULL DEFAULT 0,
    average_rating numeric(3,2) NULL DEFAULT 0.0,
    total_reviews integer NULL DEFAULT 0,
    performance_score numeric(5,2) NULL DEFAULT 0.0,
    created_at timestamp with time zone NULL DEFAULT now(),
    last_updated timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT nurse_stats_pkey PRIMARY KEY (id),
    CONSTRAINT unique_nurse_month_year UNIQUE (nurse_id, stats_month, stats_year)
);

-- =====================================================
-- 17. USER SETTINGS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.user_settings (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    profile_visibility text NULL DEFAULT 'public',
    show_contact_info boolean NULL DEFAULT true,
    show_specialization boolean NULL DEFAULT true,
    allow_direct_messages boolean NULL DEFAULT true,
    data_sharing boolean NULL DEFAULT true,
    theme_mode text NULL DEFAULT 'system',
    sound_effects boolean NULL DEFAULT true,
    sound_volume numeric(3,2) NULL DEFAULT 0.5,
    auto_save boolean NULL DEFAULT false,
    appearance_preferences jsonb NULL DEFAULT '{}',
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT user_settings_pkey PRIMARY KEY (id),
    CONSTRAINT unique_user_settings UNIQUE (user_id)
);

-- =====================================================
-- 18. PASSWORD AUDIT LOG TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.password_audit_log (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    action text NOT NULL,
    status text NOT NULL,
    ip_address inet NULL,
    user_agent text NULL,
    details jsonb NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT password_audit_log_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 19. PASSWORD SECURITY SETTINGS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.password_security_settings (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    min_password_length integer NULL DEFAULT 8,
    require_uppercase boolean NULL DEFAULT true,
    require_lowercase boolean NULL DEFAULT true,
    require_numbers boolean NULL DEFAULT true,
    require_special_chars boolean NULL DEFAULT false,
    prevent_common_passwords boolean NULL DEFAULT true,
    max_failed_attempts integer NULL DEFAULT 5,
    lockout_duration_minutes integer NULL DEFAULT 30,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT password_security_settings_pkey PRIMARY KEY (id),
    CONSTRAINT unique_user_security_settings UNIQUE (user_id)
);

-- =====================================================
-- 20. REPORTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.reports (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    report_type text NOT NULL,
    title text NOT NULL,
    content jsonb NOT NULL,
    generated_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    generated_by_role text NOT NULL,
    date_from date NULL,
    date_to date NULL,
    status text NOT NULL DEFAULT 'draft',
    file_url text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT reports_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 21. AUDIT LOGS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    action text NOT NULL,
    table_name text NOT NULL,
    record_id uuid NULL,
    old_values jsonb NULL,
    new_values jsonb NULL,
    ip_address inet NULL,
    user_agent text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT audit_logs_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 22. NOTIFICATIONS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.notifications (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title text NOT NULL,
    message text NOT NULL,
    type text NOT NULL DEFAULT 'info',
    is_read boolean NOT NULL DEFAULT false,
    read_at timestamp with time zone NULL,
    action_url text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT notifications_pkey PRIMARY KEY (id)
);

-- =====================================================
-- 23. USER SESSIONS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.user_sessions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    session_token text NOT NULL,
    ip_address inet NULL,
    user_agent text NULL,
    is_active boolean NOT NULL DEFAULT true,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    last_activity_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT user_sessions_pkey PRIMARY KEY (id),
    CONSTRAINT unique_active_session UNIQUE (user_id, session_token)
);

-- =====================================================
-- 24. INDEXES FOR PERFORMANCE
-- =====================================================

-- Profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles USING btree (role);
CREATE INDEX IF NOT EXISTS idx_profiles_role_active ON public.profiles USING btree (role, is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_updated_at ON public.profiles USING btree (updated_at);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles USING btree (email);
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON public.profiles USING btree (full_name);
CREATE INDEX IF NOT EXISTS idx_profiles_specialization ON public.profiles USING btree (specialization);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles USING btree (department);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles USING btree (status);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON public.profiles USING btree (verification_status);
CREATE INDEX IF NOT EXISTS idx_profiles_rating ON public.profiles USING btree (rating);
CREATE INDEX IF NOT EXISTS idx_profiles_experience_years ON public.profiles USING btree (experience_years);
CREATE INDEX IF NOT EXISTS idx_profiles_consultation_fee ON public.profiles USING btree (consultation_fee);

-- Appointments indexes
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date ON public.appointments USING btree (doctor_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_date ON public.appointments USING btree (patient_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments USING btree (status);

-- Medical records indexes
CREATE INDEX IF NOT EXISTS idx_medical_records_patient ON public.medical_records USING btree (patient_id, record_date);
CREATE INDEX IF NOT EXISTS idx_medical_records_doctor ON public.medical_records USING btree (doctor_id, record_date);

-- Messages indexes
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages USING btree (sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON public.messages USING btree (recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON public.messages USING btree (sent_at);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON public.messages USING btree (is_read);
CREATE INDEX IF NOT EXISTS idx_messages_priority ON public.messages USING btree (priority);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_read ON public.messages USING btree (recipient_id, is_read);

-- Nurse requests indexes
CREATE INDEX IF NOT EXISTS idx_nurse_requests_patient ON public.nurse_requests USING btree (patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_requests_nurse ON public.nurse_requests USING btree (nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_requests_status ON public.nurse_requests USING btree (status);
CREATE INDEX IF NOT EXISTS idx_nurse_requests_date ON public.nurse_requests USING btree (requested_date);

-- Shift requests indexes
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON public.shift_requests USING btree (nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_date ON public.shift_requests USING btree (shift_date);
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON public.shift_requests USING btree (status);
CREATE INDEX IF NOT EXISTS idx_shift_requests_priority ON public.shift_requests USING btree (priority);
CREATE INDEX IF NOT EXISTS idx_shift_requests_department ON public.shift_requests USING btree (department);

-- Reviews indexes
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON public.reviews USING btree (reviewee_id, reviewee_role);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON public.reviews USING btree (reviewer_id, reviewer_role);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON public.reviews USING btree (rating);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON public.reviews USING btree (created_at);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON public.reviews USING btree (status);

-- Payments indexes
CREATE INDEX IF NOT EXISTS idx_payments_patient ON public.payments USING btree (patient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments USING btree (status);
CREATE INDEX IF NOT EXISTS idx_payments_nurse_request_id ON public.payments USING btree (nurse_request_id);

-- Nurse stats indexes
CREATE INDEX IF NOT EXISTS idx_nurse_stats_nurse_id ON public.nurse_stats USING btree (nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_stats_month_year ON public.nurse_stats USING btree (stats_month, stats_year);
CREATE INDEX IF NOT EXISTS idx_nurse_stats_created_at ON public.nurse_stats USING btree (created_at);

-- Notifications indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications USING btree (is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications USING btree (created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications USING btree (user_id, is_read);

-- User sessions indexes
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON public.user_sessions USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON public.user_sessions USING btree (session_token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON public.user_sessions USING btree (expires_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_active ON public.user_sessions USING btree (is_active);

-- =====================================================
-- 25. FUNCTIONS
-- =====================================================

-- Update updated_at column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Handle new user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN NEW;
END;
$$;

-- Create user profile secure function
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

-- Update profile completion function (trigger version)
CREATE OR REPLACE FUNCTION public.calculate_profile_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    completion_score INTEGER := 0;
    total_fields INTEGER := 0;
    filled_fields INTEGER := 0;
BEGIN
    -- Count total fields and filled fields
    total_fields := 15; -- Adjust based on your profile fields
    
    IF NEW.full_name IS NOT NULL AND NEW.full_name != '' THEN filled_fields := filled_fields + 1; END IF;
    IF NEW.phone IS NOT NULL AND NEW.phone != '' THEN filled_fields := filled_fields + 1; END IF;
    IF NEW.address IS NOT NULL AND NEW.address != '' THEN filled_fields := filled_fields + 1; END IF;
    IF NEW.bio IS NOT NULL AND NEW.bio != '' THEN filled_fields := filled_fields + 1; END IF;
    IF NEW.avatar_url IS NOT NULL AND NEW.avatar_url != '' THEN filled_fields := filled_fields + 1; END IF;
    
    -- Role-specific fields
    IF NEW.role = 'doctor' THEN
        IF NEW.specialization IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        IF NEW.experience_years IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        IF NEW.consultation_fee IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        total_fields := total_fields + 3;
    ELSIF NEW.role = 'nurse' THEN
        IF NEW.department IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        IF NEW.license_number IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        total_fields := total_fields + 2;
    END IF;
    
    completion_score := (filled_fields * 100) / total_fields;
    
    -- Update the profile_completion_percentage field
    NEW.profile_completion_percentage := LEAST(completion_score, 100);
    
    RETURN NEW;
END;
$$;

-- Standalone version for manual calls
CREATE OR REPLACE FUNCTION public.calculate_profile_completion_manual(profile_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    profile_record RECORD;
    completion_score INTEGER := 0;
    total_fields INTEGER := 0;
    filled_fields INTEGER := 0;
BEGIN
    SELECT * INTO profile_record FROM profiles WHERE id = profile_id;
    
    IF profile_record IS NULL THEN
        RETURN 0;
    END IF;
    
    -- Count total fields and filled fields
    total_fields := 15; -- Adjust based on your profile fields
    
    IF profile_record.full_name IS NOT NULL AND profile_record.full_name != '' THEN filled_fields := filled_fields + 1; END IF;
    IF profile_record.phone IS NOT NULL AND profile_record.phone != '' THEN filled_fields := filled_fields + 1; END IF;
    IF profile_record.address IS NOT NULL AND profile_record.address != '' THEN filled_fields := filled_fields + 1; END IF;
    IF profile_record.bio IS NOT NULL AND profile_record.bio != '' THEN filled_fields := filled_fields + 1; END IF;
    IF profile_record.avatar_url IS NOT NULL AND profile_record.avatar_url != '' THEN filled_fields := filled_fields + 1; END IF;
    
    -- Role-specific fields
    IF profile_record.role = 'doctor' THEN
        IF profile_record.specialization IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        IF profile_record.experience_years IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        IF profile_record.consultation_fee IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        total_fields := total_fields + 3;
    ELSIF profile_record.role = 'nurse' THEN
        IF profile_record.department IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        IF profile_record.license_number IS NOT NULL THEN filled_fields := filled_fields + 1; END IF;
        total_fields := total_fields + 2;
    END IF;
    
    completion_score := (filled_fields * 100) / total_fields;
    
    RETURN LEAST(completion_score, 100);
END;
$$;

-- Function to update user profile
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
  UPDATE public.profiles
  SET 
    full_name = COALESCE(updates->>'full_name', full_name),
    phone = COALESCE(updates->>'phone', phone),
    date_of_birth = COALESCE((updates->>'date_of_birth')::date, date_of_birth),
    address = COALESCE(updates->>'address', address),
    bio = COALESCE(updates->>'bio', bio),
    avatar_url = COALESCE(updates->>'avatar_url', avatar_url),
    updated_at = now()
  WHERE id = user_id
  RETURNING * INTO updated_profile;

  IF updated_profile IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Profile not found'
    );
  END IF;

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

-- Function to get profile by email
CREATE OR REPLACE FUNCTION public.get_profile_by_email(email_address text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  profile_record public.profiles;
BEGIN
  SELECT * INTO profile_record 
  FROM public.profiles 
  WHERE email = email_address AND is_active = true;

  IF profile_record IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Profile not found'
    );
  END IF;

  RETURN json_build_object(
    'success', true,
    'profile', profile_record
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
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
    WHERE id = user_id AND role = 'admin' AND is_active = true
  );
END;
$$;

-- Function to log audit events
CREATE OR REPLACE FUNCTION public.log_audit_event(
  user_id uuid,
  action_name text,
  table_name text,
  record_id uuid,
  old_values jsonb DEFAULT NULL,
  new_values jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.audit_logs (
    user_id, action, table_name, record_id, old_values, new_values
  ) VALUES (
    user_id, action_name, table_name, record_id, old_values, new_values
  );
END;
$$;

-- =====================================================
-- 26. TRIGGERS
-- =====================================================

-- Update updated_at triggers
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_rooms_updated_at
    BEFORE UPDATE ON public.rooms
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at
    BEFORE UPDATE ON public.appointments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_medical_records_updated_at
    BEFORE UPDATE ON public.medical_records
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_room_bookings_updated_at
    BEFORE UPDATE ON public.room_bookings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payments_updated_at
    BEFORE UPDATE ON public.payments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
    BEFORE UPDATE ON public.messages
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_nurse_requests_updated_at
    BEFORE UPDATE ON public.nurse_requests
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_shift_requests_updated_at
    BEFORE UPDATE ON public.shift_requests
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_nurse_reports_updated_at
    BEFORE UPDATE ON public.nurse_reports
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_medical_notes_updated_at
    BEFORE UPDATE ON public.medical_notes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_prescriptions_updated_at
    BEFORE UPDATE ON public.prescriptions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_reviews_updated_at
    BEFORE UPDATE ON public.reviews
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_nurse_stats_last_updated
    BEFORE UPDATE ON public.nurse_stats
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON public.user_settings
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Profile completion trigger
CREATE TRIGGER trigger_update_profile_completion
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.calculate_profile_completion();

-- Auth user created trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 27. ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurse_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_security_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 28. RLS POLICIES
-- =====================================================

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Public can view active profiles" ON public.profiles
    FOR SELECT USING (is_active = true);

-- Messages policies
CREATE POLICY "Users can view own messages" ON public.messages
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can send messages" ON public.messages
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Recipients can mark messages as read" ON public.messages
    FOR UPDATE USING (auth.uid() = recipient_id);

-- Appointments policies
CREATE POLICY "Users can view own appointments" ON public.appointments
    FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = doctor_id);

CREATE POLICY "Patients can create appointments" ON public.appointments
    FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Doctors can update appointments" ON public.appointments
    FOR UPDATE USING (auth.uid() = doctor_id);

-- Nurse requests policies
CREATE POLICY "Users can view own nurse requests" ON public.nurse_requests
    FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = nurse_id);

CREATE POLICY "Patients can create nurse requests" ON public.nurse_requests
    FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Nurses can update assigned requests" ON public.nurse_requests
    FOR UPDATE USING (auth.uid() = nurse_id);

-- Additional RLS policies for all tables
-- Rooms policies
CREATE POLICY "Public can view available rooms" ON public.rooms
    FOR SELECT USING (status = 'available');

CREATE POLICY "Admins can manage rooms" ON public.rooms
    FOR ALL USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Medical records policies
CREATE POLICY "Users can view own medical records" ON public.medical_records
    FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = doctor_id);

CREATE POLICY "Doctors can create medical records" ON public.medical_records
    FOR INSERT WITH CHECK (auth.uid() = doctor_id);

CREATE POLICY "Doctors can update medical records" ON public.medical_records
    FOR UPDATE USING (auth.uid() = doctor_id);

-- Room bookings policies
CREATE POLICY "Users can view own room bookings" ON public.room_bookings
    FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Patients can create room bookings" ON public.room_bookings
    FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update own room bookings" ON public.room_bookings
    FOR UPDATE USING (auth.uid() = patient_id);

-- Payments policies
CREATE POLICY "Users can view own payments" ON public.payments
    FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Patients can create payments" ON public.payments
    FOR INSERT WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Admins can manage payments" ON public.payments
    FOR ALL USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Shift requests policies
CREATE POLICY "Nurses can view own shift requests" ON public.shift_requests
    FOR SELECT USING (auth.uid() = nurse_id);

CREATE POLICY "Nurses can create shift requests" ON public.shift_requests
    FOR INSERT WITH CHECK (auth.uid() = nurse_id);

CREATE POLICY "Admins can approve shift requests" ON public.shift_requests
    FOR UPDATE USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Nurse reports policies
CREATE POLICY "Users can view own nurse reports" ON public.nurse_reports
    FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = nurse_id);

CREATE POLICY "Nurses can create reports" ON public.nurse_reports
    FOR INSERT WITH CHECK (auth.uid() = nurse_id);

CREATE POLICY "Nurses can update own reports" ON public.nurse_reports
    FOR UPDATE USING (auth.uid() = nurse_id);

-- Medical notes policies
CREATE POLICY "Users can view own medical notes" ON public.medical_notes
    FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = doctor_id OR auth.uid() = nurse_id);

CREATE POLICY "Medical staff can create notes" ON public.medical_notes
    FOR INSERT WITH CHECK (auth.uid() IN (SELECT id FROM public.profiles WHERE role IN ('doctor', 'nurse')));

CREATE POLICY "Medical staff can update notes" ON public.medical_notes
    FOR UPDATE USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role IN ('doctor', 'nurse')));

-- Prescriptions policies
CREATE POLICY "Users can view own prescriptions" ON public.prescriptions
    FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = doctor_id);

CREATE POLICY "Doctors can create prescriptions" ON public.prescriptions
    FOR INSERT WITH CHECK (auth.uid() = doctor_id);

CREATE POLICY "Doctors can update prescriptions" ON public.prescriptions
    FOR UPDATE USING (auth.uid() = doctor_id);

-- Reviews policies
CREATE POLICY "Public can view approved reviews" ON public.reviews
    FOR SELECT USING (status = 'approved');

CREATE POLICY "Users can create reviews" ON public.reviews
    FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

CREATE POLICY "Users can update own reviews" ON public.reviews
    FOR UPDATE USING (auth.uid() = reviewer_id);

-- Nurse stats policies
CREATE POLICY "Nurses can view own stats" ON public.nurse_stats
    FOR SELECT USING (auth.uid() = nurse_id);

CREATE POLICY "Admins can view all nurse stats" ON public.nurse_stats
    FOR SELECT USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- User settings policies
CREATE POLICY "Users can manage own settings" ON public.user_settings
    FOR ALL USING (auth.uid() = user_id);

-- Password audit log policies
CREATE POLICY "Users can view own password audit" ON public.password_audit_log
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can log password events" ON public.password_audit_log
    FOR INSERT WITH CHECK (true);

-- Password security settings policies
CREATE POLICY "Users can manage own password security" ON public.password_security_settings
    FOR ALL USING (auth.uid() = user_id);

-- Reports policies
CREATE POLICY "Users can view own reports" ON public.reports
    FOR SELECT USING (auth.uid() = generated_by);

CREATE POLICY "Users can create reports" ON public.reports
    FOR INSERT WITH CHECK (auth.uid() = generated_by);

CREATE POLICY "Admins can view all reports" ON public.reports
    FOR SELECT USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Audit logs policies
CREATE POLICY "Users can view own audit logs" ON public.audit_logs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can log audit events" ON public.audit_logs
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can view all audit logs" ON public.audit_logs
    FOR SELECT USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);

-- User sessions policies
CREATE POLICY "Users can view own sessions" ON public.user_sessions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own sessions" ON public.user_sessions
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "System can create sessions" ON public.user_sessions
    FOR INSERT WITH CHECK (true);

-- =====================================================
-- 29. GRANT PERMISSIONS
-- =====================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant permissions on all tables
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.create_user_profile_secure(uuid, text, text, public.user_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_profile_secure(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_profile_by_email(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_audit_event(uuid, text, text, uuid, jsonb, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_updated_at_column() TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;
GRANT EXECUTE ON FUNCTION public.calculate_profile_completion() TO authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_profile_completion_manual(UUID) TO authenticated;

-- Grant usage on user_role enum
GRANT USAGE ON TYPE public.user_role TO anon, authenticated;

-- =====================================================
-- 30. SUCCESS MESSAGE
-- =====================================================

DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'COMPLETE DATABASE SCHEMA CREATED!';
    RAISE NOTICE '========================================';
    RAISE NOTICE '✅ All tables created successfully';
    RAISE NOTICE '✅ All indexes created for performance';
    RAISE NOTICE '✅ All functions and triggers created';
    RAISE NOTICE '✅ RLS enabled on all tables';
    RAISE NOTICE '✅ Basic policies configured';
    RAISE NOTICE '✅ Permissions granted';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Your healthcare portal database is ready!';
    RAISE NOTICE '========================================';
END $$;
