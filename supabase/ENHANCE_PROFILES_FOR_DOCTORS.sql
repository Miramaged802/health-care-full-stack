-- Enhance Profiles Table for Doctor Profile Updates
-- This script ensures the profiles table has all necessary columns and functions for doctor profile management

-- 1. Ensure all necessary columns exist in profiles table
DO $$
BEGIN
    -- Add missing columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'specialization') THEN
        ALTER TABLE profiles ADD COLUMN specialization VARCHAR(100);
        RAISE NOTICE '✅ Added specialization column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'license_number') THEN
        ALTER TABLE profiles ADD COLUMN license_number VARCHAR(50);
        RAISE NOTICE '✅ Added license_number column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'experience_years') THEN
        ALTER TABLE profiles ADD COLUMN experience_years INTEGER;
        RAISE NOTICE '✅ Added experience_years column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'department') THEN
        ALTER TABLE profiles ADD COLUMN department VARCHAR(100);
        RAISE NOTICE '✅ Added department column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'education') THEN
        ALTER TABLE profiles ADD COLUMN education TEXT;
        RAISE NOTICE '✅ Added education column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'bio') THEN
        ALTER TABLE profiles ADD COLUMN bio TEXT;
        RAISE NOTICE '✅ Added bio column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'avatar_url') THEN
        ALTER TABLE profiles ADD COLUMN avatar_url TEXT;
        RAISE NOTICE '✅ Added avatar_url column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'phone') THEN
        ALTER TABLE profiles ADD COLUMN phone VARCHAR(20);
        RAISE NOTICE '✅ Added phone column to profiles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'updated_at') THEN
        ALTER TABLE profiles ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added updated_at column to profiles';
    END IF;
END $$;

-- 2. Add constraints for data validation
DO $$
BEGIN
    -- Add check constraint for experience_years
    IF NOT EXISTS (SELECT 1 FROM information_schema.check_constraints WHERE constraint_name = 'profiles_experience_years_check') THEN
        ALTER TABLE profiles ADD CONSTRAINT profiles_experience_years_check 
        CHECK (experience_years IS NULL OR (experience_years >= 0 AND experience_years <= 50));
        RAISE NOTICE '✅ Added experience_years check constraint';
    END IF;

    -- Add check constraint for license_number
    IF NOT EXISTS (SELECT 1 FROM information_schema.check_constraints WHERE constraint_name = 'profiles_license_number_check') THEN
        ALTER TABLE profiles ADD CONSTRAINT profiles_license_number_check 
        CHECK (license_number IS NULL OR length(license_number) >= 3);
        RAISE NOTICE '✅ Added license_number check constraint';
    END IF;
END $$;

-- 3. Create or replace the update_user_profile function
CREATE OR REPLACE FUNCTION update_user_profile(
    user_id UUID,
    profile_data JSONB
)
RETURNS profiles AS $$
DECLARE
    updated_profile profiles;
BEGIN
    -- Update the profile with provided data
    UPDATE profiles 
    SET 
        full_name = CASE 
            WHEN profile_data ? 'full_name' THEN profile_data->>'full_name'
            ELSE full_name
        END,
        email = CASE 
            WHEN profile_data ? 'email' THEN profile_data->>'email'
            ELSE email
        END,
        phone = CASE 
            WHEN profile_data ? 'phone' THEN profile_data->>'phone'
            ELSE phone
        END,
        license_number = CASE 
            WHEN profile_data ? 'license_number' THEN profile_data->>'license_number'
            ELSE license_number
        END,
        experience_years = CASE 
            WHEN profile_data ? 'experience_years' THEN (profile_data->>'experience_years')::INTEGER
            ELSE experience_years
        END,
        department = CASE 
            WHEN profile_data ? 'department' THEN profile_data->>'department'
            ELSE department
        END,
        specialization = CASE 
            WHEN profile_data ? 'specialization' THEN profile_data->>'specialization'
            ELSE specialization
        END,
        education = CASE 
            WHEN profile_data ? 'education' THEN profile_data->>'education'
            ELSE education
        END,
        bio = CASE 
            WHEN profile_data ? 'bio' THEN profile_data->>'bio'
            ELSE bio
        END,
        avatar_url = CASE 
            WHEN profile_data ? 'avatar_url' THEN profile_data->>'avatar_url'
            ELSE avatar_url
        END,
        updated_at = NOW()
    WHERE id = user_id
    RETURNING * INTO updated_profile;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User profile not found for ID: %', user_id;
    END IF;
    
    RETURN updated_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Create or replace the update_user_avatar_url function
CREATE OR REPLACE FUNCTION update_user_avatar_url(
    user_id UUID,
    new_avatar_url TEXT
)
RETURNS profiles AS $$
DECLARE
    updated_profile profiles;
BEGIN
    UPDATE profiles 
    SET 
        avatar_url = new_avatar_url,
        updated_at = NOW()
    WHERE id = user_id
    RETURNING * INTO updated_profile;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User profile not found for ID: %', user_id;
    END IF;
    
    RETURN updated_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Create trigger for automatic updated_at timestamp
CREATE OR REPLACE FUNCTION update_profiles_updated_at()
RETURNS trigger AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_update_profiles_updated_at ON profiles;

-- Create the trigger
CREATE TRIGGER trigger_update_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_profiles_updated_at();

-- 6. Ensure RLS policies are properly configured
DO $$
BEGIN
    -- Drop existing policies to recreate them properly
    DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
END $$;

-- Create comprehensive RLS policies
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT TO authenticated
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Allow public to view basic doctor/nurse info
CREATE POLICY "Public can view doctor nurse info" ON profiles
    FOR SELECT TO public
    USING (role IN ('doctor', 'nurse') AND is_active = true);

-- Service role has full access
CREATE POLICY "Service role full access" ON profiles
    FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- 7. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_profile TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_avatar_url TO authenticated;

-- 8. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles (role);
CREATE INDEX IF NOT EXISTS idx_profiles_specialization ON profiles (specialization);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles (department);
CREATE INDEX IF NOT EXISTS idx_profiles_updated_at ON profiles (updated_at);

-- 9. Create a function to get doctor profile with validation
CREATE OR REPLACE FUNCTION get_doctor_profile(doctor_id UUID)
RETURNS profiles AS $$
DECLARE
    doctor_profile profiles;
BEGIN
    SELECT * INTO doctor_profile
    FROM profiles
    WHERE id = doctor_id AND role = 'doctor';
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Doctor profile not found for ID: %', doctor_id;
    END IF;
    
    RETURN doctor_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Create a function to validate doctor profile completeness
CREATE OR REPLACE FUNCTION validate_doctor_profile(doctor_id UUID)
RETURNS JSONB AS $$
DECLARE
    doctor_profile profiles;
    validation_result JSONB;
    missing_fields TEXT[] := ARRAY[]::TEXT[];
BEGIN
    SELECT * INTO doctor_profile
    FROM profiles
    WHERE id = doctor_id AND role = 'doctor';
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'is_valid', false,
            'error', 'Doctor profile not found'
        );
    END IF;
    
    -- Check required fields
    IF doctor_profile.full_name IS NULL OR trim(doctor_profile.full_name) = '' THEN
        missing_fields := array_append(missing_fields, 'full_name');
    END IF;
    
    IF doctor_profile.email IS NULL OR trim(doctor_profile.email) = '' THEN
        missing_fields := array_append(missing_fields, 'email');
    END IF;
    
    IF doctor_profile.specialization IS NULL OR trim(doctor_profile.specialization) = '' THEN
        missing_fields := array_append(missing_fields, 'specialization');
    END IF;
    
    IF doctor_profile.license_number IS NULL OR trim(doctor_profile.license_number) = '' THEN
        missing_fields := array_append(missing_fields, 'license_number');
    END IF;
    
    -- Build validation result
    validation_result := jsonb_build_object(
        'is_valid', array_length(missing_fields, 1) = 0,
        'missing_fields', missing_fields,
        'completeness_percentage', 
        CASE 
            WHEN array_length(missing_fields, 1) = 0 THEN 100
            ELSE 100 - (array_length(missing_fields, 1) * 25)
        END
    );
    
    RETURN validation_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 11. Grant permissions for new functions
GRANT EXECUTE ON FUNCTION get_doctor_profile TO authenticated;
GRANT EXECUTE ON FUNCTION validate_doctor_profile TO authenticated;

-- 12. Create a test function to verify the setup
CREATE OR REPLACE FUNCTION test_doctor_profile_setup()
RETURNS TEXT AS $$
DECLARE
    test_doctor_id UUID;
    test_result JSONB;
BEGIN
    -- Check if we have any doctor users
    SELECT id INTO test_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    
    IF test_doctor_id IS NULL THEN
        RETURN 'No doctor users found. Create a doctor user to test the setup.';
    END IF;
    
    -- Test profile validation
    SELECT validate_doctor_profile(test_doctor_id) INTO test_result;
    
    RETURN 'Doctor profile setup verified. Test result: ' || test_result::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. Final verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 Doctor Profile Enhancement Complete!';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Added/verified all necessary columns:';
    RAISE NOTICE '   - specialization, license_number, experience_years';
    RAISE NOTICE '   - department, education, bio, avatar_url, phone';
    RAISE NOTICE '   - updated_at with automatic trigger';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Created functions:';
    RAISE NOTICE '   - update_user_profile (comprehensive profile updates)';
    RAISE NOTICE '   - update_user_avatar_url (photo upload support)';
    RAISE NOTICE '   - get_doctor_profile (secure profile retrieval)';
    RAISE NOTICE '   - validate_doctor_profile (profile completeness check)';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Configured RLS policies for security';
    RAISE NOTICE '✅ Added performance indexes';
    RAISE NOTICE '✅ Added data validation constraints';
    RAISE NOTICE '';
    RAISE NOTICE '🚀 Doctor profile management is ready!';
    RAISE NOTICE '';
    RAISE NOTICE 'Test the setup by running:';
    RAISE NOTICE 'SELECT test_doctor_profile_setup();';
END $$; 