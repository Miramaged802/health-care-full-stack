-- 🚀 QUICK PASSWORD TEST 🚀
-- Quick test to verify password update functionality
-- Run this in Supabase SQL Editor

-- 1. Check if profiles table has required columns
SELECT 
    'Profiles Table Check' as test_type,
    COUNT(*) as total_columns
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'password_changed_at',
    'failed_password_attempts',
    'last_failed_password_attempt',
    'updated_at'
);

-- 2. Check RLS policies for profiles table
SELECT 
    'RLS Policies Check' as test_type,
    COUNT(*) as total_policies
FROM pg_policies 
WHERE tablename = 'profiles'
AND schemaname = 'public';

-- 3. Check if password_audit_log table exists
SELECT 
    'Audit Log Check' as test_type,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_audit_log') THEN '✅ Table exists' ELSE '❌ Table missing' END as table_status;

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
            RETURNING id, password_changed_at INTO update_result;
            
            RAISE NOTICE '✅ Direct profile update: SUCCESS';
            RAISE NOTICE 'Updated user: %', update_result.id;
            RAISE NOTICE 'Password changed at: %', update_result.password_changed_at;
            
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE '❌ Direct profile update: FAILED - %', SQLERRM;
        END;
        
    ELSE
        RAISE NOTICE '⚠️ User not authenticated - test skipped (this is normal in SQL Editor)';
    END IF;
END $$;

-- 5. Final status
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
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'password_audit_log') THEN '✅ Audit log table exists'
        ELSE '❌ Audit log table missing'
    END as audit_log_table;
