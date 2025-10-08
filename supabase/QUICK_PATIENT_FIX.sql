-- Quick Fix: Ensure Nurses Can See All Patients for Messaging
-- Run this in Supabase SQL Editor

-- This script creates nurse requests for all patients if none exist
-- This ensures nurses can see patients in the message form

DO $$
DECLARE
    patient_count INTEGER;
    nurse_count INTEGER;
    selected_nurse_id UUID;
    patient_record RECORD;
BEGIN
    -- Count existing patients and nurses
    SELECT COUNT(*) INTO patient_count FROM profiles WHERE role = 'patient';
    SELECT COUNT(*) INTO nurse_count FROM profiles WHERE role = 'nurse';
    
    -- Get the first nurse
    SELECT id INTO selected_nurse_id FROM profiles WHERE role = 'nurse' LIMIT 1;
    
    RAISE NOTICE 'Found % patients and % nurses', patient_count, nurse_count;
    
    -- If we have patients and nurses, create nurse requests for all patients
    IF patient_count > 0 AND nurse_count > 0 AND selected_nurse_id IS NOT NULL THEN
        -- Create nurse requests for all patients
        FOR patient_record IN 
            SELECT id, full_name FROM profiles WHERE role = 'patient'
        LOOP
            -- Check if nurse request already exists for this patient
            IF NOT EXISTS (
                SELECT 1 FROM nurse_requests 
                WHERE patient_id = patient_record.id AND nurse_id = selected_nurse_id
            ) THEN
                INSERT INTO nurse_requests (
                    patient_id,
                    nurse_id,
                    request_type,
                    description,
                    address,
                    requested_date,
                    requested_time,
                    duration_hours,
                    priority,
                    status,
                    services,
                    special_instructions,
                    estimated_cost
                ) VALUES (
                    patient_record.id,
                    selected_nurse_id,
                    'General Care',
                    'Regular health monitoring for ' || patient_record.full_name,
                    'Patient Address',
                    CURRENT_DATE + INTERVAL '1 day',
                    '10:00:00',
                    2,
                    'normal',
                    'pending',
                    ARRAY['Health Check', 'General Care'],
                    'Regular monitoring visit',
                    100.00
                );
            END IF;
        END LOOP;
        
        RAISE NOTICE 'Created nurse requests for all patients';
    ELSE
        RAISE NOTICE 'No patients or nurses found. Please ensure you have both patients and nurses in the database.';
    END IF;
END $$;

-- Show the results
SELECT 
    'Nurse Requests Created' as status,
    COUNT(*) as total_requests
FROM nurse_requests;

SELECT 
    'Available Patients for Messaging' as info,
    COUNT(DISTINCT patient_id) as unique_patients
FROM nurse_requests; 