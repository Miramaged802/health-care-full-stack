-- Diagnose Patient Data Issue
-- Run this in Supabase SQL Editor to debug why patient data is empty

-- 1. Check if the specific patient ID exists
SELECT 
    'Specific Patient Check' as info,
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d';

-- 2. Check if there are any patients at all
SELECT 
    'All Patients Count' as info,
    COUNT(*) as total_patients,
    COUNT(CASE WHEN role = 'patient' THEN 1 END) as patients_with_role,
    COUNT(CASE WHEN role = 'patient' AND full_name IS NOT NULL THEN 1 END) as patients_with_names
FROM profiles;

-- 3. Show all patients
SELECT 
    'All Patients' as info,
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE role = 'patient'
ORDER BY created_at DESC;

-- 4. Check nurse requests with patient details
SELECT 
    'Nurse Requests with Patient Details' as info,
    nr.id as request_id,
    nr.patient_id,
    nr.nurse_id,
    p.full_name as patient_name,
    p.email as patient_email,
    p.role as patient_role,
    n.full_name as nurse_name
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
LEFT JOIN profiles n ON nr.nurse_id = n.id
ORDER BY nr.created_at DESC
LIMIT 10;

-- 5. Check if the patient ID exists in any table
SELECT 
    'Patient ID Check' as info,
    'profiles' as table_name,
    COUNT(*) as count
FROM profiles 
WHERE id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d'
UNION ALL
SELECT 
    'Patient ID Check' as info,
    'nurse_requests' as table_name,
    COUNT(*) as count
FROM nurse_requests 
WHERE patient_id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d'
UNION ALL
SELECT 
    'Patient ID Check' as info,
    'appointments' as table_name,
    COUNT(*) as count
FROM appointments 
WHERE patient_id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d'; 