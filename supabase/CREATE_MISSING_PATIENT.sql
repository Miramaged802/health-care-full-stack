-- Create Missing Patient Profile
-- This script creates the patient profile that's referenced in nurse requests but missing from profiles table

-- First, let's check what we need to create
SELECT 
    'Missing Patient Info' as info,
    nr.patient_id,
    COUNT(*) as request_count
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
WHERE p.id IS NULL
GROUP BY nr.patient_id;

-- Create the missing patient profile
INSERT INTO profiles (
    id,
    full_name,
    email,
    phone,
    role,
    created_at,
    updated_at
) VALUES (
    'c069ac72-46aa-4ab1-8cae-74c2fea66b8d',
    'Patient User',
    'patient@example.com',
    '+1234567890',
    'patient',
    NOW(),
    NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Verify the patient was created
SELECT 
    'Verification' as info,
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d';

-- Check nurse requests again
SELECT 
    'Nurse Requests After Fix' as info,
    nr.id as request_id,
    nr.patient_id,
    p.full_name as patient_name,
    p.email as patient_email
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
ORDER BY nr.created_at DESC
LIMIT 5; 