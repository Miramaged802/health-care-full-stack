-- 🧪 ADD DOCTOR TEST DATA - For Reviews, Medical Records, and Medical Notes
-- Run this in Supabase SQL Editor to add test data for doctor dashboard
-- إضافة بيانات تجريبية للطبيب - للمراجعات والسجلات الطبية والملاحظات الطبية

-- 1. First, let's check if we have doctors and patients
DO $$
DECLARE
    doctor_count INTEGER;
    patient_count INTEGER;
    sample_doctor_id UUID;
    sample_patient_id UUID;
BEGIN
    -- Count existing doctors and patients
    SELECT COUNT(*) INTO doctor_count FROM profiles WHERE role = 'doctor' AND is_active = true;
    SELECT COUNT(*) INTO patient_count FROM profiles WHERE role = 'patient' AND is_active = true;
    
    RAISE NOTICE 'Found % doctors and % patients', doctor_count, patient_count;
    
    -- Get sample IDs
    SELECT id INTO sample_doctor_id FROM profiles WHERE role = 'doctor' AND is_active = true LIMIT 1;
    SELECT id INTO sample_patient_id FROM profiles WHERE role = 'patient' AND is_active = true LIMIT 1;
    
    IF sample_doctor_id IS NULL THEN
        RAISE NOTICE '⚠️ No doctors found. Please create a doctor account first.';
        RETURN;
    END IF;
    
    IF sample_patient_id IS NULL THEN
        RAISE NOTICE '⚠️ No patients found. Please create a patient account first.';
        RETURN;
    END IF;
    
    RAISE NOTICE '✅ Using doctor ID: % and patient ID: %', sample_doctor_id, sample_patient_id;
END $$;

-- 2. Add sample reviews for doctors
DO $$
DECLARE
    sample_doctor_id UUID;
    sample_patient_id UUID;
    review_count INTEGER;
BEGIN
    -- Get sample IDs
    SELECT id INTO sample_doctor_id FROM profiles WHERE role = 'doctor' AND is_active = true LIMIT 1;
    SELECT id INTO sample_patient_id FROM profiles WHERE role = 'patient' AND is_active = true LIMIT 1;
    
    -- Check if reviews already exist for this doctor
    SELECT COUNT(*) INTO review_count FROM reviews WHERE reviewee_id = sample_doctor_id;
    
    IF review_count = 0 AND sample_doctor_id IS NOT NULL AND sample_patient_id IS NOT NULL THEN
        INSERT INTO reviews (reviewer_id, reviewer_role, reviewee_id, reviewee_role, rating, title, comment, service_type, status)
        VALUES 
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 5, 'Excellent Care', 'Dr. was very professional and thorough. Highly recommend!', 'appointment', 'published'),
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 4, 'Good Experience', 'Very knowledgeable and caring doctor. Explained everything clearly.', 'appointment', 'published'),
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 5, 'Amazing Doctor', 'Best doctor I have ever seen. Very caring and professional.', 'appointment', 'published'),
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 4, 'Professional Service', 'Great consultation. Doctor took time to listen to my concerns.', 'appointment', 'published'),
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 5, 'Highly Recommended', 'Excellent medical care. Doctor is very experienced and caring.', 'appointment', 'published');
        
        RAISE NOTICE '✅ Added 5 sample reviews for doctor';
    ELSE
        RAISE NOTICE 'ℹ️ Reviews already exist for this doctor or missing profiles';
    END IF;
END $$;

-- 3. Add sample medical records for doctors
DO $$
DECLARE
    sample_doctor_id UUID;
    sample_patient_id UUID;
    record_count INTEGER;
BEGIN
    -- Get sample IDs
    SELECT id INTO sample_doctor_id FROM profiles WHERE role = 'doctor' AND is_active = true LIMIT 1;
    SELECT id INTO sample_patient_id FROM profiles WHERE role = 'patient' AND is_active = true LIMIT 1;
    
    -- Check if medical records already exist for this doctor
    SELECT COUNT(*) INTO record_count FROM medical_records WHERE doctor_id = sample_doctor_id;
    
    IF record_count = 0 AND sample_doctor_id IS NOT NULL AND sample_patient_id IS NOT NULL THEN
        INSERT INTO medical_records (patient_id, doctor_id, record_type, title, description, test_results, record_date, is_critical, created_at)
        VALUES 
        (sample_patient_id, sample_doctor_id, 'Lab Results', 'Blood Test Results', 'Complete blood count and chemistry panel', '{"hemoglobin": "14.2 g/dL", "white_blood_cells": "7.5 K/μL", "platelets": "250 K/μL"}', CURRENT_DATE - INTERVAL '5 days', false, CURRENT_DATE - INTERVAL '5 days'),
        (sample_patient_id, sample_doctor_id, 'Physical Exam', 'Annual Physical Examination', 'Comprehensive annual physical examination', '{"blood_pressure": "120/80 mmHg", "heart_rate": "72 bpm", "temperature": "98.6°F", "weight": "70 kg"}', CURRENT_DATE - INTERVAL '10 days', false, CURRENT_DATE - INTERVAL '10 days'),
        (sample_patient_id, sample_doctor_id, 'Imaging', 'Chest X-Ray Report', 'Routine chest X-ray for respiratory assessment', '{"findings": "Normal cardiac silhouette", "lungs": "Clear", "impression": "Normal chest X-ray"}', CURRENT_DATE - INTERVAL '15 days', false, CURRENT_DATE - INTERVAL '15 days'),
        (sample_patient_id, sample_doctor_id, 'Surgery Report', 'Appendectomy Procedure', 'Laparoscopic appendectomy for acute appendicitis', '{"procedure": "Laparoscopic appendectomy", "duration": "45 minutes", "complications": "None", "recovery": "Normal"}', CURRENT_DATE - INTERVAL '30 days', true, CURRENT_DATE - INTERVAL '30 days'),
        (sample_patient_id, sample_doctor_id, 'Consultation', 'Cardiology Consultation', 'Cardiology consultation for chest pain evaluation', '{"symptoms": "Chest pain", "diagnosis": "Non-cardiac chest pain", "recommendations": "Lifestyle modifications"}', CURRENT_DATE - INTERVAL '2 days', false, CURRENT_DATE - INTERVAL '2 days');
        
        RAISE NOTICE '✅ Added 5 sample medical records for doctor';
    ELSE
        RAISE NOTICE 'ℹ️ Medical records already exist for this doctor or missing profiles';
    END IF;
END $$;

-- 4. Add sample medical notes for doctors
DO $$
DECLARE
    sample_doctor_id UUID;
    sample_patient_id UUID;
    note_count INTEGER;
BEGIN
    -- Get sample IDs
    SELECT id INTO sample_doctor_id FROM profiles WHERE role = 'doctor' AND is_active = true LIMIT 1;
    SELECT id INTO sample_patient_id FROM profiles WHERE role = 'patient' AND is_active = true LIMIT 1;
    
    -- Check if medical notes already exist for this doctor
    SELECT COUNT(*) INTO note_count FROM medical_notes WHERE doctor_id = sample_doctor_id;
    
    IF note_count = 0 AND sample_doctor_id IS NOT NULL AND sample_patient_id IS NOT NULL THEN
        INSERT INTO medical_notes (patient_id, doctor_id, content, is_private, created_at)
        VALUES 
        (sample_patient_id, sample_doctor_id, 'Patient presents with mild chest discomfort. No signs of cardiac distress. Recommended lifestyle modifications and follow-up in 2 weeks.', false, CURRENT_DATE - INTERVAL '1 day'),
        (sample_patient_id, sample_doctor_id, 'Follow-up visit: Patient reports improvement in symptoms. Blood pressure well controlled. Continue current medication regimen.', false, CURRENT_DATE - INTERVAL '3 days'),
        (sample_patient_id, sample_doctor_id, 'Annual physical examination completed. Patient in good health. All vital signs normal. Recommended annual flu shot.', false, CURRENT_DATE - INTERVAL '7 days'),
        (sample_patient_id, sample_doctor_id, 'Post-surgery follow-up: Wound healing well, no signs of infection. Patient reports minimal pain. Cleared for normal activities.', false, CURRENT_DATE - INTERVAL '25 days'),
        (sample_patient_id, sample_doctor_id, 'Emergency consultation: Patient with acute abdominal pain. Diagnosed with appendicitis. Surgery scheduled for tomorrow.', true, CURRENT_DATE - INTERVAL '35 days');
        
        RAISE NOTICE '✅ Added 5 sample medical notes for doctor';
    ELSE
        RAISE NOTICE 'ℹ️ Medical notes already exist for this doctor or missing profiles';
    END IF;
END $$;

-- 5. Show summary of added data
SELECT 
    '📊 DOCTOR DASHBOARD TEST DATA SUMMARY' as status,
    ARRAY[
        format('Reviews: %s', (SELECT COUNT(*) FROM reviews WHERE reviewee_role = 'doctor')),
        format('Medical Records: %s', (SELECT COUNT(*) FROM medical_records)),
        format('Medical Notes: %s', (SELECT COUNT(*) FROM medical_notes))
    ] as data_counts;

-- 6. Show specific data for the current doctor
DO $$
DECLARE
    sample_doctor_id UUID;
    doctor_name TEXT;
    review_count INTEGER;
    record_count INTEGER;
    note_count INTEGER;
BEGIN
    SELECT id, full_name INTO sample_doctor_id, doctor_name FROM profiles WHERE role = 'doctor' AND is_active = true LIMIT 1;
    
    IF sample_doctor_id IS NOT NULL THEN
        SELECT COUNT(*) INTO review_count FROM reviews WHERE reviewee_id = sample_doctor_id;
        SELECT COUNT(*) INTO record_count FROM medical_records WHERE doctor_id = sample_doctor_id;
        SELECT COUNT(*) INTO note_count FROM medical_notes WHERE doctor_id = sample_doctor_id;
        
        RAISE NOTICE '👨‍⚕️ Doctor: %', doctor_name;
        RAISE NOTICE '⭐ Reviews: %', review_count;
        RAISE NOTICE '📋 Medical Records: %', record_count;
        RAISE NOTICE '📝 Medical Notes: %', note_count;
    END IF;
END $$;
