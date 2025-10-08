-- 🧪 COMPREHENSIVE PASSWORD FUNCTIONALITY TEST 🧪
-- Run this script to test all password-related functionality
-- This will help identify any remaining issues

-- 1. Check if all required tables exist
SELECT 
    'Tables Check' as test_type,
    COUNT(*) as count,
    STRING_AGG(table_name, ', ') as tables
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'profiles',
    'password_audit_log',
    'password_security_settings'
);

-- 2. Check if all required columns exist in profiles table
SELECT 
    'Profiles Columns' as test_type,
    COUNT(*) as count,
    STRING_AGG(column_name, ', ') as columns
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'password_changed_at',
    'failed_password_attempts',
    'last_failed_password_attempt',
    'password_reset_token',
    'password_reset_expires_at',
    'account_status',
    'email_notifications',
    'sms_notifications',
    'appointment_reminders',
    'medical_updates',
    'marketing_emails',
    'data_sharing'
);

-- 3. Check if all required functions exist
SELECT 
    'Functions Check' as test_type,
    COUNT(*) as count,
    STRING_AGG(routine_name, ', ') as functions
FROM information_schema.routines 
WHERE routine_schema = 'public'
AND routine_name IN (
    'get_password_security_status',
    'update_user_settings'
);

-- 4. Check RLS policies
SELECT 
    'RLS Policies' as test_type,
    COUNT(*) as count,
    STRING_AGG(policyname, ', ') as policies
FROM pg_policies 
WHERE tablename IN ('password_audit_log', 'password_security_settings')
AND schemaname = 'public';

-- 5. Check if indexes exist
SELECT 
    'Indexes Check' as test_type,
    COUNT(*) as count,
    STRING_AGG(indexname, ', ') as indexes
FROM pg_indexes 
WHERE tablename IN ('password_audit_log', 'password_security_settings', 'profiles')
AND indexname LIKE 'idx_%'
AND schemaname = 'public';

-- 6. Check current user authentication status
SELECT 
    'Authentication Status' as test_type,
    auth.uid() as current_user_id,
    auth.role() as current_user_role,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN '✅ Authenticated - Function tests will run'
        ELSE '⚠️ Not Authenticated - Function tests will be skipped'
    END as status;

-- 7. Test the get_password_security_status function (if authenticated)
DO $$
DECLARE
    test_user_id UUID;
    result JSONB;
BEGIN
    -- Try to get current user
    test_user_id := auth.uid();
    
    IF test_user_id IS NOT NULL THEN
        -- Test the function
        SELECT get_password_security_status(test_user_id) INTO result;
        RAISE NOTICE '✅ get_password_security_status function works for user %', test_user_id;
        RAISE NOTICE 'Result: %', result;
    ELSE
        RAISE NOTICE '⚠️ No authenticated user found - skipping function test';
        RAISE NOTICE '💡 To test functions, you need to be logged in to Supabase';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ get_password_security_status function test failed: %', SQLERRM;
        RAISE NOTICE '💡 Try running the QUICK_PASSWORD_FUNCTION_FIX.sql script first';
END $$;

-- 8. Test the update_user_settings function (if authenticated)
DO $$
DECLARE
    test_user_id UUID;
    test_settings JSONB;
    result JSONB;
BEGIN
    -- Try to get current user
    test_user_id := auth.uid();
    
    IF test_user_id IS NOT NULL THEN
        -- Test settings
        test_settings := '{"email_notifications": true, "sms_notifications": false}'::jsonb;
        
        -- Test the function
        SELECT update_user_settings(test_settings) INTO result;
        RAISE NOTICE '✅ update_user_settings function works for user %', test_user_id;
        RAISE NOTICE 'Result: %', result;
    ELSE
        RAISE NOTICE '⚠️ No authenticated user found - skipping function test';
        RAISE NOTICE '💡 To test functions, you need to be logged in to Supabase';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ update_user_settings function test failed: %', SQLERRM;
        RAISE NOTICE '💡 Try running the QUICK_PASSWORD_FUNCTION_FIX.sql script first';
END $$;

-- 9. Show sample data from password tables (if any)
SELECT 
    'Password Audit Log Count' as test_type,
    COUNT(*) as count
FROM password_audit_log;

SELECT 
    'Password Security Settings Count' as test_type,
    COUNT(*) as count
FROM password_security_settings;

-- 10. Show profiles with password data
SELECT 
    'Profiles with Password Data' as test_type,
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN password_changed_at IS NOT NULL THEN 1 END) as with_password_timestamp,
    COUNT(CASE WHEN failed_password_attempts > 0 THEN 1 END) as with_failed_attempts,
    COUNT(CASE WHEN email_notifications IS NOT NULL THEN 1 END) as with_email_settings
FROM profiles;

-- 11. Final status report
SELECT 
    'FINAL STATUS' as test_type,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name IN ('profiles', 'password_audit_log', 'password_security_settings')
        ) = 3 THEN '✅ All required tables exist'
        ELSE '❌ Missing required tables'
    END as tables_status,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM information_schema.routines 
            WHERE routine_schema = 'public'
            AND routine_name IN ('get_password_security_status', 'update_user_settings')
        ) = 2 THEN '✅ All required functions exist'
        ELSE '❌ Missing required functions'
    END as functions_status,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN '✅ User authenticated'
        ELSE '⚠️ User not authenticated (function tests skipped)'
    END as auth_status;

-- 12. Instructions for testing
SELECT 
    'NEXT STEPS' as instruction_type,
    CASE 
        WHEN auth.uid() IS NULL THEN 
            'To test functions: 1) Log in to Supabase, 2) Run this script again, 3) Test password change in UI'
        ELSE 
            'All tests complete! You can now test password change functionality in the UI'
    END as next_steps;
