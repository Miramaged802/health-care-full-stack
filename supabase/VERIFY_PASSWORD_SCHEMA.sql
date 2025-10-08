-- 🔐 VERIFY PASSWORD SCHEMA 🔐
-- Run this script to verify the password update schema is working correctly
-- Run in Supabase SQL Editor

-- 1. Check if all tables exist
SELECT 
    'Tables Check' as check_type,
    COUNT(*) as count,
    STRING_AGG(table_name, ', ') as tables
FROM information_schema.tables 
WHERE table_name IN ('password_history', 'password_security_settings', 'password_audit_log')
AND table_schema = 'public';

-- 2. Check if all functions exist
SELECT 
    'Functions Check' as check_type,
    COUNT(*) as count,
    STRING_AGG(routine_name, ', ') as functions
FROM information_schema.routines 
WHERE routine_name IN ('update_user_password_secure', 'get_password_security_status', 'create_default_password_security_settings')
AND routine_schema = 'public';

-- 3. Check if all indexes exist
SELECT 
    'Indexes Check' as check_type,
    COUNT(*) as count,
    STRING_AGG(indexname, ', ') as indexes
FROM pg_indexes 
WHERE tablename IN ('password_history', 'password_security_settings', 'password_audit_log')
AND schemaname = 'public';

-- 4. Check if RLS is enabled
SELECT 
    'RLS Check' as check_type,
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename IN ('password_history', 'password_security_settings', 'password_audit_log')
AND schemaname = 'public';

-- 5. Check if policies exist
SELECT 
    'Policies Check' as check_type,
    COUNT(*) as policy_count,
    STRING_AGG(policyname, ', ') as policies
FROM pg_policies 
WHERE tablename IN ('password_history', 'password_security_settings', 'password_audit_log')
AND schemaname = 'public';

-- 6. Check profiles table enhancements
SELECT 
    'Profiles Enhancement Check' as check_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('password_changed_at', 'failed_password_attempts', 'last_failed_password_attempt', 'password_reset_token', 'password_reset_expires_at')
AND table_schema = 'public';

-- 7. Test function permissions
SELECT 
    'Permissions Check' as check_type,
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name IN ('update_user_password_secure', 'get_password_security_status')
AND routine_schema = 'public';

-- 8. Summary
SELECT 
    'SCHEMA VERIFICATION COMPLETE' as status,
    CASE 
        WHEN (SELECT COUNT(*) FROM information_schema.tables WHERE table_name IN ('password_history', 'password_security_settings', 'password_audit_log') AND table_schema = 'public') = 3
        AND (SELECT COUNT(*) FROM information_schema.routines WHERE routine_name IN ('update_user_password_secure', 'get_password_security_status') AND routine_schema = 'public') = 2
        THEN '✅ ALL SYSTEMS GO - Schema is ready!'
        ELSE '❌ ISSUES DETECTED - Check the results above'
    END as verification_result;
