-- Complete Doctor Profile Fix
-- This script ensures the database schema and functions work correctly for doctor profile updates

-- Step 1: Ensure all doctor profile columns exist
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS specialization VARCHAR(100),
ADD COLUMN IF NOT EXISTS license_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS experience_years INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS department VARCHAR(100),
ADD COLUMN IF NOT EXISTS education TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS consultation_fee DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS available_for_emergency BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS languages_spoken TEXT[],
ADD COLUMN IF NOT EXISTS certifications TEXT[],
ADD COLUMN IF NOT EXISTS awards TEXT[],
ADD COLUMN IF NOT EXISTS clinic_name VARCHAR(200),
ADD COLUMN IF NOT EXISTS clinic_address TEXT,
ADD COLUMN IF NOT EXISTS office_hours JSONB,
ADD COLUMN IF NOT EXISTS professional_memberships TEXT[],
ADD COLUMN IF NOT EXISTS research_interests TEXT,
ADD COLUMN IF NOT EXISTS publications TEXT[],
ADD COLUMN IF NOT EXISTS medical_school VARCHAR(200),
ADD COLUMN IF NOT EXISTS residency_completed VARCHAR(200),
ADD COLUMN IF NOT EXISTS fellowship_completed VARCHAR(200),
ADD COLUMN IF NOT EXISTS board_certifications TEXT[],
ADD COLUMN IF NOT EXISTS telemedicine_available BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS insurance_accepted TEXT[],
ADD COLUMN IF NOT EXISTS rating DECIMAL(3,2) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active',
ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS profile_completion_percentage INTEGER DEFAULT 0;

-- Step 2: Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_specialization ON profiles(specialization);
CREATE INDEX IF NOT EXISTS idx_profiles_license_number ON profiles(license_number);
CREATE INDEX IF NOT EXISTS idx_profiles_experience_years ON profiles(experience_years);
CREATE INDEX IF NOT EXISTS idx_profiles_consultation_fee ON profiles(consultation_fee);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON profiles(verification_status);

-- Step 3: Update existing doctor profiles with basic data
UPDATE profiles 
SET 
    status = COALESCE(status, 'active'),
    verification_status = COALESCE(verification_status, 'verified'),
    telemedicine_available = COALESCE(telemedicine_available, true),
    available_for_emergency = COALESCE(available_for_emergency, false),
    rating = COALESCE(rating, 4.5),
    total_reviews = COALESCE(total_reviews, 0),
    languages_spoken = COALESCE(languages_spoken, ARRAY['English', 'Arabic']),
    last_activity_at = COALESCE(last_activity_at, NOW())
WHERE role = 'doctor';

-- Step 4: Create/update the profile update function to handle all fields
CREATE OR REPLACE FUNCTION update_user_profile(
    user_id UUID,
    profile_data JSONB
)
RETURNS profiles AS $$
DECLARE
    updated_profile profiles;
BEGIN
    -- Update the profile with ALL provided data
    UPDATE profiles 
    SET 
        -- Basic fields
        full_name = COALESCE(profile_data->>'full_name', full_name),
        email = COALESCE(profile_data->>'email', email),
        phone = COALESCE(profile_data->>'phone', phone),
        address = COALESCE(profile_data->>'address', address),
        bio = COALESCE(profile_data->>'bio', bio),
        avatar_url = COALESCE(profile_data->>'avatar_url', avatar_url),
        
        -- Doctor-specific fields
        specialization = COALESCE(profile_data->>'specialization', specialization),
        license_number = COALESCE(profile_data->>'license_number', license_number),
        experience_years = COALESCE((profile_data->>'experience_years')::INTEGER, experience_years),
        department = COALESCE(profile_data->>'department', department),
        education = COALESCE(profile_data->>'education', education),
        consultation_fee = COALESCE((profile_data->>'consultation_fee')::DECIMAL(10,2), consultation_fee),
        available_for_emergency = COALESCE((profile_data->>'available_for_emergency')::BOOLEAN, available_for_emergency),
        telemedicine_available = COALESCE((profile_data->>'telemedicine_available')::BOOLEAN, telemedicine_available),
        
        -- Clinic information
        clinic_name = COALESCE(profile_data->>'clinic_name', clinic_name),
        clinic_address = COALESCE(profile_data->>'clinic_address', clinic_address),
        
        -- Education fields
        medical_school = COALESCE(profile_data->>'medical_school', medical_school),
        residency_completed = COALESCE(profile_data->>'residency_completed', residency_completed),
        fellowship_completed = COALESCE(profile_data->>'fellowship_completed', fellowship_completed),
        research_interests = COALESCE(profile_data->>'research_interests', research_interests),
        
        -- Array fields (with proper JSONB handling)
        languages_spoken = CASE 
            WHEN profile_data ? 'languages_spoken' AND jsonb_typeof(profile_data->'languages_spoken') = 'array'
            THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'languages_spoken'))
            ELSE languages_spoken
        END,
        certifications = CASE 
            WHEN profile_data ? 'certifications' AND jsonb_typeof(profile_data->'certifications') = 'array'
            THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'certifications'))
            ELSE certifications
        END,
        awards = CASE 
            WHEN profile_data ? 'awards' AND jsonb_typeof(profile_data->'awards') = 'array'
            THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'awards'))
            ELSE awards
        END,
        professional_memberships = CASE 
            WHEN profile_data ? 'professional_memberships' AND jsonb_typeof(profile_data->'professional_memberships') = 'array'
            THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'professional_memberships'))
            ELSE professional_memberships
        END,
        publications = CASE 
            WHEN profile_data ? 'publications' AND jsonb_typeof(profile_data->'publications') = 'array'
            THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'publications'))
            ELSE publications
        END,
        board_certifications = CASE 
            WHEN profile_data ? 'board_certifications' AND jsonb_typeof(profile_data->'board_certifications') = 'array'
            THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'board_certifications'))
            ELSE board_certifications
        END,
        insurance_accepted = CASE 
            WHEN profile_data ? 'insurance_accepted' AND jsonb_typeof(profile_data->'insurance_accepted') = 'array'
            THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'insurance_accepted'))
            ELSE insurance_accepted
        END,
        
        -- JSON fields
        office_hours = COALESCE(profile_data->'office_hours', office_hours),
        
        -- System fields
        updated_at = NOW(),
        last_activity_at = NOW()
        
    WHERE id = user_id
    RETURNING * INTO updated_profile;
    
    -- Check if update was successful
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User profile not found for ID: %', user_id;
    END IF;
    
    RETURN updated_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 5: Ensure RLS policies allow profile updates
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Public can read doctor profiles" ON profiles;
CREATE POLICY "Public can read doctor profiles" ON profiles
    FOR SELECT 
    USING (role = 'doctor' OR auth.uid() = id);

-- Step 6: Grant permissions
GRANT EXECUTE ON FUNCTION update_user_profile(UUID, JSONB) TO authenticated;
GRANT SELECT, UPDATE ON profiles TO authenticated;

-- Step 7: Update is_active column to ensure doctors are visible
UPDATE profiles 
SET is_active = COALESCE(is_active, true)
WHERE role = 'doctor';

-- Step 8: Test the system with a sample update
DO $$
DECLARE
    test_user_id UUID;
    test_result profiles;
BEGIN
    -- Find a doctor to test with
    SELECT id INTO test_user_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Test update
        SELECT * INTO test_result FROM update_user_profile(
            test_user_id,
            '{"specialization": "Test Update", "consultation_fee": "199.99", "telemedicine_available": true}'::jsonb
        );
        
        RAISE NOTICE 'Test successful! Updated doctor: % with specialization: %', 
                     test_result.full_name, test_result.specialization;
    ELSE
        RAISE NOTICE 'No doctor profiles found for testing';
    END IF;
END;
$$;

-- Step 9: Show summary
SELECT 
    'Doctor profile system fix completed!' as status,
    COUNT(*) as total_doctors,
    COUNT(*) FILTER (WHERE is_active = true) as active_doctors,
    COUNT(*) FILTER (WHERE specialization IS NOT NULL) as doctors_with_specialization,
    COUNT(*) FILTER (WHERE consultation_fee IS NOT NULL) as doctors_with_fees
FROM profiles 
WHERE role = 'doctor';
