-- 🔐 TEST PASSWORD FUNCTIONS 🔐
-- Run this script to test the password update functionality
-- Run in Supabase SQL Editor

-- 1. Check if functions exist
SELECT 
  routine_name, 
  routine_type, 
  data_type 
FROM information_schema.routines 
WHERE routine_name IN ('update_password_timestamp', 'get_user_email');

-- 2. Check if profiles table has password_changed_at column
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'profiles' 
  AND column_name IN ('password_changed_at', 'updated_at');

-- 3. Check current user and their profile
SELECT 
  auth.uid() as current_user_id,
  p.id as profile_id,
  p.email,
  p.password_changed_at,
  p.updated_at
FROM profiles p
WHERE p.id = auth.uid();

-- 4. Test the get_user_email function (if you have a user ID)
-- Replace 'your-user-id' with an actual user ID
-- SELECT get_user_email('your-user-id');

-- 5. Test the update_password_timestamp function (if you have a user ID)
-- Replace 'your-user-id' with an actual user ID
-- SELECT update_password_timestamp('your-user-id');

-- 6. Check RLS policies on profiles table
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

-- 7. Verify the functions have proper permissions
SELECT 
  routine_name,
  routine_type,
  security_type
FROM information_schema.routines 
WHERE routine_name IN ('update_password_timestamp', 'get_user_email');
