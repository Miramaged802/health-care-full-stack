-- TEST REPORTS FIX
-- This script tests that the reports table fix is working correctly

-- Step 1: Check current table structure
SELECT 
  'Current reports table structure' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'reports'
ORDER BY ordinal_position;

-- Step 2: Check RLS policies
SELECT 
  'Current RLS policies' as info,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'reports';

-- Step 3: Check if RLS is enabled
SELECT 
  'RLS status' as info,
  schemaname,
  tablename,
  CASE 
    WHEN rowsecurity THEN 'RLS ENABLED'
    ELSE 'RLS DISABLED'
  END as rls_status
FROM pg_tables 
WHERE tablename = 'reports';

-- Step 4: Check foreign key constraints
SELECT 
  'Foreign key constraints' as info,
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
AND tc.table_name = 'reports';

-- Step 5: Check indexes
SELECT 
  'Indexes' as info,
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename = 'reports';

-- Step 6: Test a simple query (this should work without the app.current_user_id error)
DO $$
BEGIN
  RAISE NOTICE 'Testing reports table access...';
  
  -- This should not throw an error about app.current_user_id
  PERFORM 1 FROM public.reports LIMIT 1;
  
  RAISE NOTICE '✅ Reports table access test passed!';
  RAISE NOTICE '✅ No app.current_user_id configuration parameter errors';
  
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '❌ Reports table access test failed: %', SQLERRM;
END $$;
