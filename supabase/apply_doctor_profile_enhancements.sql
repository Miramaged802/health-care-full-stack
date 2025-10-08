-- Quick Setup Script for Doctor Profile Enhancements
-- Run this in Supabase SQL Editor to apply all doctor profile improvements

-- Step 1: Apply the enhanced doctor profile schema
\i 'enhance_doctor_profiles.sql';

-- Step 2: Update existing doctor profiles with sample data (optional)
-- This gives existing doctors a head start with some basic information

-- Update sample doctor profiles with enhanced data
UPDATE profiles 
SET 
    consultation_fee = 150.00,
    available_for_emergency = true,
    telemedicine_available = true,
    languages_spoken = ARRAY['English', 'Arabic'],
    medical_school = 'Cairo University Faculty of Medicine',
    status = 'active',
    verification_status = 'verified'
WHERE role = 'doctor' AND full_name IS NOT NULL;

-- Add sample certifications for doctors
UPDATE profiles 
SET 
    board_certifications = ARRAY['Board Certified in ' || specialization],
    certifications = ARRAY['CPR Certified', 'Advanced Life Support (ALS)']
WHERE role = 'doctor' AND specialization IS NOT NULL;

-- Add sample clinic information for doctors
UPDATE profiles 
SET 
    clinic_name = full_name || ' Medical Clinic',
    clinic_address = '123 Medical Center Dr, Healthcare District, City 12345'
WHERE role = 'doctor' AND clinic_name IS NULL;

-- Update profile completion percentages
UPDATE profiles 
SET profile_completion_percentage = calculate_doctor_profile_completion(id)
WHERE role = 'doctor';

-- Show results
SELECT 
    full_name,
    specialization,
    experience_years,
    profile_completion_percentage,
    verification_status,
    status
FROM profiles 
WHERE role = 'doctor'
ORDER BY profile_completion_percentage DESC;

SELECT 'Doctor profile enhancements applied successfully!' as status;
