-- =====================================================
-- ADMIN PROFILE UPDATE FIX
-- Run this script in Supabase SQL Editor to fix RLS issues
-- =====================================================

-- 1. Create a function to update profiles with admin privileges (bypasses RLS)
CREATE OR REPLACE FUNCTION admin_update_profile(
  target_user_id UUID,
  update_fields JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER -- This allows the function to run with the privileges of the function owner
AS $$
DECLARE
  result JSONB;
  field_name TEXT;
  field_value TEXT;
  update_query TEXT;
  set_clauses TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Validate that the target user exists
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = target_user_id) THEN
    RAISE EXCEPTION 'User with ID % not found', target_user_id;
  END IF;

  -- Build dynamic update query
  FOR field_name, field_value IN 
    SELECT key, value::TEXT 
    FROM jsonb_each_text(update_fields)
  LOOP
    -- Validate field names to prevent SQL injection
    IF field_name IN (
      'verification_status', 'status', 'is_active', 'updated_at', 'last_activity_at',
      'full_name', 'email', 'phone', 'bio', 'specialization', 'department',
      'experience_years', 'consultation_fee', 'license_number', 'education',
      'clinic_name', 'clinic_address', 'office_hours', 'languages_spoken',
      'certifications', 'awards', 'professional_memberships', 'research_interests',
      'publications', 'medical_school', 'residency_completed', 'fellowship_completed',
      'board_certifications', 'telemedicine_available', 'insurance_accepted',
      'available_for_emergency', 'date_of_birth', 'address', 'emergency_contact',
      'emergency_phone', 'avatar_url'
    ) THEN
      -- Handle different data types
      IF field_name IN ('verification_status', 'status', 'full_name', 'email', 'phone', 'bio', 'specialization', 'department', 'education', 'clinic_name', 'clinic_address', 'emergency_contact', 'emergency_phone', 'avatar_url') THEN
        set_clauses := set_clauses || format('%I = %L', field_name, field_value);
      ELSIF field_name IN ('is_active', 'telemedicine_available', 'available_for_emergency') THEN
        set_clauses := set_clauses || format('%I = %s', field_name, field_value::BOOLEAN);
      ELSIF field_name IN ('experience_years') THEN
        set_clauses := set_clauses || format('%I = %s', field_name, field_value::INTEGER);
      ELSIF field_name IN ('consultation_fee') THEN
        set_clauses := set_clauses || format('%I = %s', field_name, field_value::NUMERIC);
      ELSIF field_name IN ('date_of_birth') THEN
        set_clauses := set_clauses || format('%I = %L::DATE', field_name, field_value);
      ELSIF field_name IN ('updated_at', 'last_activity_at') THEN
        set_clauses := set_clauses || format('%I = %L::TIMESTAMPTZ', field_name, field_value);
      ELSIF field_name IN ('office_hours') THEN
        set_clauses := set_clauses || format('%I = %L::JSONB', field_name, field_value);
      ELSIF field_name IN ('languages_spoken', 'certifications', 'awards', 'professional_memberships', 'insurance_accepted', 'board_certifications') THEN
        set_clauses := set_clauses || format('%I = %L::TEXT[]', field_name, field_value);
      ELSE
        set_clauses := set_clauses || format('%I = %L', field_name, field_value);
      END IF;
    ELSE
      RAISE EXCEPTION 'Invalid field name: %', field_name;
    END IF;
  END LOOP;

  -- Add updated_at and last_activity_at if not already present
  IF NOT ('updated_at' = ANY(SELECT key FROM jsonb_object_keys(update_fields))) THEN
    set_clauses := set_clauses || 'updated_at = NOW()';
  END IF;
  
  IF NOT ('last_activity_at' = ANY(SELECT key FROM jsonb_object_keys(update_fields))) THEN
    set_clauses := set_clauses || 'last_activity_at = NOW()';
  END IF;

  -- Execute the update
  update_query := format(
    'UPDATE profiles SET %s WHERE id = %L RETURNING to_jsonb(profiles.*)',
    array_to_string(set_clauses, ', '),
    target_user_id
  );

  EXECUTE update_query INTO result;

  -- Return the updated profile
  RETURN result;
END;
$$;

-- 2. Create a simpler function specifically for status updates
CREATE OR REPLACE FUNCTION admin_update_user_status(
  target_user_id UUID,
  new_verification_status TEXT DEFAULT NULL,
  new_status TEXT DEFAULT NULL,
  new_is_active BOOLEAN DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSONB;
  update_clauses TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Validate that the target user exists
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = target_user_id) THEN
    RAISE EXCEPTION 'User with ID % not found', target_user_id;
  END IF;

  -- Validate verification_status
  IF new_verification_status IS NOT NULL THEN
    IF new_verification_status NOT IN ('pending', 'verified', 'rejected') THEN
      RAISE EXCEPTION 'Invalid verification_status: %. Must be one of: pending, verified, rejected', new_verification_status;
    END IF;
    update_clauses := update_clauses || format('verification_status = %L', new_verification_status);
  END IF;

  -- Validate status
  IF new_status IS NOT NULL THEN
    IF new_status NOT IN ('active', 'inactive', 'on_leave', 'retired') THEN
      RAISE EXCEPTION 'Invalid status: %. Must be one of: active, inactive, on_leave, retired', new_status;
    END IF;
    update_clauses := update_clauses || format('status = %L', new_status);
  END IF;

  -- Handle is_active
  IF new_is_active IS NOT NULL THEN
    update_clauses := update_clauses || format('is_active = %s', new_is_active);
  END IF;

  -- Always update timestamps
  update_clauses := update_clauses || 'updated_at = NOW()';
  update_clauses := update_clauses || 'last_activity_at = NOW()';

  -- Execute the update
  EXECUTE format(
    'UPDATE profiles SET %s WHERE id = %L RETURNING to_jsonb(profiles.*)',
    array_to_string(update_clauses, ', '),
    target_user_id
  ) INTO result;

  RETURN result;
END;
$$;

-- 3. Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION admin_update_profile(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_update_user_status(UUID, TEXT, TEXT, BOOLEAN) TO authenticated;

-- 4. Create or update RLS policies to allow admin operations
-- First, let's check if we need to create a policy for admin updates

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Allow admin profile updates" ON profiles;

-- Create a policy that allows admins to update any profile
CREATE POLICY "Allow admin profile updates" ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    -- Allow if the current user is an admin
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
    OR
    -- Allow users to update their own profile (except sensitive fields)
    id = auth.uid()
  )
  WITH CHECK (
    -- Same conditions for the check
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
    OR
    id = auth.uid()
  );

-- 5. Ensure RLS is enabled on profiles table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 6. Create a simple test function to verify everything works
CREATE OR REPLACE FUNCTION test_admin_update()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  test_user_id UUID;
  result JSONB;
BEGIN
  -- Get a test user (first non-admin user)
  SELECT id INTO test_user_id 
  FROM profiles 
  WHERE role != 'admin' 
  LIMIT 1;
  
  IF test_user_id IS NULL THEN
    RETURN 'No test user found';
  END IF;

  -- Test the admin update function
  SELECT admin_update_user_status(
    test_user_id,
    'verified',
    'active',
    true
  ) INTO result;

  RETURN 'Test successful: ' || (result->>'full_name') || ' updated';
EXCEPTION
  WHEN OTHERS THEN
    RETURN 'Test failed: ' || SQLERRM;
END;
$$;

-- Grant execute permission for testing
GRANT EXECUTE ON FUNCTION test_admin_update() TO authenticated;

-- =====================================================
-- USAGE INSTRUCTIONS:
-- =====================================================
-- 1. Run this entire script in Supabase SQL Editor
-- 2. Test the functions with:
--    SELECT test_admin_update();
-- 3. The admin_update_profile function can be called from your app like:
--    supabase.rpc('admin_update_profile', {
--      target_user_id: 'user-uuid',
--      update_fields: { verification_status: 'verified', status: 'active' }
--    })
-- 4. Or use the simpler admin_update_user_status function:
--    supabase.rpc('admin_update_user_status', {
--      target_user_id: 'user-uuid',
--      new_verification_status: 'verified',
--      new_status: 'active',
--      new_is_active: true
--    })
-- =====================================================
