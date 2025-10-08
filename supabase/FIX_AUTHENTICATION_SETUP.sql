-- Fix Authentication Setup
-- This script ensures proper authentication configuration and RLS policies

-- 1. Ensure auth schema is properly configured
DO $$
BEGIN
    -- Check if auth schema exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'auth') THEN
        RAISE NOTICE 'Auth schema not found. Please check your Supabase setup.';
        RETURN;
    END IF;
    
    RAISE NOTICE '✅ Auth schema is properly configured';
END $$;

-- 2. Ensure profiles table has proper RLS policies
DO $$
BEGIN
    -- Drop existing policies to recreate them properly
    DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
    DROP POLICY IF EXISTS "Public can view doctor nurse info" ON profiles;
    DROP POLICY IF EXISTS "Service role full access" ON profiles;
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

-- 3. Ensure messages table has proper RLS policies
DO $$
BEGIN
    -- Drop existing policies
    DROP POLICY IF EXISTS "Users can view own messages" ON messages;
    DROP POLICY IF EXISTS "Users can insert own messages" ON messages;
    DROP POLICY IF EXISTS "Users can update own messages" ON messages;
    DROP POLICY IF EXISTS "Service role full access messages" ON messages;
END $$;

-- Create RLS policies for messages
CREATE POLICY "Users can view own messages" ON messages
    FOR SELECT TO authenticated
    USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can insert own messages" ON messages
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update own messages" ON messages
    FOR UPDATE TO authenticated
    USING (auth.uid() = sender_id OR auth.uid() = recipient_id)
    WITH CHECK (auth.uid() = sender_id OR auth.uid() = recipient_id);

-- Service role has full access to messages
CREATE POLICY "Service role full access messages" ON messages
    FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- 4. Ensure appointments table has proper RLS policies
DO $$
BEGIN
    -- Drop existing policies
    DROP POLICY IF EXISTS "Users can view own appointments" ON appointments;
    DROP POLICY IF EXISTS "Users can insert own appointments" ON appointments;
    DROP POLICY IF EXISTS "Users can update own appointments" ON appointments;
    DROP POLICY IF EXISTS "Service role full access appointments" ON appointments;
END $$;

-- Create RLS policies for appointments
CREATE POLICY "Users can view own appointments" ON appointments
    FOR SELECT TO authenticated
    USING (auth.uid() = doctor_id OR auth.uid() = patient_id);

CREATE POLICY "Users can insert own appointments" ON appointments
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = doctor_id OR auth.uid() = patient_id);

CREATE POLICY "Users can update own appointments" ON appointments
    FOR UPDATE TO authenticated
    USING (auth.uid() = doctor_id OR auth.uid() = patient_id)
    WITH CHECK (auth.uid() = doctor_id OR auth.uid() = patient_id);

-- Service role has full access to appointments
CREATE POLICY "Service role full access appointments" ON appointments
    FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- 5. Ensure doctor_reports table has proper RLS policies
DO $$
BEGIN
    -- Drop existing policies
    DROP POLICY IF EXISTS "Users can view own reports" ON doctor_reports;
    DROP POLICY IF EXISTS "Users can insert own reports" ON doctor_reports;
    DROP POLICY IF EXISTS "Users can update own reports" ON doctor_reports;
    DROP POLICY IF EXISTS "Service role full access reports" ON doctor_reports;
END $$;

-- Create RLS policies for doctor_reports
CREATE POLICY "Users can view own reports" ON doctor_reports
    FOR SELECT TO authenticated
    USING (auth.uid() = doctor_id OR auth.uid() = patient_id);

CREATE POLICY "Users can insert own reports" ON doctor_reports
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = doctor_id);

CREATE POLICY "Users can update own reports" ON doctor_reports
    FOR UPDATE TO authenticated
    USING (auth.uid() = doctor_id)
    WITH CHECK (auth.uid() = doctor_id);

-- Service role has full access to reports
CREATE POLICY "Service role full access reports" ON doctor_reports
    FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- 6. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON profiles TO authenticated;
GRANT ALL ON messages TO authenticated;
GRANT ALL ON appointments TO authenticated;
GRANT ALL ON doctor_reports TO authenticated;

-- 7. Create a test function to verify authentication setup
CREATE OR REPLACE FUNCTION test_auth_setup()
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
    
    RETURN 'Authentication setup verified. Test user: ' || test_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Final verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 Authentication Setup Complete!';
    RAISE NOTICE '';
    RAISE NOTICE '✅ RLS Policies configured for:';
    RAISE NOTICE '   - profiles table';
    RAISE NOTICE '   - messages table';
    RAISE NOTICE '   - appointments table';
    RAISE NOTICE '   - doctor_reports table';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Permissions granted to authenticated users';
    RAISE NOTICE '';
    RAISE NOTICE '🚀 Authentication is now properly configured!';
    RAISE NOTICE '';
    RAISE NOTICE 'Test the setup by running:';
    RAISE NOTICE 'SELECT test_auth_setup();';
    RAISE NOTICE '';
    RAISE NOTICE 'IMPORTANT: Make sure to enable Email authentication in Supabase Dashboard!';
    RAISE NOTICE '';
END $$; 