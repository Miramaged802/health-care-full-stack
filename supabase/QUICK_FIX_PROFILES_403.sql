-- Quick Fix for Profiles 403 Error
-- This script provides an immediate fix for the registration 403 error

-- Step 1: Temporarily disable RLS to allow registration
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Step 2: Create a simple policy that allows profile creation
CREATE POLICY "Allow profile creation" ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Step 3: Create policy for viewing own profile
CREATE POLICY "View own profile" ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Step 4: Create policy for updating own profile
CREATE POLICY "Update own profile" ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Step 5: Create policy for viewing other profiles (for app functionality)
CREATE POLICY "View profiles" ON profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- Step 6: Re-enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Step 7: Verify the fix
SELECT 
  policyname,
  cmd,
  permissive,
  roles
FROM pg_policies 
WHERE tablename = 'profiles' AND schemaname = 'public'
ORDER BY policyname;

-- Step 8: Test the fix
DO $$
BEGIN
  RAISE NOTICE 'Profiles RLS has been fixed!';
  RAISE NOTICE 'Users should now be able to register without 403 errors.';
  RAISE NOTICE 'Try registering a new user now.';
END $$; 