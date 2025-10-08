-- =====================================================
-- COMPLETE PROFILES TABLE SCHEMA
-- =====================================================
-- This script creates the complete profiles table from scratch
-- إنشاء جدول الملفات الشخصية من الصفر
-- Run this in Supabase SQL Editor after deleting the existing profiles table

-- Step 1: Create the profiles table with all necessary columns
CREATE TABLE public.profiles (
    -- Primary identification
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Basic information
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    name TEXT, -- For backward compatibility
    
    -- User role and status
    role TEXT NOT NULL DEFAULT 'patient' CHECK (role IN ('patient', 'doctor', 'nurse', 'admin')),
    is_active BOOLEAN DEFAULT true,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended', 'deleted')),
    verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    
    -- Contact information
    phone TEXT,
    address TEXT,
    emergency_contact TEXT,
    emergency_phone TEXT,
    
    -- Professional information (for doctors and nurses)
    department TEXT,
    license_number TEXT,
    specialization TEXT,
    experience_years INTEGER CHECK (experience_years >= 0),
    bio TEXT,
    education TEXT,
    
    -- Medical practice details (for doctors)
    consultation_fee NUMERIC(10, 2) CHECK (consultation_fee >= 0),
    available_for_emergency BOOLEAN DEFAULT false,
    telemedicine_available BOOLEAN DEFAULT true,
    
    -- Arrays for multiple values
    languages_spoken TEXT[] DEFAULT '{}',
    certifications TEXT[] DEFAULT '{}',
    awards TEXT[] DEFAULT '{}',
    medical_conditions TEXT[] DEFAULT '{}',
    
    -- Clinic information (for doctors)
    clinic_name VARCHAR(200),
    clinic_address TEXT,
    office_hours JSONB DEFAULT '{}',
    
    -- Professional details
    professional_memberships TEXT[] DEFAULT '{}',
    research_interests TEXT,
    publications TEXT[] DEFAULT '{}',
    
    -- Medical education
    medical_school VARCHAR(200),
    residency_completed VARCHAR(200),
    fellowship_completed VARCHAR(200),
    board_certifications TEXT[] DEFAULT '{}',
    
    -- Insurance and ratings
    insurance_accepted TEXT[] DEFAULT '{}',
    rating NUMERIC(3, 2) DEFAULT 0.0 CHECK (rating >= 0 AND rating <= 5),
    total_reviews INTEGER DEFAULT 0 CHECK (total_reviews >= 0),
    
    -- User preferences and settings
    email_notifications BOOLEAN DEFAULT true,
    sms_notifications BOOLEAN DEFAULT false,
    appointment_reminders BOOLEAN DEFAULT true,
    medical_updates BOOLEAN DEFAULT true,
    marketing_emails BOOLEAN DEFAULT false,
    data_sharing BOOLEAN DEFAULT true,
    
    -- Account management
    account_status TEXT DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'deleted')),
    profile_completion_percentage INTEGER DEFAULT 0 CHECK (profile_completion_percentage >= 0 AND profile_completion_percentage <= 100),
    
    -- Security and authentication
    password_changed_at TIMESTAMP WITH TIME ZONE,
    failed_password_attempts INTEGER DEFAULT 0 CHECK (failed_password_attempts >= 0),
    last_failed_password_attempt TIMESTAMP WITH TIME ZONE,
    password_reset_token TEXT,
    password_reset_expires_at TIMESTAMP WITH TIME ZONE,
    password_history JSONB DEFAULT '[]',
    
    -- Activity tracking
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE,
    
    -- Media and files
    avatar_url TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- Step 2: Create foreign key constraint to auth.users
ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_id_fkey 
FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 3: Create comprehensive indexes for performance
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_full_name ON profiles(full_name);
CREATE INDEX idx_profiles_name ON profiles(name);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_is_active ON profiles(is_active);
CREATE INDEX idx_profiles_status ON profiles(status);
CREATE INDEX idx_profiles_verification_status ON profiles(verification_status);
CREATE INDEX idx_profiles_department ON profiles(department);
CREATE INDEX idx_profiles_specialization ON profiles(specialization);
CREATE INDEX idx_profiles_license_number ON profiles(license_number);
CREATE INDEX idx_profiles_experience_years ON profiles(experience_years);
CREATE INDEX idx_profiles_consultation_fee ON profiles(consultation_fee);
CREATE INDEX idx_profiles_rating ON profiles(rating);
CREATE INDEX idx_profiles_created_at ON profiles(created_at);
CREATE INDEX idx_profiles_updated_at ON profiles(updated_at);
CREATE INDEX idx_profiles_last_activity_at ON profiles(last_activity_at);
CREATE INDEX idx_profiles_role_active ON profiles(role, is_active) WHERE is_active = true;

-- Step 4: Create full-text search indexes
CREATE INDEX idx_profiles_full_name_fts ON profiles USING gin(to_tsvector('english', full_name));
CREATE INDEX idx_profiles_bio_fts ON profiles USING gin(to_tsvector('english', COALESCE(bio, '')));
CREATE INDEX idx_profiles_specialization_fts ON profiles USING gin(to_tsvector('english', COALESCE(specialization, '')));

-- Step 5: Create array indexes for better performance
CREATE INDEX idx_profiles_languages_spoken ON profiles USING gin(languages_spoken);
CREATE INDEX idx_profiles_certifications ON profiles USING gin(certifications);
CREATE INDEX idx_profiles_medical_conditions ON profiles USING gin(medical_conditions);

-- Step 6: Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Step 7: Create comprehensive RLS policies
-- Policy for users to view profiles (with restrictions)
CREATE POLICY "profiles_select_policy" ON profiles
    FOR SELECT USING (
        -- Users can view their own profile
        auth.uid() = id
        OR
        -- Users can view public profiles of active users
        (is_active = true AND status = 'active')
        OR
        -- Doctors can view patient profiles they're treating
        (auth.uid() IN (
            SELECT doctor_id FROM appointments WHERE patient_id = profiles.id
        ))
        OR
        -- Nurses can view patient profiles they're assigned to
        (auth.uid() IN (
            SELECT nurse_id FROM nurse_patient_assignments WHERE patient_id = profiles.id
        ))
    );

-- Policy for users to insert their own profile
CREATE POLICY "profiles_insert_policy" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Policy for users to update their own profile
CREATE POLICY "profiles_update_policy" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Policy for users to delete their own profile
CREATE POLICY "profiles_delete_policy" ON profiles
    FOR DELETE USING (auth.uid() = id);

-- Policy for admins to manage all profiles
CREATE POLICY "profiles_admin_policy" ON profiles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin' 
            AND is_active = true
        )
    );

-- Step 8: Create trigger function for updated_at
CREATE OR REPLACE FUNCTION update_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 9: Create trigger for updated_at
CREATE TRIGGER trigger_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_profiles_updated_at();

-- Step 10: Create function to calculate profile completion percentage
CREATE OR REPLACE FUNCTION calculate_profile_completion(profile_id UUID)
RETURNS INTEGER AS $$
DECLARE
    completion_score INTEGER := 0;
    profile_record RECORD;
BEGIN
    -- Get profile data
    SELECT * INTO profile_record FROM profiles WHERE id = profile_id;
    
    -- Basic information (30 points)
    IF profile_record.full_name IS NOT NULL AND profile_record.full_name != '' THEN completion_score := completion_score + 10; END IF;
    IF profile_record.email IS NOT NULL AND profile_record.email != '' THEN completion_score := completion_score + 10; END IF;
    IF profile_record.phone IS NOT NULL AND profile_record.phone != '' THEN completion_score := completion_score + 5; END IF;
    IF profile_record.address IS NOT NULL AND profile_record.address != '' THEN completion_score := completion_score + 5; END IF;
    
    -- Professional information (40 points for doctors/nurses, 20 for patients)
    IF profile_record.role IN ('doctor', 'nurse') THEN
        IF profile_record.specialization IS NOT NULL THEN completion_score := completion_score + 10; END IF;
        IF profile_record.experience_years IS NOT NULL THEN completion_score := completion_score + 10; END IF;
        IF profile_record.bio IS NOT NULL THEN completion_score := completion_score + 10; END IF;
        IF profile_record.license_number IS NOT NULL THEN completion_score := completion_score + 10; END IF;
    ELSE
        IF profile_record.bio IS NOT NULL THEN completion_score := completion_score + 10; END IF;
        IF profile_record.emergency_contact IS NOT NULL THEN completion_score := completion_score + 10; END IF;
    END IF;
    
    -- Additional details (30 points)
    IF profile_record.avatar_url IS NOT NULL THEN completion_score := completion_score + 10; END IF;
    IF profile_record.date_of_birth IS NOT NULL THEN completion_score := completion_score + 5; END IF;
    IF profile_record.languages_spoken IS NOT NULL AND array_length(profile_record.languages_spoken, 1) > 0 THEN completion_score := completion_score + 5; END IF;
    IF profile_record.certifications IS NOT NULL AND array_length(profile_record.certifications, 1) > 0 THEN completion_score := completion_score + 5; END IF;
    IF profile_record.education IS NOT NULL THEN completion_score := completion_score + 5; END IF;
    
    RETURN LEAST(completion_score, 100);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 11: Create trigger to update profile completion percentage
CREATE OR REPLACE FUNCTION update_profile_completion_trigger()
RETURNS TRIGGER AS $$
BEGIN
    NEW.profile_completion_percentage = calculate_profile_completion(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_profile_completion
    BEFORE INSERT OR UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_profile_completion_trigger();

-- Step 12: Create function to handle new user creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        COALESCE(NEW.raw_user_meta_data->>'role', 'patient')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 13: Create trigger for new user creation
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user();

-- Step 14: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON public.profiles TO anon;

-- Step 15: Create a view for public profile information
CREATE OR REPLACE VIEW profiles_public AS
SELECT 
    id,
    full_name,
    role,
    specialization,
    department,
    experience_years,
    bio,
    avatar_url,
    rating,
    total_reviews,
    consultation_fee,
    available_for_emergency,
    telemedicine_available,
    languages_spoken,
    certifications,
    clinic_name,
    clinic_address,
    office_hours,
    insurance_accepted,
    is_active,
    verification_status,
    profile_completion_percentage,
    created_at
FROM profiles
WHERE is_active = true AND status = 'active';

-- Step 16: Grant permissions on the view
GRANT SELECT ON profiles_public TO authenticated;
GRANT SELECT ON profiles_public TO anon;

-- Step 17: Insert sample data for testing (optional)
DO $$
BEGIN
    -- Only insert if no profiles exist
    IF (SELECT COUNT(*) FROM profiles) = 0 THEN
        -- Insert sample admin user
        INSERT INTO profiles (
            id, 
            email, 
            full_name, 
            role, 
            is_active, 
            status, 
            verification_status,
            profile_completion_percentage
        ) VALUES (
            gen_random_uuid(),
            'admin@healthcare.com',
            'System Administrator',
            'admin',
            true,
            'active',
            'verified',
            100
        );
        
        RAISE NOTICE 'Created sample admin profile';
    END IF;
END $$;

-- Step 18: Final verification
DO $$
DECLARE
    table_exists BOOLEAN;
    column_count INTEGER;
BEGIN
    -- Check if table was created successfully
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) INTO table_exists;
    
    IF table_exists THEN
        -- Count columns
        SELECT COUNT(*) INTO column_count
        FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public';
        
        RAISE NOTICE '✅ Profiles table created successfully!';
        RAISE NOTICE '📊 Table has % columns', column_count;
        RAISE NOTICE '🔒 RLS enabled with comprehensive policies';
        RAISE NOTICE '📝 Triggers and functions created';
        RAISE NOTICE '🚀 Ready for use!';
    ELSE
        RAISE EXCEPTION '❌ Failed to create profiles table';
    END IF;
END $$;

-- Step 19: Show table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND table_schema = 'public'
ORDER BY ordinal_position;
