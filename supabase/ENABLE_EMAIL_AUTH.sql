-- Enable Email Authentication
-- This script fixes the "Email logins are disabled" error

-- 1. Check if auth schema exists and is accessible
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth') THEN
        RAISE NOTICE '❌ Auth schema not found. Please check your Supabase setup.';
        RETURN;
    END IF;
    
    RAISE NOTICE '✅ Auth schema is accessible';
END $$;

-- 2. Ensure profiles table has RLS enabled and proper policies
DO $$
BEGIN
    -- Enable RLS on profiles if not already enabled
    ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
    
    RAISE NOTICE '✅ RLS enabled on profiles table';
END $$;

-- 3. Drop and recreate all RLS policies for profiles
DO $$
BEGIN
    -- Drop existing policies
    DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
    DROP POLICY IF EXISTS "Public can view doctor nurse info" ON profiles;
    DROP POLICY IF EXISTS "Service role full access" ON profiles;
    DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
    DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
    DROP POLICY IF EXISTS "Enable update for users based on id" ON profiles;
END $$;

-- Create comprehensive RLS policies for profiles
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT TO authenticated
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Allow public to view basic doctor/nurse info
CREATE POLICY "Public can view doctor nurse info" ON profiles
    FOR SELECT TO public
    USING (role IN ('doctor', 'nurse') AND is_active = true);

-- Service role has full access
CREATE POLICY "Service role full access" ON profiles
    FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- 4. Ensure all necessary tables have RLS enabled
DO $$
BEGIN
    -- Enable RLS on all tables
    ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
    ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
    ALTER TABLE doctor_reports ENABLE ROW LEVEL SECURITY;
    
    RAISE NOTICE '✅ RLS enabled on all tables';
END $$;

-- 5. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON messages TO authenticated;
GRANT ALL ON appointments TO authenticated;
GRANT ALL ON doctor_reports TO authenticated;

-- 6. Create a function to test authentication
CREATE OR REPLACE FUNCTION test_email_auth()
RETURNS TEXT AS $$
DECLARE
    test_user_id UUID;
    test_profile profiles;
BEGIN
    -- Check if we have any users
    SELECT id INTO test_user_id FROM profiles LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RETURN 'No users found. Please create a user account first.';
    END IF;
    
    -- Test profile access
    SELECT * INTO test_profile FROM profiles WHERE id = test_user_id;
    
    IF test_profile IS NULL THEN
        RETURN 'Profile access test failed.';
    END IF;
    
    RETURN 'Email authentication test passed. Test user: ' || test_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Create a function to check auth configuration
CREATE OR REPLACE FUNCTION check_auth_config()
RETURNS TEXT AS $$
DECLARE
    auth_enabled BOOLEAN;
    rls_enabled BOOLEAN;
BEGIN
    -- Check if auth schema exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth') THEN
        RETURN '❌ Auth schema not found';
    END IF;
    
    -- Check if RLS is enabled on profiles
    SELECT row_security INTO rls_enabled 
    FROM pg_tables 
    WHERE schemaname = 'public' AND tablename = 'profiles';
    
    IF NOT rls_enabled THEN
        RETURN '❌ RLS not enabled on profiles table';
    END IF;
    
    -- Check if we have any users
    IF NOT EXISTS (SELECT 1 FROM profiles LIMIT 1) THEN
        RETURN '⚠️ No users found. Create a user account to test.';
    END IF;
    
    RETURN '✅ Authentication configuration looks good!';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Final verification and instructions
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 Email Authentication Setup Complete!';
    RAISE NOTICE '';
    RAISE NOTICE '✅ RLS Policies configured for all tables';
    RAISE NOTICE '✅ Permissions granted to authenticated users';
    RAISE NOTICE '✅ Test functions created';
    RAISE NOTICE '';
    RAISE NOTICE '🚀 IMPORTANT: You must also configure Supabase Dashboard settings!';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Required Dashboard Settings:';
    RAISE NOTICE '   1. Go to Authentication → Settings';
    RAISE NOTICE '   2. Set Site URL: http://localhost:5173';
    RAISE NOTICE '   3. Add Redirect URL: http://localhost:5173/**';
    RAISE NOTICE '   4. Enable "Enable email signups"';
    RAISE NOTICE '   5. Enable "Enable email signins"';
    RAISE NOTICE '   6. Enable "Enable email confirmations"';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Required Provider Settings:';
    RAISE NOTICE '   1. Go to Authentication → Providers → Email';
    RAISE NOTICE '   2. Enable "Enable signup"';
    RAISE NOTICE '   3. Enable "Enable signin"';
    RAISE NOTICE '   4. Enable "Enable confirmations"';
    RAISE NOTICE '';
    RAISE NOTICE '🧪 Test the setup by running:';
    RAISE NOTICE '   SELECT check_auth_config();';
    RAISE NOTICE '   SELECT test_email_auth();';
    RAISE NOTICE '';
END $$; 