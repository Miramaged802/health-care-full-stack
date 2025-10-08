-- Test Script: Verify Nurse Requests and Patient Loading
-- Run this in Supabase SQL Editor to debug the issue

-- 1. Check if nurse_requests table exists and has data
SELECT 
    'Nurse Requests Table Status' as info,
    COUNT(*) as total_requests
FROM nurse_requests;

-- 2. Check the structure of nurse_requests
SELECT 
    'Nurse Requests Structure' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'nurse_requests'
ORDER BY ordinal_position;

-- 3. Show sample nurse requests with patient data
SELECT 
    'Sample Nurse Requests' as info,
    nr.id,
    nr.patient_id,
    nr.nurse_id,
    p.full_name as patient_name,
    n.full_name as nurse_name,
    nr.request_type,
    nr.status,
    nr.created_at
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
LEFT JOIN profiles n ON nr.nurse_id = n.id
ORDER BY nr.created_at DESC
LIMIT 10;

-- 4. Check if patients exist
SELECT 
    'Patients in Database' as info,
    COUNT(*) as total_patients,
    COUNT(CASE WHEN full_name IS NOT NULL THEN 1 END) as patients_with_names
FROM profiles 
WHERE role = 'patient';

-- 5. Check if nurses exist
SELECT 
    'Nurses in Database' as info,
    COUNT(*) as total_nurses,
    COUNT(CASE WHEN full_name IS NOT NULL THEN 1 END) as nurses_with_names
FROM profiles 
WHERE role = 'nurse';

-- 6. Show all patients that should be available for messaging
SELECT 
    'Patients Available for Messaging' as info,
    p.id,
    p.full_name,
    p.email,
    COUNT(nr.id) as nurse_requests_count
FROM profiles p
LEFT JOIN nurse_requests nr ON p.id = nr.patient_id
WHERE p.role = 'patient'
GROUP BY p.id, p.full_name, p.email
ORDER BY p.full_name; 