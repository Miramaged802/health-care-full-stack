-- 🧪 TEST PASSWORD FUNCTIONALITY WORKING 🧪
-- Simple test to verify password functionality is working
-- Run this in Supabase SQL Editor

-- 1. Check if all required tables exist
SELECT 
    'Tables Status' as test_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN '✅ profiles'
        ELSE '❌ profiles'
    END as profiles_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_audit_log') THEN '✅ password_audit_log'
        ELSE '❌ password_audit_log'
    END as audit_log_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_security_settings') THEN '✅ password_security_settings'
        ELSE '❌ password_security_settings'
    END as security_settings_table;

-- 2. Check if all required functions exist
SELECT 
    'Functions Status' as test_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'get_password_security_status') THEN '✅ get_password_security_status'
        ELSE '❌ get_password_security_status'
    END as security_status_function,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'update_user_settings') THEN '✅ update_user_settings'
        ELSE '❌ update_user_settings'
    END as update_settings_function,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'update_password_simple') THEN '✅ update_password_simple'
        ELSE '❌ update_password_simple'
    END as update_password_function;

-- 3. Check RLS policies
SELECT 
    'RLS Policies Status' as test_type,
    COUNT(*) as total_policies,
    STRING_AGG(policyname, ', ') as policies
FROM pg_policies 
WHERE tablename IN ('profiles', 'password_audit_log', 'password_security_settings')
AND schemaname = 'public';

-- 4. Check if profiles table has required columns
SELECT 
    'Profiles Columns Status' as test_type,
    COUNT(*) as total_columns,
    STRING_AGG(column_name, ', ') as columns
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'password_changed_at',
    'failed_password_attempts',
    'last_failed_password_attempt',
    'email_notifications',
    'sms_notifications',
    'appointment_reminders',
    'medical_updates',
    'marketing_emails',
    'data_sharing'
);

-- 5. Check authentication status
SELECT 
    'Authentication Status' as test_type,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN '✅ User is authenticated'
        ELSE '⚠️ User is not authenticated (this is normal in SQL Editor)'
    END as auth_status,
    auth.uid() as user_id;

-- 6. Test function calls (if authenticated)
DO $$
DECLARE
    test_user_id UUID;
    result JSONB;
BEGIN
    test_user_id := auth.uid();
    
    IF test_user_id IS NOT NULL THEN
        -- Test get_password_security_status
        BEGIN
            SELECT get_password_security_status(test_user_id) INTO result;
            RAISE NOTICE '✅ get_password_security_status function works';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE '❌ get_password_security_status function failed: %', SQLERRM;
        END;
        
        -- Test update_user_settings
        BEGIN
            SELECT update_user_settings('{"email_notifications": true}'::jsonb) INTO result;
            RAISE NOTICE '✅ update_user_settings function works';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE '❌ update_user_settings function failed: %', SQLERRM;
        END;
        
    ELSE
        RAISE NOTICE '⚠️ Skipping function tests - user not authenticated';
    END IF;
END $$;

-- 7. Show current data counts
SELECT 
    'Data Status' as test_type,
    (SELECT COUNT(*) FROM profiles) as total_profiles,
    (SELECT COUNT(*) FROM password_audit_log) as total_audit_logs,
    (SELECT COUNT(*) FROM password_security_settings) as total_security_settings;

-- 8. Final status
SELECT 
    'FINAL STATUS' as test_type,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM information_schema.tables 
            WHERE table_name IN ('profiles', 'password_audit_log', 'password_security_settings')
        ) = 3 THEN '✅ All tables exist'
        ELSE '❌ Missing tables'
    END as tables_status,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM information_schema.routines 
            WHERE routine_name IN ('get_password_security_status', 'update_user_settings', 'update_password_simple')
        ) = 3 THEN '✅ All functions exist'
        ELSE '❌ Missing functions'
    END as functions_status,
    CASE 
        WHEN (
            SELECT COUNT(*) FROM pg_policies 
            WHERE tablename IN ('profiles', 'password_audit_log', 'password_security_settings')
        ) >= 6 THEN '✅ RLS policies configured'
        ELSE '❌ Missing RLS policies'
    END as rls_status;
