-- Verify Authentication Settings and Troubleshoot Login Issues
-- This script helps diagnose why "Email logins are disabled" error persists

-- 1. Check current auth configuration
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🔍 DIAGNOSING AUTHENTICATION SETTINGS';
    RAISE NOTICE '=====================================';
    RAISE NOTICE '';
END $$;

-- 2. Check if auth schema exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth') THEN
        RAISE NOTICE '✅ Auth schema exists';
    ELSE
        RAISE NOTICE '❌ Auth schema not found - this is a major issue';
    END IF;
END $$;

-- 3. Check profiles table structure
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
        RAISE NOTICE '✅ Profiles table exists';
    ELSE
        RAISE NOTICE '❌ Profiles table not found';
    END IF;
END $$;

-- 4. Check RLS on profiles
DO $$
DECLARE
    rls_enabled BOOLEAN;
BEGIN
    SELECT row_security INTO rls_enabled 
    FROM pg_tables 
    WHERE schemaname = 'public' AND tablename = 'profiles';
    
    IF rls_enabled THEN
        RAISE NOTICE '✅ RLS is enabled on profiles table';
    ELSE
        RAISE NOTICE '❌ RLS is NOT enabled on profiles table';
    END IF;
END $$;

-- 5. Check if we have any users
DO $$
DECLARE
    user_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM profiles;
    
    IF user_count > 0 THEN
        RAISE NOTICE '✅ Found % users in profiles table', user_count;
    ELSE
        RAISE NOTICE '⚠️ No users found in profiles table';
    END IF;
END $$;

-- 6. Check RLS policies
DO $$
DECLARE
    policy_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO policy_count 
    FROM pg_policies 
    WHERE tablename = 'profiles';
    
    RAISE NOTICE '📋 Found % RLS policies on profiles table', policy_count;
END $$;

-- 7. Create a comprehensive test function
CREATE OR REPLACE FUNCTION diagnose_auth_issue()
RETURNS TEXT AS $$
DECLARE
    auth_schema_exists BOOLEAN;
    profiles_exists BOOLEAN;
    rls_enabled BOOLEAN;
    user_count INTEGER;
    policy_count INTEGER;
    result TEXT := '';
BEGIN
    -- Check auth schema
    SELECT EXISTS(SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth') INTO auth_schema_exists;
    
    -- Check profiles table
    SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') INTO profiles_exists;
    
    -- Check RLS
    SELECT row_security INTO rls_enabled 
    FROM pg_tables 
    WHERE schemaname = 'public' AND tablename = 'profiles';
    
    -- Count users
    SELECT COUNT(*) INTO user_count FROM profiles;
    
    -- Count policies
    SELECT COUNT(*) INTO policy_count 
    FROM pg_policies 
    WHERE tablename = 'profiles';
    
    -- Build result
    result := '🔍 AUTHENTICATION DIAGNOSIS:' || E'\n';
    result := result || '=====================================' || E'\n';
    result := result || 'Auth Schema: ' || CASE WHEN auth_schema_exists THEN '✅ EXISTS' ELSE '❌ MISSING' END || E'\n';
    result := result || 'Profiles Table: ' || CASE WHEN profiles_exists THEN '✅ EXISTS' ELSE '❌ MISSING' END || E'\n';
    result := result || 'RLS Enabled: ' || CASE WHEN rls_enabled THEN '✅ YES' ELSE '❌ NO' END || E'\n';
    result := result || 'User Count: ' || user_count || E'\n';
    result := result || 'Policy Count: ' || policy_count || E'\n';
    
    -- Provide recommendations
    result := result || E'\n' || '🚀 RECOMMENDATIONS:' || E'\n';
    result := result || '=====================================' || E'\n';
    
    IF NOT auth_schema_exists THEN
        result := result || '❌ CRITICAL: Auth schema missing - check Supabase setup' || E'\n';
    END IF;
    
    IF NOT profiles_exists THEN
        result := result || '❌ CRITICAL: Profiles table missing - run table creation scripts' || E'\n';
    END IF;
    
    IF NOT rls_enabled THEN
        result := result || '⚠️ WARNING: RLS not enabled on profiles - run RLS scripts' || E'\n';
    END IF;
    
    IF user_count = 0 THEN
        result := result || '⚠️ WARNING: No users found - create a test user' || E'\n';
    END IF;
    
    IF policy_count < 3 THEN
        result := result || '⚠️ WARNING: Insufficient RLS policies - run policy scripts' || E'\n';
    END IF;
    
    result := result || E'\n' || '📋 DASHBOARD SETTINGS TO VERIFY:' || E'\n';
    result := result || '=====================================' || E'\n';
    result := result || '1. Authentication → Settings:' || E'\n';
    result := result || '   ✅ Site URL: http://localhost:5173' || E'\n';
    result := result || '   ✅ Redirect URLs: http://localhost:5173/**' || E'\n';
    result := result || '   ✅ Enable email signups: ON' || E'\n';
    result := result || '   ✅ Enable email signins: ON' || E'\n';
    result := result || '   ❌ Enable email confirmations: OFF' || E'\n';
    result := result || '   ✅ Mailer autoconfirm: ON' || E'\n';
    result := result || E'\n';
    result := result || '2. Authentication → Providers → Email:' || E'\n';
    result := result || '   ✅ Enable signup: ON' || E'\n';
    result := result || '   ✅ Enable signin: ON' || E'\n';
    result := result || '   ❌ Enable confirmations: OFF' || E'\n';
    result := result || '   ✅ Mailer autoconfirm: ON' || E'\n';
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Create a function to test user creation
CREATE OR REPLACE FUNCTION test_user_creation()
RETURNS TEXT AS $$
DECLARE
    test_email TEXT := 'test@example.com';
    test_user_id UUID;
BEGIN
    -- Check if test user exists
    SELECT id INTO test_user_id FROM profiles WHERE email = test_email;
    
    IF test_user_id IS NOT NULL THEN
        RETURN 'Test user already exists: ' || test_user_id;
    ELSE
        RETURN 'No test user found. Create one via registration.';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Final instructions
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎯 TROUBLESHOOTING STEPS:';
    RAISE NOTICE '========================';
    RAISE NOTICE '';
    RAISE NOTICE '1. Run the diagnosis: SELECT diagnose_auth_issue();';
    RAISE NOTICE '2. Test user creation: SELECT test_user_creation();';
    RAISE NOTICE '';
    RAISE NOTICE '🚨 IF ERROR PERSISTS:';
    RAISE NOTICE '========================';
    RAISE NOTICE '1. Clear browser cache and cookies';
    RAISE NOTICE '2. Wait 5-10 minutes for Supabase settings to propagate';
    RAISE NOTICE '3. Try in incognito/private browser mode';
    RAISE NOTICE '4. Check Supabase Dashboard → Authentication → Settings';
    RAISE NOTICE '5. Verify "Enable email signins" is ON';
    RAISE NOTICE '6. Verify "Enable email confirmations" is OFF';
    RAISE NOTICE '7. Verify "Mailer autoconfirm" is ON';
    RAISE NOTICE '';
    RAISE NOTICE '🔄 ALTERNATIVE SOLUTION:';
    RAISE NOTICE '========================';
    RAISE NOTICE 'If settings are correct but error persists:';
    RAISE NOTICE '1. Go to Supabase Dashboard → Authentication → Settings';
    RAISE NOTICE '2. Toggle "Enable email signins" OFF, save, then ON, save';
    RAISE NOTICE '3. Toggle "Enable email confirmations" ON, save, then OFF, save';
    RAISE NOTICE '4. Wait 2-3 minutes and try again';
    RAISE NOTICE '';
END $$; 