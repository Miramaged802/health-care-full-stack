-- 🔐 PASSWORD UPDATE FUNCTIONS 🔐
-- These functions provide support for password updates
-- Run this in Supabase SQL Editor

-- Simple function to update password timestamp
CREATE OR REPLACE FUNCTION update_password_timestamp(
  user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update the password_changed_at timestamp
  UPDATE profiles 
  SET 
    password_changed_at = NOW(),
    updated_at = NOW()
  WHERE id = user_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Timestamp update failed: %', SQLERRM;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_password_timestamp(UUID) TO authenticated;

-- Function to verify user exists and get email
CREATE OR REPLACE FUNCTION get_user_email(
  user_id UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_email TEXT;
BEGIN
  -- Get user email from profiles table
  SELECT email INTO user_email
  FROM profiles
  WHERE id = user_id;
  
  IF user_email IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  RETURN user_email;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to get user email: %', SQLERRM;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_user_email(UUID) TO authenticated;

-- Verify the functions exist
SELECT 
  routine_name, 
  routine_type, 
  data_type 
FROM information_schema.routines 
WHERE routine_name IN ('update_password_timestamp', 'get_user_email');

-- Test the timestamp function (optional)
-- SELECT update_password_timestamp('your-user-id');

-- Test the email function (optional)
-- SELECT get_user_email('your-user-id');
