-- 🧪 ADD TEST DATA - To see statistics change dynamically
-- This adds sample data so you can test the dynamic statistics
-- إضافة بيانات تجريبية - لرؤية الإحصائيات تتغير ديناميكياً

-- Add some test care requests
INSERT INTO nurse_requests (
    patient_id,
    assigned_nurse_id,
    request_type,
    description,
    requested_date,
    requested_time,
    duration_hours,
    priority,
    status,
    address,
    services
) VALUES 
(
    'patient123-4567-8901-2345-678901234567'::uuid,
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'Home Care',
    'Regular checkup and medication assistance',
    CURRENT_DATE,
    '10:00:00',
    2,
    'normal',
    'accepted',
    '123 Main St, City',
    ARRAY['Medication Management', 'Vital Signs Check']
),
(
    'patient123-4567-8901-2345-678901234567'::uuid,
    NULL,
    'Emergency Care',
    'Urgent medical attention needed',
    CURRENT_DATE + INTERVAL '1 day',
    '14:00:00',
    1,
    'urgent',
    'pending',
    '456 Oak Ave, City',
    ARRAY['Emergency Response', 'First Aid']
),
(
    'patient123-4567-8901-2345-678901234567'::uuid,
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'Post-Surgery Care',
    'Post-operative monitoring and care',
    CURRENT_DATE - INTERVAL '1 day',
    '09:00:00',
    3,
    'high',
    'completed',
    '789 Pine St, City',
    ARRAY['Wound Care', 'Pain Management']
);

-- Add some test messages
INSERT INTO messages (
    sender_id,
    recipient_id,
    sender_role,
    recipient_role,
    subject,
    message,
    priority,
    is_read,
    sent_at
) VALUES 
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12'::uuid,
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'doctor',
    'nurse',
    'Patient Care Instructions',
    'Please monitor patient vitals every 2 hours and report any changes.',
    'normal',
    false,
    NOW() - INTERVAL '2 hours'
),
(
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12'::uuid,
    'nurse',
    'doctor',
    'Patient Update',
    'Patient is stable, vitals are normal. Medication administered as prescribed.',
    'normal',
    true,
    NOW() - INTERVAL '1 hour'
),
(
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'admin',
    'nurse',
    'URGENT: Schedule Change',
    'Your shift tomorrow has been moved to 8 AM. Please confirm receipt.',
    'urgent',
    false,
    NOW() - INTERVAL '30 minutes'
);

-- Add some test shift requests
INSERT INTO shift_requests (
    nurse_id,
    shift_type,
    shift_date,
    start_time,
    end_time,
    location,
    department,
    max_patients,
    priority,
    status,
    special_requirements,
    notes
) VALUES 
(
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'Day Shift',
    CURRENT_DATE + INTERVAL '1 day',
    '08:00:00',
    '16:00:00',
    'General Ward',
    'General Care',
    5,
    'normal',
    'pending',
    'Experience with elderly patients preferred',
    'Regular day shift coverage needed'
),
(
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'Night Shift',
    CURRENT_DATE + INTERVAL '2 days',
    '20:00:00',
    '06:00:00',
    'ICU',
    'Critical Care',
    3,
    'high',
    'approved',
    'ICU certification required',
    'Critical care monitoring'
);

-- Add some test nurse reports
INSERT INTO nurse_reports (
    nurse_id,
    patient_id,
    title,
    report_type,
    observations,
    patient_condition,
    medications_administered,
    vital_signs,
    follow_up_date,
    status
) VALUES 
(
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'patient123-4567-8901-2345-678901234567'::uuid,
    'Daily Care Report - John Patient',
    'Daily Assessment',
    'Patient showed good progress today. Appetite improved, mobility increased. No signs of infection at surgical site.',
    'Stable',
    'Prescribed antibiotics, pain medication as needed',
    '{"temperature": "98.6°F", "blood_pressure": "120/80", "heart_rate": "72 bpm", "oxygen_saturation": "98%"}',
    CURRENT_DATE + INTERVAL '3 days',
    'completed'
),
(
    'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid,
    'patient123-4567-8901-2345-678901234567'::uuid,
    'Medication Administration Report',
    'Medication',
    'All medications administered on schedule. Patient tolerated well with no adverse reactions.',
    'Good',
    'Morning: Metformin 500mg, Lisinopril 10mg. Evening: Metformin 500mg',
    '{"blood_glucose": "110 mg/dL", "blood_pressure": "118/78"}',
    NULL,
    'completed'
);

-- Verify the test data was added
SELECT 
    '🧪 TEST DATA ADDED SUCCESSFULLY!' as result,
    ARRAY[
        format('Care Requests: %s', (SELECT COUNT(*) FROM nurse_requests)),
        format('Messages: %s', (SELECT COUNT(*) FROM messages)),
        format('Shift Requests: %s', (SELECT COUNT(*) FROM shift_requests)),
        format('Reports: %s', (SELECT COUNT(*) FROM nurse_reports))
    ] as data_counts;

-- Show your specific data
SELECT 
    'YOUR NURSE DATA:' as category,
    'Care Requests' as type,
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'accepted' AND assigned_nurse_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid) as accepted,
    COUNT(*) FILTER (WHERE status = 'completed' AND assigned_nurse_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid) as completed
FROM nurse_requests

UNION ALL

SELECT 
    'YOUR NURSE DATA:' as category,
    'Messages' as type,
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE recipient_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid AND NOT is_read) as unread,
    COUNT(*) FILTER (WHERE sender_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid) as sent,
    COUNT(*) FILTER (WHERE recipient_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid AND priority = 'urgent' AND NOT is_read) as urgent
FROM messages

UNION ALL

SELECT 
    'YOUR NURSE DATA:' as category,
    'Shift Requests' as type,
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'approved') as approved,
    COUNT(*) FILTER (WHERE shift_date = CURRENT_DATE) as today
FROM shift_requests
WHERE nurse_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid

UNION ALL

SELECT 
    'YOUR NURSE DATA:' as category,
    'Reports' as type,
    COUNT(*) as total,
    COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') as this_week,
    COUNT(*) FILTER (WHERE status = 'completed') as completed,
    0 as other
FROM nurse_reports
WHERE nurse_id = 'd10a793c-9f80-455b-856f-dcdd4a70f333'::uuid;

SELECT '🎯 Now refresh your dashboard to see the statistics update!' as instruction; 