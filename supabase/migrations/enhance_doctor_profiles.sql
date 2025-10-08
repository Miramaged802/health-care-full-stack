-- Enhanced Doctor Profile Schema
-- This migration adds comprehensive doctor-specific fields to the profiles table

-- Add doctor-specific columns to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS specialization VARCHAR(100),
ADD COLUMN IF NOT EXISTS license_number VARCHAR(50) UNIQUE,
ADD COLUMN IF NOT EXISTS experience_years INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS department VARCHAR(100),
ADD COLUMN IF NOT EXISTS education TEXT,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS consultation_fee DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS available_for_emergency BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS languages_spoken TEXT[], -- Array of languages
ADD COLUMN IF NOT EXISTS certifications TEXT[], -- Array of certifications
ADD COLUMN IF NOT EXISTS awards TEXT[], -- Array of awards/recognitions
ADD COLUMN IF NOT EXISTS clinic_name VARCHAR(200),
ADD COLUMN IF NOT EXISTS clinic_address TEXT,
ADD COLUMN IF NOT EXISTS office_hours JSONB, -- Store working hours as JSON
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
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'on_leave', 'retired')),
ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS profile_completion_percentage INTEGER DEFAULT 0;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_specialization ON profiles(specialization);
CREATE INDEX IF NOT EXISTS idx_profiles_license_number ON profiles(license_number);
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_profiles_rating ON profiles(rating);
CREATE INDEX IF NOT EXISTS idx_profiles_experience_years ON profiles(experience_years);
CREATE INDEX IF NOT EXISTS idx_profiles_role_specialization ON profiles(role, specialization);

-- Create a function to calculate profile completion percentage
CREATE OR REPLACE FUNCTION calculate_doctor_profile_completion(profile_id UUID)
RETURNS INTEGER AS $$
DECLARE
    completion_score INTEGER := 0;
    total_fields INTEGER := 20; -- Total number of important fields
BEGIN
    SELECT 
        CASE WHEN full_name IS NOT NULL AND full_name != '' THEN 1 ELSE 0 END +
        CASE WHEN email IS NOT NULL AND email != '' THEN 1 ELSE 0 END +
        CASE WHEN phone IS NOT NULL AND phone != '' THEN 1 ELSE 0 END +
        CASE WHEN specialization IS NOT NULL AND specialization != '' THEN 1 ELSE 0 END +
        CASE WHEN license_number IS NOT NULL AND license_number != '' THEN 1 ELSE 0 END +
        CASE WHEN experience_years IS NOT NULL AND experience_years > 0 THEN 1 ELSE 0 END +
        CASE WHEN department IS NOT NULL AND department != '' THEN 1 ELSE 0 END +
        CASE WHEN education IS NOT NULL AND education != '' THEN 1 ELSE 0 END +
        CASE WHEN bio IS NOT NULL AND bio != '' THEN 1 ELSE 0 END +
        CASE WHEN address IS NOT NULL AND address != '' THEN 1 ELSE 0 END +
        CASE WHEN consultation_fee IS NOT NULL AND consultation_fee > 0 THEN 1 ELSE 0 END +
        CASE WHEN languages_spoken IS NOT NULL AND array_length(languages_spoken, 1) > 0 THEN 1 ELSE 0 END +
        CASE WHEN certifications IS NOT NULL AND array_length(certifications, 1) > 0 THEN 1 ELSE 0 END +
        CASE WHEN clinic_name IS NOT NULL AND clinic_name != '' THEN 1 ELSE 0 END +
        CASE WHEN clinic_address IS NOT NULL AND clinic_address != '' THEN 1 ELSE 0 END +
        CASE WHEN office_hours IS NOT NULL THEN 1 ELSE 0 END +
        CASE WHEN medical_school IS NOT NULL AND medical_school != '' THEN 1 ELSE 0 END +
        CASE WHEN residency_completed IS NOT NULL AND residency_completed != '' THEN 1 ELSE 0 END +
        CASE WHEN board_certifications IS NOT NULL AND array_length(board_certifications, 1) > 0 THEN 1 ELSE 0 END +
        CASE WHEN avatar_url IS NOT NULL AND avatar_url != '' THEN 1 ELSE 0 END
    INTO completion_score
    FROM profiles 
    WHERE id = profile_id;
    
    RETURN ROUND((completion_score::DECIMAL / total_fields) * 100);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update profile completion percentage
CREATE OR REPLACE FUNCTION update_profile_completion()
RETURNS TRIGGER AS $$
BEGIN
    NEW.profile_completion_percentage := calculate_doctor_profile_completion(NEW.id);
    NEW.last_activity_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_profile_completion ON profiles;
CREATE TRIGGER trigger_update_profile_completion
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_profile_completion();

-- Create a view for doctor profiles with computed fields
CREATE OR REPLACE VIEW doctor_profiles AS
SELECT 
    p.*,
    CASE 
        WHEN p.experience_years >= 20 THEN 'Senior'
        WHEN p.experience_years >= 10 THEN 'Experienced'
        WHEN p.experience_years >= 5 THEN 'Mid-Level'
        ELSE 'Junior'
    END as experience_level,
    CASE 
        WHEN p.rating >= 4.5 THEN 'Excellent'
        WHEN p.rating >= 4.0 THEN 'Very Good'
        WHEN p.rating >= 3.5 THEN 'Good'
        WHEN p.rating >= 3.0 THEN 'Average'
        ELSE 'Below Average'
    END as rating_category
FROM profiles p
WHERE p.role = 'doctor';

-- Update RLS policies for the new fields
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policy for doctors to update their own profiles
DROP POLICY IF EXISTS "doctors_can_update_own_profile" ON profiles;
CREATE POLICY "doctors_can_update_own_profile" ON profiles
    FOR UPDATE 
    USING (auth.uid() = id AND role = 'doctor')
    WITH CHECK (auth.uid() = id AND role = 'doctor');

-- Policy for public to read doctor profiles (for patient appointment booking)
DROP POLICY IF EXISTS "public_can_read_doctor_profiles" ON profiles;
CREATE POLICY "public_can_read_doctor_profiles" ON profiles
    FOR SELECT 
    USING (role = 'doctor' AND status = 'active' AND verification_status = 'verified');

-- Grant necessary permissions
GRANT SELECT, UPDATE ON profiles TO authenticated;
GRANT SELECT ON doctor_profiles TO authenticated;

-- Insert default office hours structure for existing doctors
UPDATE profiles 
SET office_hours = '{
  "monday": {"start": "09:00", "end": "17:00", "available": true},
  "tuesday": {"start": "09:00", "end": "17:00", "available": true},
  "wednesday": {"start": "09:00", "end": "17:00", "available": true},
  "thursday": {"start": "09:00", "end": "17:00", "available": true},
  "friday": {"start": "09:00", "end": "17:00", "available": true},
  "saturday": {"start": "09:00", "end": "13:00", "available": false},
  "sunday": {"start": "10:00", "end": "14:00", "available": false}
}'::jsonb
WHERE role = 'doctor' AND office_hours IS NULL;

-- Update profile completion for existing doctors
UPDATE profiles 
SET profile_completion_percentage = calculate_doctor_profile_completion(id)
WHERE role = 'doctor';

COMMENT ON TABLE profiles IS 'Enhanced profiles table with comprehensive doctor information';
COMMENT ON COLUMN profiles.specialization IS 'Medical specialization of the doctor';
COMMENT ON COLUMN profiles.license_number IS 'Unique medical license number';
COMMENT ON COLUMN profiles.experience_years IS 'Years of medical practice experience';
COMMENT ON COLUMN profiles.consultation_fee IS 'Fee charged per consultation in USD';
COMMENT ON COLUMN profiles.office_hours IS 'JSON object containing weekly schedule';
COMMENT ON COLUMN profiles.profile_completion_percentage IS 'Percentage of profile completion (0-100)';
