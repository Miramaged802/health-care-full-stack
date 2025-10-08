-- Create Test Patient - Simple Version
-- Run this in Supabase SQL Editor

-- Create the specific patient that's referenced in nurse_requests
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
    'John Doe',
    'john.doe@example.com',
    '+1234567890',
    'patient',
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    updated_at = NOW();

-- Verify the patient was created
SELECT 
    'Patient Created' as status,
    id,
    full_name,
    email,
    role
FROM profiles 
WHERE id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d';

-- Test the exact query the app uses
SELECT 
    'App Query Test' as status,
    id,
    full_name,
    email,
    role
FROM profiles
WHERE id IN ('c069ac72-46aa-4ab1-8cae-74c2fea66b8d')
AND role = 'patient';