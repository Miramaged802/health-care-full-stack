-- Fix Messages and Reports Structure
-- This script ensures proper sender/recipient roles and patient names in reports

-- 1. Ensure messages table has proper structure
DO $$
BEGIN
    -- Add sender_role column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sender_role') THEN
        ALTER TABLE messages ADD COLUMN sender_role VARCHAR(20) DEFAULT 'patient';
        RAISE NOTICE '✅ Added sender_role column to messages';
    END IF;

    -- Add recipient_role column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'recipient_role') THEN
        ALTER TABLE messages ADD COLUMN recipient_role VARCHAR(20) DEFAULT 'doctor';
        RAISE NOTICE '✅ Added recipient_role column to messages';
    END IF;

    -- Add sent_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sent_at') THEN
        ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added sent_at column to messages';
    END IF;
END $$;

-- 2. Ensure doctor_reports table has patient_name column
DO $$
BEGIN
    -- Add patient_name column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'doctor_reports' AND column_name = 'patient_name') THEN
        ALTER TABLE doctor_reports ADD COLUMN patient_name VARCHAR(255);
        RAISE NOTICE '✅ Added patient_name column to doctor_reports';
    END IF;
END $$;

-- 3. Update existing messages to have proper roles
UPDATE messages 
SET 
    sender_role = CASE 
        WHEN sender_role IS NULL THEN 'patient'
        ELSE sender_role
    END,
    recipient_role = CASE 
        WHEN recipient_role IS NULL THEN 'doctor'
        ELSE recipient_role
    END,
    sent_at = CASE 
        WHEN sent_at IS NULL THEN created_at
        ELSE sent_at
    END
WHERE sender_role IS NULL OR recipient_role IS NULL OR sent_at IS NULL;

-- 4. Update existing reports to have patient names
UPDATE doctor_reports 
SET patient_name = (
    SELECT full_name 
    FROM profiles 
    WHERE profiles.id = doctor_reports.patient_id
)
WHERE patient_name IS NULL AND patient_id IS NOT NULL;

-- 5. Create or replace function to create messages with proper roles
CREATE OR REPLACE FUNCTION create_message_with_roles(
    p_sender_id UUID,
    p_sender_role VARCHAR(20),
    p_recipient_id UUID,
    p_recipient_role VARCHAR(20),
    p_subject TEXT,
    p_message TEXT,
    p_priority VARCHAR(20) DEFAULT 'normal'
)
RETURNS messages AS $$
DECLARE
    new_message messages;
BEGIN
    INSERT INTO messages (
        sender_id,
        sender_role,
        recipient_id,
        recipient_role,
        subject,
        message,
        priority,
        status,
        is_read,
        sent_at,
        created_at,
        updated_at
    ) VALUES (
        p_sender_id,
        p_sender_role,
        p_recipient_id,
        p_recipient_role,
        p_subject,
        p_message,
        p_priority,
        'sent',
        false,
        NOW(),
        NOW(),
        NOW()
    )
    RETURNING * INTO new_message;
    
    RETURN new_message;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Create or replace function to create reports with patient names
CREATE OR REPLACE FUNCTION create_doctor_report_with_patient(
    p_doctor_id UUID,
    p_patient_id UUID,
    p_patient_name VARCHAR(255),
    p_report_type VARCHAR(100),
    p_title TEXT,
    p_diagnosis TEXT,
    p_treatment TEXT,
    p_medications TEXT,
    p_recommendations TEXT,
    p_follow_up_date DATE,
    p_notes TEXT
)
RETURNS doctor_reports AS $$
DECLARE
    new_report doctor_reports;
BEGIN
    INSERT INTO doctor_reports (
        doctor_id,
        patient_id,
        patient_name,
        report_type,
        title,
        diagnosis,
        treatment,
        medications,
        recommendations,
        follow_up_date,
        notes,
        status,
        created_at,
        updated_at
    ) VALUES (
        p_doctor_id,
        p_patient_id,
        p_patient_name,
        p_report_type,
        p_title,
        p_diagnosis,
        p_treatment,
        p_medications,
        p_recommendations,
        p_follow_up_date,
        p_notes,
        'completed',
        NOW(),
        NOW()
    )
    RETURNING * INTO new_report;
    
    RETURN new_report;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Grant permissions
GRANT EXECUTE ON FUNCTION create_message_with_roles TO authenticated;
GRANT EXECUTE ON FUNCTION create_doctor_report_with_patient TO authenticated;

-- 8. Test the functions
DO $$
DECLARE
    test_doctor_id UUID;
    test_patient_id UUID;
    test_message messages;
    test_report doctor_reports;
BEGIN
    -- Find test users
    SELECT id INTO test_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    SELECT id INTO test_patient_id FROM profiles WHERE role = 'patient' LIMIT 1;
    
    IF test_doctor_id IS NULL OR test_patient_id IS NULL THEN
        RAISE NOTICE 'No doctor or patient found for testing';
        RETURN;
    END IF;
    
    -- Test message creation
    SELECT * INTO test_message FROM create_message_with_roles(
        test_doctor_id,
        'doctor',
        test_patient_id,
        'patient',
        'Test Message',
        'This is a test message',
        'normal'
    );
    
    RAISE NOTICE 'Test message created with ID: %', test_message.id;
    
    -- Test report creation
    SELECT * INTO test_report FROM create_doctor_report_with_patient(
        test_doctor_id,
        test_patient_id,
        'Test Patient',
        'Consultation Report',
        'Test Report',
        'Test diagnosis',
        'Test treatment',
        'Test medications',
        'Test recommendations',
        NULL,
        'Test notes'
    );
    
    RAISE NOTICE 'Test report created with ID: %', test_report.id;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Test failed: %', SQLERRM;
END $$;

-- 9. Final verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 Messages and Reports Fix Complete!';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Messages table now has:';
    RAISE NOTICE '   - sender_role column';
    RAISE NOTICE '   - recipient_role column';
    RAISE NOTICE '   - sent_at column';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Doctor reports table now has:';
    RAISE NOTICE '   - patient_name column';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Created functions:';
    RAISE NOTICE '   - create_message_with_roles';
    RAISE NOTICE '   - create_doctor_report_with_patient';
    RAISE NOTICE '';
    RAISE NOTICE '🚀 Messages and reports are now properly structured!';
    RAISE NOTICE '';
END $$; 