-- =====================================================
-- SIMPLE DATABASE DIAGNOSTIC SCRIPT
-- This script checks the current state without complex loops
-- =====================================================

-- 1. Check if profiles table exists
SELECT 
  CASE 
    WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profiles') 
    THEN 'Profiles table EXISTS' 
    ELSE 'Profiles table DOES NOT EXIST' 
  END as table_status;

-- 2. Check if user_role enum exists
SELECT 
  CASE 
    WHEN EXISTS (SELECT FROM pg_type WHERE typname = 'user_role') 
    THEN 'user_role enum EXISTS' 
    ELSE 'user_role enum DOES NOT EXIST' 
  END as enum_status;

-- 3. Check table structure (if table exists)
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'profiles'
ORDER BY ordinal_position;

-- 4. Check RLS status
SELECT 
  CASE 
    WHEN relrowsecurity THEN 'RLS is ENABLED' 
    ELSE 'RLS is DISABLED' 
  END as rls_status
FROM pg_class 
WHERE relname = 'profiles';

-- 5. Check permissions
SELECT 
  rolname,
  CASE 
    WHEN rolname IN ('anon', 'authenticated', 'service_role') THEN 'EXISTS'
    ELSE 'DOES NOT EXIST'
  END as status
FROM pg_roles 
WHERE rolname IN ('anon', 'authenticated', 'service_role');

-- 6. Check foreign key constraints
SELECT 
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name = 'profiles';

-- 7. Check row count (if table exists)
SELECT 
  CASE 
    WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profiles') 
    THEN (SELECT COUNT(*) FROM public.profiles)::text
    ELSE 'Table does not exist'
  END as row_count;

-- 8. Summary
SELECT 
  'DIAGNOSTIC COMPLETE' as status,
  'Check results above and run appropriate fix script' as recommendation;
