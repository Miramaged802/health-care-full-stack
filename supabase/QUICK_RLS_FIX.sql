-- =====================================================
-- QUICK RLS FIX FOR FULL_NAME ACCESS
-- =====================================================
-- This script quickly fixes the most common RLS issues
-- that prevent access to the full_name column

-- Step 1: Check current RLS status
SELECT 'Current RLS status:' as info;
SELECT 
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename IN ('profiles', 'schema_migrations');

-- Step 2: Temporarily disable RLS on profiles to test
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Step 3: Test if full_name is accessible without RLS
SELECT 'Testing access without RLS:' as info;
SELECT 
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name
FROM profiles;

-- Step 4: Create a simple, permissive RLS policy
-- Drop any existing restrictive policies
DROP POLICY IF EXISTS "profiles_select_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON profiles;
DROP POLICY IF EXISTS "profiles_delete_policy" ON profiles;

-- Create a simple SELECT policy that allows all authenticated users to read profiles
CREATE POLICY "profiles_select_policy" ON profiles
    FOR SELECT
    TO authenticated
    USING (true);

-- Create a simple INSERT policy
CREATE POLICY "profiles_insert_policy" ON profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id);

-- Create a simple UPDATE policy
CREATE POLICY "profiles_update_policy" ON profiles
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Create a simple DELETE policy
CREATE POLICY "profiles_delete_policy" ON profiles
    FOR DELETE
    TO authenticated
    USING (auth.uid() = id);

-- Step 5: Re-enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Step 6: Test access with new RLS policies
SELECT 'Testing access with new RLS policies:' as info;
SELECT 
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name
FROM profiles;

-- Step 7: Ensure schema_migrations doesn't have RLS issues
ALTER TABLE schema_migrations DISABLE ROW LEVEL SECURITY;

-- Step 8: Grant explicit permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT ON profiles TO anon;
GRANT SELECT ON schema_migrations TO authenticated;
GRANT SELECT ON schema_migrations TO anon;

-- Step 9: Final test
SELECT 'Final test - full_name should be accessible now:' as info;
SELECT 
    'Success' as status,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name
FROM profiles;
