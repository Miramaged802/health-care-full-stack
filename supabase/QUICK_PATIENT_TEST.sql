-- Quick Patient Test
-- Run this in Supabase SQL Editor to verify current state

-- 1. Check if there are any patients at all
SELECT 
    'Patient Count' as test,
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN role = 'patient' THEN 1 END) as patient_count
FROM profiles;

-- 2. Show all patients with their details
SELECT 
    'All Patients' as test,
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE role = 'patient'
ORDER BY created_at DESC;

-- 3. Check the specific patient ID from nurse requests
SELECT 
    'Specific Patient Check' as test,
    CASE 
        WHEN EXISTS (SELECT 1 FROM profiles WHERE id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d') 
        THEN 'EXISTS' 
        ELSE 'MISSING' 
    END as patient_status,
    COUNT(*) as nurse_requests_count
FROM nurse_requests 
WHERE patient_id = 'c069ac72-46aa-4ab1-8cae-74c2fea66b8d';

-- 4. Test the exact query that the app is using
SELECT 
    'App Query Test' as test,
    id,
    full_name,
    email
FROM profiles 
WHERE id IN ('c069ac72-46aa-4ab1-8cae-74c2fea66b8d')
    AND role = 'patient'; 