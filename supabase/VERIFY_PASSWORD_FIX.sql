-- 🔍 VERIFY PASSWORD FIX 🔍
-- Simple verification script to check if password functionality is working
-- Run this in Supabase SQL Editor

-- 1. Check tables
SELECT 
    'Tables Check' as check_type,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN '✅' ELSE '❌' END as profiles,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_audit_log') THEN '✅' ELSE '❌' END as audit_log,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_security_settings') THEN '✅' ELSE '❌' END as security_settings;

-- 2. Check functions
SELECT 
    'Functions Check' as check_type,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'get_password_security_status') THEN '✅' ELSE '❌' END as security_status,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'update_user_settings') THEN '✅' ELSE '❌' END as update_settings,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'update_password_simple') THEN '✅' ELSE '❌' END as update_password;

-- 3. Check RLS policies
SELECT 
    'RLS Policies Check' as check_type,
    COUNT(*) as total_policies
FROM pg_policies 
WHERE tablename IN ('profiles', 'password_audit_log', 'password_security_settings')
AND schemaname = 'public';

-- 4. Check profiles columns
SELECT 
    'Profiles Columns Check' as check_type,
    COUNT(*) as total_columns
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

-- 5. Test function calls (if authenticated)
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
            RAISE NOTICE '✅ get_password_security_status: WORKING';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE '❌ get_password_security_status: FAILED - %', SQLERRM;
        END;
        
        -- Test update_user_settings
        BEGIN
            SELECT update_user_settings('{"email_notifications": true}'::jsonb) INTO result;
            RAISE NOTICE '✅ update_user_settings: WORKING';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE '❌ update_user_settings: FAILED - %', SQLERRM;
        END;
        
    ELSE
        RAISE NOTICE '⚠️ User not authenticated - function tests skipped';
    END IF;
END $$;

-- 6. Final status
SELECT 
    'FINAL STATUS' as status_type,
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
