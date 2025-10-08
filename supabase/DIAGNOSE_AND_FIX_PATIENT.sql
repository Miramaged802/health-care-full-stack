-- Diagnose and Fix Patient Issue
-- Run this in Supabase SQL Editor to fix the data integrity issue

-- 1. Check if the specific patient ID exists in profiles
SELECT 
    'Patient in Profiles Table' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM profiles WHERE id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d') 
        THEN 'EXISTS' 
        ELSE 'MISSING' 
    END as patient_status;

-- 2. Check nurse requests that reference this patient ID
SELECT 
    'Nurse Requests with This Patient ID' as check_type,
    COUNT(*) as request_count
FROM nurse_requests 
WHERE patient_id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d';

-- 3. Show all nurse requests with missing patient profiles
SELECT 
    'Nurse Requests with Missing Patients' as check_type,
    nr.id as request_id,
    nr.patient_id,
    nr.nurse_id,
    nr.status,
    nr.request_type,
    CASE 
        WHEN p.id IS NULL THEN 'MISSING' 
        ELSE 'EXISTS' 
    END as patient_exists
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
WHERE p.id IS NULL
ORDER BY nr.created_at DESC;

-- 4. Create the missing patient profile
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
    'patient.user@example.com',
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

-- 5. Verify the patient was created/updated
SELECT 
    'Patient After Fix' as check_type,
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d';

-- 6. Test the app query after fix
SELECT 
    'App Query Test After Fix' as check_type,
    id,
    full_name,
    email,
    role
FROM profiles
WHERE id IN ('c069ac72-46aa-4ab1-8cae-74c2fea66b8d')
AND role = 'patient';

-- 7. Show all patients now
SELECT 
    'All Patients After Fix' as check_type,
    id,
    full_name,
    email,
    role
FROM profiles 
WHERE role = 'patient'
ORDER BY created_at DESC;

-- 8. Create additional test patients if needed
INSERT INTO profiles (
    id,
    full_name,
    email,
    phone,
    role,
    created_at,
    updated_at
) 
SELECT 
    gen_random_uuid(),
    'Test Patient ' || generate_series,
    'test.patient' || generate_series || '@example.com',
    '+123456789' || generate_series,
    'patient',
    NOW(),
    NOW()
FROM generate_series(1, 3)
WHERE NOT EXISTS (
    SELECT 1 FROM profiles WHERE role = 'patient' AND full_name LIKE 'Test Patient%'
);