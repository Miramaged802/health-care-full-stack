-- 🏥 SAMPLE MEDICAL RECORDS DATA 🏥
-- Run this script to add sample medical records for testing

-- First, let's get some existing users to use as patients and doctors
DO $$
DECLARE
    sample_patient_id UUID;
    sample_doctor_id UUID;
BEGIN
    -- Get a sample patient (first patient in the system)
    SELECT id INTO sample_patient_id 
    FROM profiles 
    WHERE role = 'patient' 
    LIMIT 1;
    
    -- Get a sample doctor (first doctor in the system)
    SELECT id INTO sample_doctor_id 
    FROM profiles 
    WHERE role = 'doctor' 
    LIMIT 1;
    
    -- If we have both patient and doctor, insert sample records
    IF sample_patient_id IS NOT NULL AND sample_doctor_id IS NOT NULL THEN
        
        -- Insert sample medical records
        INSERT INTO medical_records (
            patient_id,
            doctor_id,
            record_type,
            title,
            description,
            test_results,
            attachments,
            record_date,
            is_critical,
            created_at,
            updated_at
        ) VALUES 
        -- Blood Test Record
        (
            sample_patient_id,
            sample_doctor_id,
            'Blood Test',
            'Complete Blood Count (CBC)',
            'Routine blood test to check overall health and detect various disorders such as anemia, infection, and leukemia.',
            '{"hemoglobin": "14.2 g/dL", "white_blood_cells": "7,500/μL", "platelets": "250,000/μL", "red_blood_cells": "4.8M/μL", "hematocrit": "42%"}',
            ARRAY['blood_test_results.pdf', 'lab_report.pdf'],
            CURRENT_DATE - INTERVAL '5 days',
            false,
            NOW(),
            NOW()
        ),
        
        -- X-Ray Record
        (
            sample_patient_id,
            sample_doctor_id,
            'X-Ray',
            'Chest X-Ray Examination',
            'Chest X-ray to evaluate the lungs, heart, and chest wall. No significant abnormalities detected.',
            '{"findings": "Normal cardiac silhouette", "lung_fields": "Clear", "costophrenic_angles": "Sharp", "impression": "Normal chest X-ray"}',
            ARRAY['chest_xray_front.jpg', 'chest_xray_side.jpg'],
            CURRENT_DATE - INTERVAL '10 days',
            false,
            NOW(),
            NOW()
        ),
        
        -- Consultation Record
        (
            sample_patient_id,
            sample_doctor_id,
            'Consultation',
            'Annual Physical Examination',
            'Comprehensive physical examination including vital signs, heart and lung auscultation, abdominal examination, and neurological assessment.',
            '{"blood_pressure": "120/80 mmHg", "heart_rate": "72 bpm", "temperature": "98.6°F", "weight": "70 kg", "height": "175 cm", "bmi": "22.9"}',
            NULL,
            CURRENT_DATE - INTERVAL '15 days',
            false,
            NOW(),
            NOW()
        ),
        
        -- Critical Lab Test
        (
            sample_patient_id,
            sample_doctor_id,
            'Lab Test',
            'Cardiac Enzyme Panel',
            'Emergency cardiac enzyme test following chest pain episode. Elevated troponin levels detected.',
            '{"troponin_i": "2.5 ng/mL", "ck_mb": "25 ng/mL", "myoglobin": "150 ng/mL", "interpretation": "Elevated cardiac enzymes suggestive of myocardial injury"}',
            ARRAY['cardiac_enzymes_report.pdf'],
            CURRENT_DATE - INTERVAL '2 days',
            true,
            NOW(),
            NOW()
        ),
        
        -- MRI Record
        (
            sample_patient_id,
            sample_doctor_id,
            'MRI',
            'Brain MRI Scan',
            'Magnetic resonance imaging of the brain to evaluate neurological symptoms and rule out structural abnormalities.',
            '{"technique": "T1 and T2 weighted images", "findings": "Normal brain parenchyma", "ventricles": "Normal size and configuration", "impression": "Normal brain MRI"}',
            ARRAY['brain_mri_axial.jpg', 'brain_mri_sagittal.jpg', 'brain_mri_coronal.jpg'],
            CURRENT_DATE - INTERVAL '20 days',
            false,
            NOW(),
            NOW()
        ),
        
        -- Consultation with Critical Findings
        (
            sample_patient_id,
            sample_doctor_id,
            'Consultation',
            'Emergency Department Visit',
            'Patient presented with severe abdominal pain and vomiting. Physical examination revealed signs of acute appendicitis.',
            '{"pain_location": "Right lower quadrant", "pain_severity": "8/10", "rebound_tenderness": "Positive", "white_blood_cells": "15,000/μL", "diagnosis": "Acute appendicitis"}',
            ARRAY['emergency_notes.pdf', 'abdominal_exam_photos.jpg'],
            CURRENT_DATE - INTERVAL '1 day',
            true,
            NOW(),
            NOW()
        );
        
        RAISE NOTICE '✅ Successfully inserted 6 sample medical records for patient % and doctor %', sample_patient_id, sample_doctor_id;
        
    ELSE
        RAISE NOTICE '⚠️ Could not find sample patient or doctor. Please ensure you have users with roles "patient" and "doctor" in the profiles table.';
    END IF;
END $$;

-- Verify the inserted records
SELECT 
    mr.id,
    mr.record_type,
    mr.title,
    mr.is_critical,
    mr.record_date,
    p.full_name as patient_name,
    d.full_name as doctor_name,
    mr.test_results IS NOT NULL as has_test_results,
    mr.attachments IS NOT NULL as has_attachments
FROM medical_records mr
LEFT JOIN profiles p ON mr.patient_id = p.id
LEFT JOIN profiles d ON mr.doctor_id = d.id
ORDER BY mr.record_date DESC;

-- Show record count by type
SELECT 
    record_type,
    COUNT(*) as count,
    COUNT(CASE WHEN is_critical THEN 1 END) as critical_count
FROM medical_records
GROUP BY record_type
ORDER BY count DESC;
