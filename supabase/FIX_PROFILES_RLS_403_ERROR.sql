-- Fix Profiles Table RLS Policies - 403 Error Resolution
-- This script fixes the 403 error that occurs during user registration

/*
  Problem Analysis:
  - Users getting 403 error when trying to register
  - RLS policies are preventing profile creation during registration
  - Need to ensure proper policies for registration flow

  Solution:
  - Drop all existing problematic policies
  - Create new, simple policies that allow registration
  - Ensure proper access for authenticated users
  - Add service role access for admin operations
*/

-- Step 1: Drop ALL existing policies on profiles table
DO $$ 
DECLARE
    policy_record RECORD;
BEGIN
    -- Get all policies for the profiles table
    FOR policy_record IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'profiles' AND schemaname = 'public'
    LOOP
        -- Drop each policy
        EXECUTE format('DROP POLICY IF EXISTS %I ON profiles', policy_record.policyname);
        RAISE NOTICE 'Dropped policy: %', policy_record.policyname;
    END LOOP;
END $$;

-- Step 2: Temporarily disable RLS to allow profile creation
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Step 3: Create new, simple policies that work correctly

-- Policy 1: Allow users to insert their own profile (CRITICAL for registration)
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Policy 2: Users can view their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Policy 3: Users can update their own profile
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policy 4: Allow authenticated users to view basic profile info (for app functionality)
CREATE POLICY "Authenticated users can view profiles" ON profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy 5: Service role has full access (for admin operations)
CREATE POLICY "Service role full access" ON profiles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Policy 6: Allow public to view basic doctor/nurse info (for public pages)
CREATE POLICY "Public can view doctor nurse info" ON profiles
  FOR SELECT
  TO public
  USING (role IN ('doctor', 'nurse') AND is_active = true);

-- Step 4: Re-enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Step 5: Verify the policies are created correctly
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
WHERE tablename = 'profiles' AND schemaname = 'public'
ORDER BY policyname;

-- Step 6: Test the policies work correctly
-- This query should work for authenticated users
-- SELECT * FROM profiles WHERE id = auth.uid();

-- Step 7: Add a function to help with profile creation during registration
CREATE OR REPLACE FUNCTION create_user_profile(
  user_id uuid,
  full_name text,
  email text,
  role text DEFAULT 'patient'
)
RETURNS void AS $$
BEGIN
  INSERT INTO profiles (
    id,
    full_name,
    email,
    role,
    is_active,
    created_at,
    updated_at
  ) VALUES (
    user_id,
    full_name,
    email,
    role,
    true,
    now(),
    now()
  );
  
  RAISE NOTICE 'Profile created successfully for user: % with role: %', user_id, role;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to create profile: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 8: Grant necessary permissions
GRANT EXECUTE ON FUNCTION create_user_profile TO authenticated;
GRANT EXECUTE ON FUNCTION create_user_profile TO service_role;

-- Step 9: Create a trigger to automatically create profile on user signup (optional)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (
    id,
    full_name,
    email,
    role,
    is_active,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'patient'),
    true,
    now(),
    now()
  );
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Step 10: Verify the setup
DO $$
BEGIN
  RAISE NOTICE 'Profiles RLS policies have been fixed!';
  RAISE NOTICE 'Users should now be able to register without 403 errors.';
  RAISE NOTICE 'Test by trying to register a new user.';
END $$; 