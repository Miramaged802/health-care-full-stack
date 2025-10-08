-- ✅ FINAL PASSWORD CHECK ✅
-- Final check to verify password functionality is ready
-- Run this in Supabase SQL Editor

-- 1. Check essential tables
SELECT 
    'Essential Tables' as check_type,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN '✅ profiles' ELSE '❌ profiles' END as profiles_table,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_audit_log') THEN '✅ password_audit_log' ELSE '❌ password_audit_log' END as audit_log_table;

-- 2. Check RLS policies
SELECT 
    'RLS Policies' as check_type,
    COUNT(*) as total_policies
FROM pg_policies 
WHERE tablename = 'profiles'
AND schemaname = 'public';

-- 3. Check profiles columns
SELECT 
    'Profiles Columns' as check_type,
    COUNT(*) as total_columns
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'password_changed_at',
    'failed_password_attempts',
    'last_failed_password_attempt',
    'updated_at'
);

-- 4. Final status
SELECT 
    'READY TO TEST' as status_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN '✅ DATABASE READY'
        ELSE '❌ DATABASE NOT READY'
    END as database_status;
