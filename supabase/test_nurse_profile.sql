-- Test script to check nurse profile functionality
-- Run this in Supabase SQL Editor to test if all columns exist and can be updated

-- 1. Check if all required columns exist
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'bio', 'office_hours', 'publications', 'languages_spoken', 
    'certifications', 'awards', 'professional_memberships', 
    'board_certifications', 'insurance_accepted', 'available_for_emergency',
    'telemedicine_available', 'clinic_name', 'clinic_address',
    'research_interests', 'medical_school', 'residency_completed',
    'fellowship_completed', 'consultation_fee', 'avatar_url'
)
ORDER BY column_name;

-- 2. Test inserting a sample nurse profile (replace 'test-nurse-id' with actual test user ID)
-- INSERT INTO profiles (
--     id,
--     email,
--     full_name,
--     role,
--     bio,
--     office_hours,
--     publications,
--     languages_spoken,
--     avatar_url,
--     created_at,
--     updated_at
-- ) VALUES (
--     'test-nurse-id',
--     'test-nurse@example.com',
--     'Test Nurse',
--     'nurse',
--     'This is a test bio for the nurse profile',
--     '{"Monday": {"start": "09:00", "end": "17:00", "closed": false}}',
--     ARRAY['Test Publication 1', 'Test Publication 2'],
--     ARRAY['English', 'Arabic'],
--     'https://example.com/avatar.jpg',
--     NOW(),
--     NOW()
-- ) ON CONFLICT (id) DO UPDATE SET
--     bio = EXCLUDED.bio,
--     office_hours = EXCLUDED.office_hours,
--     publications = EXCLUDED.publications,
--     languages_spoken = EXCLUDED.languages_spoken,
--     avatar_url = EXCLUDED.avatar_url,
--     updated_at = NOW();

-- 3. Check current profiles table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;

-- 4. Check if there are any constraints that might prevent updates
SELECT 
    constraint_name,
    constraint_type,
    table_name,
    column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'profiles';
