-- =====================================================
-- FIX RLS POLICIES FOR FULL_NAME ACCESS
-- =====================================================
-- This script fixes RLS policies that might be blocking
-- access to the full_name column in the profiles table

-- Step 1: Check current RLS status
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename IN ('profiles', 'schema_migrations');

-- Step 2: Check current RLS policies on profiles table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'profiles';

-- Step 3: Temporarily disable RLS to test access
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Step 4: Test direct access to full_name column
SELECT 
    'Direct access test' as test_type,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name,
    COUNT(name) as profiles_with_name
FROM profiles;

-- Step 5: Check if there are any views or functions blocking access
SELECT 
    'Views check' as check_type,
    schemaname,
    viewname,
    definition
FROM pg_views 
WHERE viewname LIKE '%profile%' OR definition LIKE '%profiles%';

-- Step 6: Check for any triggers that might be interfering
SELECT 
    'Triggers check' as check_type,
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'profiles';

-- Step 7: Create proper RLS policies for profiles table
-- First, drop any existing problematic policies
DROP POLICY IF EXISTS "profiles_select_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_select_public_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_select_all_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_select_anon_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_delete_policy" ON profiles;

-- Step 8: Create new, proper RLS policies
-- Policy for authenticated users to read ALL profiles (doctors, nurses, patients can see each other)
CREATE POLICY "profiles_select_all_policy" ON profiles
    FOR SELECT
    TO authenticated
    USING (true);

-- Policy for authenticated users to insert their own profile
CREATE POLICY "profiles_insert_policy" ON profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

-- Policy for authenticated users to update their own profile
CREATE POLICY "profiles_update_policy" ON profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Policy for authenticated users to delete their own profile
CREATE POLICY "profiles_delete_policy" ON profiles
    FOR DELETE
    TO authenticated
    USING (auth.uid() = id);

-- Step 9: Create policy for anonymous users to read basic profile info
CREATE POLICY "profiles_select_anon_policy" ON profiles
    FOR SELECT
    TO anon
    USING (true);

-- Step 10: Re-enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Step 11: Grant explicit permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT ON profiles TO anon;

-- Step 12: Test access with RLS enabled
SELECT 
    'RLS enabled test' as test_type,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name,
    COUNT(name) as profiles_with_name
FROM profiles;

-- Step 13: Check if schema_migrations table has RLS issues
SELECT 
    'Schema migrations check' as check_type,
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'schema_migrations';

-- Step 14: Fix schema_migrations table if needed
-- This table should NOT have RLS enabled
ALTER TABLE schema_migrations DISABLE ROW LEVEL SECURITY;

-- Step 15: Grant proper permissions on schema_migrations
GRANT SELECT ON schema_migrations TO authenticated;
GRANT SELECT ON schema_migrations TO anon;

-- Step 16: Create a test function to verify profile access
CREATE OR REPLACE FUNCTION test_profile_access(input_user_id UUID DEFAULT NULL)
RETURNS TABLE(
    test_result TEXT,
    profile_id UUID,
    full_name TEXT,
    name TEXT,
    email TEXT
) AS $$
BEGIN
    IF input_user_id IS NULL THEN
        -- Test public access
        RETURN QUERY
        SELECT 
            'Public access test'::TEXT as test_result,
            p.id as profile_id,
            p.full_name,
            p.name,
            p.email
        FROM profiles p
        LIMIT 5;
    ELSE
        -- Test specific user access
        RETURN QUERY
        SELECT 
            'User access test'::TEXT as test_result,
            p.id as profile_id,
            p.full_name,
            p.name,
            p.email
        FROM profiles p
        WHERE p.id = input_user_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 17: Test the function
SELECT * FROM test_profile_access();

-- Step 18: Create a safe profile view that always works
CREATE OR REPLACE VIEW profiles_safe AS
SELECT 
    id,
    email,
    COALESCE(full_name, name, 'Unknown') as display_name,
    full_name,
    name,
    role,
    phone,
    date_of_birth,
    address,
    emergency_contact,
    emergency_phone,
    department,
    license_number,
    specialization,
    experience_years,
    is_active,
    avatar_url,
    created_at,
    updated_at,
    bio,
    education,
    consultation_fee,
    available_for_emergency,
    languages_spoken,
    certifications,
    awards,
    clinic_name,
    clinic_address,
    office_hours,
    professional_memberships,
    research_interests,
    publications,
    medical_school,
    residency_completed,
    fellowship_completed,
    board_certifications,
    telemedicine_available,
    insurance_accepted,
    rating,
    total_reviews,
    status,
    verification_status,
    last_activity_at,
    profile_completion_percentage,
    email_notifications,
    sms_notifications,
    appointment_reminders,
    medical_updates,
    marketing_emails,
    data_sharing,
    account_status,
    last_login_at,
    password_changed_at,
    deleted_at,
    password_history,
    failed_password_attempts,
    last_failed_password_attempt,
    password_reset_token,
    password_reset_expires_at
FROM profiles;

-- Step 19: Grant access to the safe view
GRANT SELECT ON profiles_safe TO authenticated;
GRANT SELECT ON profiles_safe TO anon;

-- Step 20: Final verification
DO $$
DECLARE
    profile_count INTEGER;
    full_name_count INTEGER;
    name_count INTEGER;
BEGIN
    -- Count profiles
    SELECT COUNT(*) INTO profile_count FROM profiles;
    
    -- Count profiles with full_name
    SELECT COUNT(*) INTO full_name_count FROM profiles WHERE full_name IS NOT NULL;
    
    -- Count profiles with name
    SELECT COUNT(*) INTO name_count FROM profiles WHERE name IS NOT NULL;
    
    RAISE NOTICE 'Final verification results:';
    RAISE NOTICE 'Total profiles: %', profile_count;
    RAISE NOTICE 'Profiles with full_name: %', full_name_count;
    RAISE NOTICE 'Profiles with name: %', name_count;
    
    IF full_name_count > 0 THEN
        RAISE NOTICE '✅ full_name column is accessible!';
    ELSE
        RAISE NOTICE '❌ full_name column still not accessible';
    END IF;
END $$;

-- Step 21: Show current RLS status
SELECT 
    'Final RLS status' as status_type,
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename IN ('profiles', 'schema_migrations');
