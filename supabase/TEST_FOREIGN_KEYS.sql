-- Test Foreign Key Constraints
-- Run this in Supabase SQL Editor to debug the relationship issue

-- 1. Check foreign key constraints for nurse_requests table
SELECT 
    'Foreign Key Constraints' as info,
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name = 'nurse_requests';

-- 2. Test the relationship query directly
SELECT 
    'Direct Relationship Test' as info,
    nr.id,
    nr.patient_id,
    p.full_name as patient_name,
    p.email as patient_email
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
LIMIT 5;

-- 3. Test the Supabase relationship syntax
SELECT 
    'Supabase Relationship Test' as info,
    nr.id,
    nr.patient_id,
    nr.patient,
    nr.nurse
FROM nurse_requests nr
LIMIT 5;

-- 4. Check if the foreign key constraint exists
SELECT 
    'Constraint Check' as info,
    constraint_name,
    table_name,
    column_name
FROM information_schema.key_column_usage 
WHERE table_name = 'nurse_requests' 
    AND column_name = 'patient_id'; 