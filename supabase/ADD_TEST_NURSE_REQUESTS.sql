-- Add Test Nurse Requests for Message Testing
-- Run this in Supabase SQL Editor to create test data

-- First, let's get some existing patients and nurses
DO $$
DECLARE
    patient1_id UUID;
    patient2_id UUID;
    patient3_id UUID;
    nurse1_id UUID;
    nurse2_id UUID;
BEGIN
    -- Get first 3 patients
    SELECT id INTO patient1_id FROM profiles WHERE role = 'patient' LIMIT 1;
    SELECT id INTO patient2_id FROM profiles WHERE role = 'patient' OFFSET 1 LIMIT 1;
    SELECT id INTO patient3_id FROM profiles WHERE role = 'patient' OFFSET 2 LIMIT 1;
    
    -- Get first 2 nurses
    SELECT id INTO nurse1_id FROM profiles WHERE role = 'nurse' LIMIT 1;
    SELECT id INTO nurse2_id FROM profiles WHERE role = 'nurse' OFFSET 1 LIMIT 1;
    
    -- Create nurse requests if we have patients and nurses
    IF patient1_id IS NOT NULL AND nurse1_id IS NOT NULL THEN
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
        ) VALUES 
        (
            patient1_id, 
            nurse1_id, 
            'Home Care', 
            'Regular health check and medication administration', 
            '123 Main Street, City Center', 
            CURRENT_DATE + INTERVAL '1 day', 
            '09:00:00', 
            2, 
            'normal', 
            'pending', 
            ARRAY['Health Check', 'Medication Administration'], 
            'Patient prefers morning visits', 
            150.00
        ),
        (
            patient2_id, 
            nurse1_id, 
            'Emergency Care', 
            'Post-surgery wound care and monitoring', 
            '456 Oak Avenue, Downtown', 
            CURRENT_DATE, 
            '14:00:00', 
            3, 
            'high', 
            'approved', 
            ARRAY['Wound Care', 'Vital Signs Monitoring'], 
            'Patient has diabetes, monitor blood sugar', 
            200.00
        ),
        (
            patient3_id, 
            nurse2_id, 
            'Elderly Care', 
            'Daily assistance and medication management', 
            '789 Pine Road, Suburbs', 
            CURRENT_DATE + INTERVAL '2 days', 
            '10:30:00', 
            4, 
            'normal', 
            'pending', 
            ARRAY['Personal Care', 'Medication Management', 'Mobility Assistance'], 
            'Patient uses walker, needs assistance with mobility', 
            180.00
        )
        ON CONFLICT DO NOTHING;
        
        RAISE NOTICE 'Created test nurse requests for patients and nurses';
    ELSE
        RAISE NOTICE 'No patients or nurses found in database';
    END IF;
END $$;

-- Verify the data was created
SELECT 
    nr.id,
    p.full_name as patient_name,
    n.full_name as nurse_name,
    nr.request_type,
    nr.status,
    nr.requested_date
FROM nurse_requests nr
JOIN profiles p ON nr.patient_id = p.id
JOIN profiles n ON nr.nurse_id = n.id
ORDER BY nr.created_at DESC; 