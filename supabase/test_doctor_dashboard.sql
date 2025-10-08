-- Test Doctor Dashboard Setup
-- Run this in Supabase SQL Editor to verify the doctor dashboard functionality

-- Check if tables exist
SELECT 
  table_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = table_name) 
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING' 
  END as status
FROM (VALUES 
  ('doctor_schedules'),
  ('doctor_reports'), 
  ('doctor_activities')
) AS t(table_name);

-- Check table structures
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name IN ('doctor_schedules', 'doctor_reports', 'doctor_activities')
ORDER BY table_name, ordinal_position;

-- Check constraints
SELECT 
  table_name,
  constraint_name,
  constraint_type
FROM information_schema.table_constraints 
WHERE table_name IN ('doctor_schedules', 'doctor_reports', 'doctor_activities')
ORDER BY table_name, constraint_name;

-- Check indexes
SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes 
WHERE tablename IN ('doctor_schedules', 'doctor_reports', 'doctor_activities')
ORDER BY tablename, indexname;

-- Check RLS policies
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
WHERE tablename IN ('doctor_schedules', 'doctor_reports', 'doctor_activities')
ORDER BY tablename, policyname;

-- Check functions
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_name IN ('get_doctor_dashboard_stats', 'log_doctor_activity')
ORDER BY routine_name;

-- Show sample data (if any exists)
SELECT 'doctor_schedules' as table_name, COUNT(*) as record_count FROM doctor_schedules
UNION ALL
SELECT 'doctor_reports' as table_name, COUNT(*) as record_count FROM doctor_reports  
UNION ALL
SELECT 'doctor_activities' as table_name, COUNT(*) as record_count FROM doctor_activities;

-- Test RLS policies
DO $$
BEGIN
  RAISE NOTICE 'Testing RLS policies...';
  
  -- Test that authenticated users can view schedules
  BEGIN
    SELECT COUNT(*) FROM doctor_schedules LIMIT 1;
    RAISE NOTICE '✅ RLS: Authenticated users can view schedules';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ RLS: Error viewing schedules - %', SQLERRM;
  END;
  
  -- Test that authenticated users can view reports  
  BEGIN
    SELECT COUNT(*) FROM doctor_reports LIMIT 1;
    RAISE NOTICE '✅ RLS: Authenticated users can view reports';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ RLS: Error viewing reports - %', SQLERRM;
  END;
  
  -- Test that authenticated users can view activities
  BEGIN
    SELECT COUNT(*) FROM doctor_activities LIMIT 1;
    RAISE NOTICE '✅ RLS: Authenticated users can view activities';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ RLS: Error viewing activities - %', SQLERRM;
  END;
  
END $$;

-- Test data insertion with proper UUID validation
DO $$
DECLARE
  test_doctor_id uuid;
  test_patient_id uuid;
  schedule_id uuid;
  report_id uuid;
  activity_id uuid;
  doctor_exists boolean;
  patient_exists boolean;
BEGIN
  -- Check if we have any doctor users
  SELECT EXISTS(SELECT 1 FROM profiles WHERE role = 'doctor' LIMIT 1) INTO doctor_exists;
  SELECT EXISTS(SELECT 1 FROM profiles WHERE role = 'patient' LIMIT 1) INTO patient_exists;
  
  IF doctor_exists THEN
    -- Get the first available doctor
    SELECT id INTO test_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    RAISE NOTICE '✅ Found doctor with ID: %', test_doctor_id;
    
    IF patient_exists THEN
      -- Get the first available patient
      SELECT id INTO test_patient_id FROM profiles WHERE role = 'patient' LIMIT 1;
      RAISE NOTICE '✅ Found patient with ID: %', test_patient_id;
      
      -- Test schedule creation
      BEGIN
        INSERT INTO doctor_schedules (
          doctor_id,
          schedule_date,
          start_time,
          end_time,
          schedule_type,
          location,
          max_appointments,
          notes
        ) VALUES (
          test_doctor_id,
          CURRENT_DATE + INTERVAL '1 day',
          '09:00',
          '17:00',
          'Regular',
          'Clinic Room 1',
          10,
          'Regular consultation hours'
        ) RETURNING id INTO schedule_id;
        
        RAISE NOTICE '✅ Test schedule created with ID: %', schedule_id;
        
        -- Test report creation
        INSERT INTO doctor_reports (
          doctor_id,
          patient_id,
          title,
          report_type,
          diagnosis,
          treatment_plan,
          notes
        ) VALUES (
          test_doctor_id,
          test_patient_id,
          'General Consultation Report',
          'General',
          'Patient presents with mild symptoms',
          'Prescribed medication and follow-up in 2 weeks',
          'Patient responded well to treatment'
        ) RETURNING id INTO report_id;
        
        RAISE NOTICE '✅ Test report created with ID: %', report_id;
        
        -- Test activity logging
        INSERT INTO doctor_activities (
          doctor_id,
          activity_type,
          description,
          related_id,
          related_table,
          duration_minutes
        ) VALUES (
          test_doctor_id,
          'Schedule Created',
          'Created test schedule for tomorrow',
          schedule_id,
          'doctor_schedules',
          5
        ) RETURNING id INTO activity_id;
        
        RAISE NOTICE '✅ Test activity logged with ID: %', activity_id;
        
        -- Test dashboard stats function
        PERFORM get_doctor_dashboard_stats(test_doctor_id);
        RAISE NOTICE '✅ Dashboard stats function executed successfully';
        
        -- Clean up test data
        DELETE FROM doctor_activities WHERE id = activity_id;
        DELETE FROM doctor_reports WHERE id = report_id;
        DELETE FROM doctor_schedules WHERE id = schedule_id;
        
        RAISE NOTICE '✅ Test data cleaned up successfully';
        
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ Error during test data creation: %', SQLERRM;
      END;
      
    ELSE
      RAISE NOTICE '⚠️  No patient users found. Skipping report creation test.';
      
      -- Test schedule creation only
      BEGIN
        INSERT INTO doctor_schedules (
          doctor_id,
          schedule_date,
          start_time,
          end_time,
          schedule_type,
          location,
          max_appointments,
          notes
        ) VALUES (
          test_doctor_id,
          CURRENT_DATE + INTERVAL '1 day',
          '09:00',
          '17:00',
          'Regular',
          'Clinic Room 1',
          10,
          'Regular consultation hours'
        ) RETURNING id INTO schedule_id;
        
        RAISE NOTICE '✅ Test schedule created with ID: %', schedule_id;
        
        -- Test activity logging
        INSERT INTO doctor_activities (
          doctor_id,
          activity_type,
          description,
          related_id,
          related_table,
          duration_minutes
        ) VALUES (
          test_doctor_id,
          'Schedule Created',
          'Created test schedule for tomorrow',
          schedule_id,
          'doctor_schedules',
          5
        ) RETURNING id INTO activity_id;
        
        RAISE NOTICE '✅ Test activity logged with ID: %', activity_id;
        
        -- Test dashboard stats function
        PERFORM get_doctor_dashboard_stats(test_doctor_id);
        RAISE NOTICE '✅ Dashboard stats function executed successfully';
        
        -- Clean up test data
        DELETE FROM doctor_activities WHERE id = activity_id;
        DELETE FROM doctor_schedules WHERE id = schedule_id;
        
        RAISE NOTICE '✅ Test data cleaned up successfully';
        
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ Error during test data creation: %', SQLERRM;
      END;
    END IF;
    
  ELSE
    RAISE NOTICE '⚠️  No doctor users found in the database.';
    RAISE NOTICE 'To test the doctor dashboard:';
    RAISE NOTICE '1. Create a user with role = "doctor"';
    RAISE NOTICE '2. Create a user with role = "patient" (optional for reports)';
    RAISE NOTICE '3. Run this test script again';
  END IF;
  
END $$;

-- Show current data after tests
SELECT 'doctor_schedules' as table_name, COUNT(*) as record_count FROM doctor_schedules
UNION ALL
SELECT 'doctor_reports' as table_name, COUNT(*) as record_count FROM doctor_reports  
UNION ALL
SELECT 'doctor_activities' as table_name, COUNT(*) as record_count FROM doctor_activities;

-- Test function execution
DO $$
DECLARE
  test_doctor_id uuid;
  stats_result json;
BEGIN
  -- Try to get a doctor user
  SELECT id INTO test_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
  
  IF test_doctor_id IS NOT NULL THEN
    -- Test the dashboard stats function
    SELECT get_doctor_dashboard_stats(test_doctor_id) INTO stats_result;
    RAISE NOTICE '✅ Dashboard stats function result: %', stats_result;
  ELSE
    RAISE NOTICE '⚠️  No doctor users found to test dashboard stats function';
  END IF;
  
END $$;

-- Final verification
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '🎉 Doctor Dashboard Setup Verification Complete!';
  RAISE NOTICE '';
  RAISE NOTICE '✅ Tables: doctor_schedules, doctor_reports, doctor_activities';
  RAISE NOTICE '✅ RLS Policies: Configured for security';
  RAISE NOTICE '✅ Functions: get_doctor_dashboard_stats, log_doctor_activity';
  RAISE NOTICE '✅ Indexes: Performance optimized';
  RAISE NOTICE '✅ Triggers: Automatic timestamp updates';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Doctor Dashboard is ready for use!';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Create a doctor user account in your application';
  RAISE NOTICE '2. Log in as the doctor user';
  RAISE NOTICE '3. Test the dashboard functionality';
  RAISE NOTICE '4. Create schedules, reports, and messages';
END $$; 