-- Test Patient Loading Logic
-- Run this in Supabase SQL Editor to verify the patient loading works

-- 1. Check if there are any nurse requests
SELECT 
    'Nurse Requests Count' as test,
    COUNT(*) as total_requests
FROM nurse_requests;

-- 2. Check nurse requests with patient details
SELECT 
    'Nurse Requests with Patient Details' as test,
    nr.id as request_id,
    nr.nurse_id,
    nr.patient_id,
    nr.status,
    p.full_name as patient_name,
    p.email as patient_email,
    p.role as patient_role
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
ORDER BY nr.created_at DESC
LIMIT 10;

-- 3. Test the exact query that the app uses for nurse requests
-- Replace 'd10a793c-9f80-455b-856f-dcdd4a70f333' with your actual nurse ID
SELECT 
    'App Query Test - Nurse Requests' as test,
    patient_id
FROM nurse_requests
WHERE nurse_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'
    AND status IN ('accepted', 'in_progress', 'confirmed')
    AND patient_id IS NOT NULL;

-- 4. Test the exact query that the app uses for patient profiles
SELECT 
    'App Query Test - Patient Profiles' as test,
    id,
    full_name,
    email,
    role
FROM profiles
WHERE id IN (
    SELECT DISTINCT patient_id 
    FROM nurse_requests 
    WHERE nurse_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'
        AND status IN ('accepted', 'in_progress', 'confirmed')
        AND patient_id IS NOT NULL
)
AND role = 'patient';

-- 5. Check if there are any patients at all
SELECT 
    'All Patients' as test,
    id,
    full_name,
    email,
    role
FROM profiles 
WHERE role = 'patient'
ORDER BY created_at DESC;

-- 6. Check if the specific nurse has any requests
SELECT 
    'Nurse Requests for Specific Nurse' as test,
    COUNT(*) as request_count,
    COUNT(DISTINCT patient_id) as unique_patients
FROM nurse_requests
WHERE nurse_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'; 