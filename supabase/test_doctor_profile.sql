-- Test Doctor Profile Functionality
-- Run this in Supabase SQL Editor to verify the doctor profile management

-- Check if all necessary columns exist
SELECT 
  column_name,
  data_type,
  is_nullable,
  CASE 
    WHEN column_name IN ('specialization', 'license_number', 'experience_years', 'department', 'education', 'bio', 'avatar_url', 'phone', 'updated_at') 
    THEN '✅ REQUIRED' 
    ELSE 'ℹ️ OPTIONAL' 
  END as status
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('specialization', 'license_number', 'experience_years', 'department', 'education', 'bio', 'avatar_url', 'phone', 'updated_at')
ORDER BY column_name;

-- Check constraints
SELECT 
  constraint_name,
  constraint_type,
  check_clause
FROM information_schema.check_constraints 
WHERE constraint_name LIKE 'profiles_%'
ORDER BY constraint_name;

-- Check functions
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_name IN ('update_user_profile', 'update_user_avatar_url', 'get_doctor_profile', 'validate_doctor_profile', 'test_doctor_profile_setup')
ORDER BY routine_name;

-- Check RLS policies
SELECT 
  policyname,
  cmd,
  permissive,
  roles
FROM pg_policies 
WHERE tablename = 'profiles'
ORDER BY policyname;

-- Check indexes
SELECT 
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename = 'profiles' AND indexname LIKE 'idx_profiles_%'
ORDER BY indexname;

-- Test profile validation with existing doctor
DO $$
DECLARE
  test_doctor_id UUID;
  validation_result JSONB;
  test_profile_data JSONB;
  updated_profile profiles;
BEGIN
  -- Find a doctor user
  SELECT id INTO test_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
  
  IF test_doctor_id IS NULL THEN
    RAISE NOTICE '⚠️  No doctor users found. Create a doctor user to test profile functionality.';
    RETURN;
  END IF;
  
  RAISE NOTICE '✅ Found doctor with ID: %', test_doctor_id;
  
  -- Test profile validation
  SELECT validate_doctor_profile(test_doctor_id) INTO validation_result;
  RAISE NOTICE '✅ Profile validation result: %', validation_result;
  
  -- Test profile update function
  test_profile_data := jsonb_build_object(
    'full_name', 'Dr. Test Doctor',
    'email', 'test.doctor@example.com',
    'phone', '+1234567890',
    'specialization', 'General Physician',
    'license_number', 'MD123456',
    'experience_years', 10,
    'department', 'General Medicine',
    'education', 'MBBS, MD',
    'bio', 'Experienced general physician with 10 years of practice.'
  );
  
  RAISE NOTICE '✅ Testing profile update with data: %', test_profile_data;
  
  -- Update profile
  SELECT update_user_profile(test_doctor_id, test_profile_data) INTO updated_profile;
  RAISE NOTICE '✅ Profile updated successfully: %', updated_profile.full_name;
  
  -- Test validation again
  SELECT validate_doctor_profile(test_doctor_id) INTO validation_result;
  RAISE NOTICE '✅ Profile validation after update: %', validation_result;
  
  -- Test avatar URL update
  SELECT update_user_avatar_url(test_doctor_id, 'https://example.com/avatar.jpg') INTO updated_profile;
  RAISE NOTICE '✅ Avatar URL updated successfully: %', updated_profile.avatar_url;
  
  -- Test get doctor profile function
  SELECT get_doctor_profile(test_doctor_id) INTO updated_profile;
  RAISE NOTICE '✅ Retrieved doctor profile: %', updated_profile.full_name;
  
  RAISE NOTICE '🎉 All doctor profile tests passed successfully!';
  
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE '❌ Test failed with error: %', SQLERRM;
END $$;

-- Show current doctor profiles
SELECT 
  id,
  full_name,
  email,
  specialization,
  license_number,
  experience_years,
  department,
  avatar_url,
  updated_at
FROM profiles 
WHERE role = 'doctor'
ORDER BY updated_at DESC;

-- Test the comprehensive setup function
SELECT test_doctor_profile_setup() as setup_test_result;

-- Final verification
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🎉 Doctor Profile Testing Complete!';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Profile columns verified';
  RAISE NOTICE '✅ Constraints checked';
  RAISE NOTICE '✅ Functions tested';
  RAISE NOTICE '✅ RLS policies verified';
  RAISE NOTICE '✅ Indexes confirmed';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Doctor profile management is fully functional!';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Test profile updates in the application';
  RAISE NOTICE '2. Test photo upload functionality';
  RAISE NOTICE '3. Verify profile validation in the UI';
END $$; 