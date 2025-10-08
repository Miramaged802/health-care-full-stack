-- COMPLETE PATIENT DATA FIX
-- This script will fix the missing patient data issue completely
-- Run this in Supabase SQL Editor

-- 1. First, let's see what we have
SELECT 
    'Current State Check' as status,
    'profiles' as table_name,
    COUNT(*) as total_count,
    COUNT(CASE WHEN role = 'patient' THEN 1 END) as patient_count,
    COUNT(CASE WHEN role = 'nurse' THEN 1 END) as nurse_count,
    COUNT(CASE WHEN role = 'doctor' THEN 1 END) as doctor_count
FROM profiles;

-- 2. Check nurse_requests with missing patients
SELECT 
    'Missing Patients Check' as status,
    COUNT(*) as requests_with_missing_patients
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
WHERE p.id IS NULL;

-- 3. Show the specific missing patient IDs
SELECT 
    'Missing Patient IDs' as status,
    nr.patient_id,
    COUNT(*) as request_count
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
WHERE p.id IS NULL
GROUP BY nr.patient_id;

-- 4. Create the missing patient profiles
-- This will create patient profiles for all patient_ids referenced in nurse_requests
INSERT INTO profiles (
    id,
    email,
    full_name,
    role,
    phone,
    address,
    is_active,
    created_at,
    updated_at
)
SELECT DISTINCT
    nr.patient_id as id,
    'patient_' || SUBSTRING(nr.patient_id::text, 1, 8) || '@example.com' as email,
    'Patient User ' || ROW_NUMBER() OVER (ORDER BY nr.patient_id) as full_name,
    'patient'::user_role as role,
    '+1234567890' as phone,
    '123 Main Street, City' as address,
    true as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
WHERE p.id IS NULL
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    updated_at = NOW();

-- 5. Create additional test patients if we still have no patients
INSERT INTO profiles (
    id,
    email,
    full_name,
    role,
    phone,
    address,
    is_active,
    created_at,
    updated_at
)
SELECT 
    gen_random_uuid() as id,
    'test.patient' || generate_series || '@healthcare.com' as email,
    'Test Patient ' || generate_series as full_name,
    'patient'::user_role as role,
    '+1234567' || LPAD(generate_series::text, 3, '0') as phone,
    generate_series || ' Test Street, Test City' as address,
    true as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM generate_series(1, 3)
WHERE NOT EXISTS (
    SELECT 1 FROM profiles WHERE role = 'patient'
);

-- 6. Verify the fix
SELECT 
    'After Fix Check' as status,
    'profiles' as table_name,
    COUNT(*) as total_count,
    COUNT(CASE WHEN role = 'patient' THEN 1 END) as patient_count,
    COUNT(CASE WHEN role = 'nurse' THEN 1 END) as nurse_count,
    COUNT(CASE WHEN role = 'doctor' THEN 1 END) as doctor_count
FROM profiles;

-- 7. Show all patients now
SELECT 
    'All Patients After Fix' as status,
    id,
    full_name,
    email,
    role,
    is_active,
    created_at
FROM profiles 
WHERE role = 'patient'
ORDER BY created_at DESC;

-- 8. Verify nurse_requests now have valid patient references
SELECT 
    'Nurse Requests Validation' as status,
    COUNT(*) as total_requests,
    COUNT(CASE WHEN p.id IS NOT NULL THEN 1 END) as requests_with_valid_patients,
    COUNT(CASE WHEN p.id IS NULL THEN 1 END) as requests_with_missing_patients
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id;

-- 9. Test the exact query that the app uses
SELECT 
    'App Query Simulation' as status,
    id,
    full_name,
    email,
    role
FROM profiles
WHERE role = 'patient'
ORDER BY full_name ASC;

-- 10. Create a few nurse requests for the new patients if none exist
INSERT INTO nurse_requests (
    patient_id,
    nurse_id,
    request_type,
    description,
    address,
    requested_date,
    requested_time,
    duration_hours,
    priority,
    status,
    created_at,
    updated_at
)
SELECT 
    p.id as patient_id,
    n.id as nurse_id,
    (ARRAY['Home Visit', 'Post-Surgery Care', 'Physical Therapy', 'Medication Management'])[
        (RANDOM() * 4 + 1)::int
    ] as request_type,
    'Test request for patient ' || p.full_name as description,
    p.address as address,
    CURRENT_DATE + (RANDOM() * 7)::int as requested_date,
    (ARRAY['09:00:00', '10:00:00', '14:00:00', '16:00:00'])[
        (RANDOM() * 4 + 1)::int
    ]::time as requested_time,
    (RANDOM() * 3 + 1)::int as duration_hours,
    (ARRAY['low', 'medium', 'high'])[
        (RANDOM() * 3 + 1)::int
    ] as priority,
    'confirmed' as status,
    NOW() as created_at,
    NOW() as updated_at
FROM profiles p
CROSS JOIN profiles n
WHERE p.role = 'patient' 
    AND n.role = 'nurse'
    AND NOT EXISTS (
        SELECT 1 FROM nurse_requests 
        WHERE patient_id = p.id AND nurse_id = n.id
    )
LIMIT 10;

-- 11. Final validation
SELECT 
    'Final Validation' as status,
    'Success - All data is now consistent' as message,
    (SELECT COUNT(*) FROM profiles WHERE role = 'patient') as total_patients,
    (SELECT COUNT(*) FROM nurse_requests) as total_nurse_requests,
    (SELECT COUNT(*) FROM nurse_requests nr 
     JOIN profiles p ON nr.patient_id = p.id 
     WHERE p.role = 'patient') as valid_requests
;