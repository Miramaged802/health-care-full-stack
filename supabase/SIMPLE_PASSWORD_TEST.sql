2-- 🧪 SIMPLE PASSWORD TEST 🧪
-- Test basic password update functionality without RPC
-- Run this in Supabase SQL Editor

-- 1. Check if profiles table has required columns
SELECT 
    'Profiles Columns Check' as test_type,
    column_name,
    data_type,
    is_nullable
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
)
ORDER BY column_name;

-- 2. Check RLS policies for profiles table
SELECT 
    'RLS Policies for Profiles' as test_type,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'profiles'
AND schemaname = 'public'
ORDER BY policyname;

-- 3. Check if password_audit_log table exists and has data
SELECT 
    'Password Audit Log Check' as test_type,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_audit_log') THEN '✅ Table exists' ELSE '❌ Table missing' END as table_status,
    (SELECT COUNT(*) FROM password_audit_log) as total_logs;

-- 4. Test direct profile update (simulate what the frontend does)
DO $$
DECLARE
    test_user_id UUID;
    update_result RECORD;
BEGIN
    test_user_id := auth.uid();
    
    IF test_user_id IS NOT NULL THEN
        -- Test direct profile update
        BEGIN
            UPDATE profiles
            SET 
                password_changed_at = NOW(),
                failed_password_attempts = 0,
                last_failed_password_attempt = NULL,
                updated_at = NOW()
            WHERE id = test_user_id
            RETURNING * INTO update_result;
            
            RAISE NOTICE '✅ Direct profile update: SUCCESS';
            RAISE NOTICE 'Updated user: %', update_result.id;
            RAISE NOTICE 'Password changed at: %', update_result.password_changed_at;
            
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE '❌ Direct profile update: FAILED - %', SQLERRM;
        END;
        
    ELSE
        RAISE NOTICE '⚠️ User not authenticated - test skipped';
    END IF;
END $$;

-- 5. Check current user profile data
SELECT 
    'Current User Profile' as test_type,
    id,
    email,
    password_changed_at,
    failed_password_attempts,
    last_failed_password_attempt,
    updated_at
FROM profiles 
WHERE id = auth.uid();

-- 6. Final status
SELECT 
    'FINAL STATUS' as status_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN '✅ Profiles table exists'
        ELSE '❌ Profiles table missing'
    END as profiles_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public') THEN '✅ RLS policies exist'
        ELSE '❌ RLS policies missing'
    END as rls_policies,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN '✅ User authenticated'
        ELSE '⚠️ User not authenticated'
    END as authentication_status;
