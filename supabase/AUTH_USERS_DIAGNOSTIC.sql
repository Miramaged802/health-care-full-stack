-- =====================================================
-- AUTH.USERS DIAGNOSTIC SCRIPT
-- فحص شامل لمشاكل جدول auth.users
-- =====================================================

-- 1. فحص وجود جدول auth.users
SELECT 
  CASE 
    WHEN EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') 
    THEN 'auth.users table EXISTS' 
    ELSE 'auth.users table DOES NOT EXIST - CRITICAL ERROR!' 
  END as auth_users_status;

-- 2. فحص هيكل جدول auth.users
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'auth' AND table_name = 'users'
ORDER BY ordinal_position;

-- 3. فحص Triggers على جدول auth.users
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE event_object_schema = 'auth' AND event_object_table = 'users';

-- 4. فحص RLS على جدول auth.users
SELECT 
  CASE 
    WHEN relrowsecurity THEN 'RLS is ENABLED on auth.users' 
    ELSE 'RLS is DISABLED on auth.users' 
  END as rls_status
FROM pg_class 
WHERE relname = 'users' AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'auth');

-- 5. فحص الصلاحيات على schema auth
SELECT 
  grantee,
  privilege_type,
  is_grantable
FROM information_schema.role_table_grants 
WHERE table_schema = 'auth' AND table_name = 'users';

-- 6. فحص وجود service_role
SELECT 
  CASE 
    WHEN EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') 
    THEN 'service_role EXISTS' 
    ELSE 'service_role DOES NOT EXIST - CRITICAL ERROR!' 
  END as service_role_status;

-- 7. فحص وجود anon و authenticated roles
SELECT 
  rolname,
  CASE 
    WHEN rolname IN ('anon', 'authenticated') THEN 'EXISTS'
    ELSE 'DOES NOT EXIST'
  END as status
FROM pg_roles 
WHERE rolname IN ('anon', 'authenticated');

-- 8. فحص مشاكل في Triggers
SELECT 
  schemaname,
  tablename,
  triggername,
  tgtype,
  proname as function_name
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE n.nspname = 'auth' AND c.relname = 'users';

-- 9. فحص مشاكل في Functions
SELECT 
  n.nspname as schema_name,
  p.proname as function_name,
  p.prosrc as function_source
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname IN ('handle_new_user', 'create_user_profile_secure');

-- 10. فحص مشاكل في Constraints
SELECT 
  tc.constraint_name,
  tc.constraint_type,
  tc.table_name,
  kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_schema = 'auth' AND tc.table_name = 'users';

-- 11. فحص مشاكل في Indexes
SELECT 
  indexname,
  indexdef
FROM pg_indexes 
WHERE schemaname = 'auth' AND tablename = 'users';

-- 12. فحص مشاكل في Sequences
SELECT 
  sequence_name,
  data_type,
  start_value,
  minimum_value,
  maximum_value
FROM information_schema.sequences 
WHERE sequence_schema = 'auth';

-- 13. فحص مشاكل في Views
SELECT 
  table_name,
  view_definition
FROM information_schema.views 
WHERE table_schema = 'auth';

-- 14. فحص مشاكل في Foreign Keys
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
  AND tc.table_schema = 'auth' AND tc.table_name = 'users';

-- 15. فحص مشاكل في Policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE schemaname = 'auth' AND tablename = 'users';

-- 16. فحص مشاكل في Dependencies
SELECT 
  dependent_ns.nspname as dependent_schema,
  dependent_object.relname as dependent_object,
  pg_class.relname as dependent_object_type,
  source_ns.nspname as source_schema,
  source_object.relname as source_object,
  pg_class.relname as source_object_type
FROM pg_depend 
JOIN pg_rewrite ON pg_depend.objid = pg_rewrite.oid 
JOIN pg_class ON pg_rewrite.ev_class = pg_class.oid 
JOIN pg_namespace dependent_ns ON pg_class.relnamespace = dependent_ns.oid 
JOIN pg_class dependent_object ON pg_depend.objid = dependent_object.oid 
JOIN pg_namespace dependent_ns ON dependent_object.relnamespace = dependent_ns.oid 
JOIN pg_class source_object ON pg_depend.refobjid = source_object.oid 
JOIN pg_namespace source_ns ON source_object.relnamespace = source_ns.oid 
WHERE source_ns.nspname = 'auth' AND source_object.relname = 'users';

-- 17. ملخص التشخيص
SELECT 
  'DIAGNOSTIC COMPLETE' as status,
  'Check results above for auth.users issues' as recommendation,
  'If auth.users is missing, this is a critical Supabase issue' as note;
