-- Debug Messages and Patients
-- Run this in Supabase SQL Editor to check the current state

-- 1. Check all patients in the database
SELECT 
    'All Patients' as info,
    id,
    full_name,
    email,
    role,
    created_at
FROM profiles 
WHERE role = 'patient'
ORDER BY created_at DESC;

-- 2. Check all messages in the database
SELECT 
    'All Messages' as info,
    id,
    sender_id,
    recipient_id,
    sender_role,
    recipient_role,
    subject,
    message,
    sent_at,
    created_at
FROM messages 
ORDER BY created_at DESC
LIMIT 10;

-- 3. Check messages with sender/recipient details
SELECT 
    'Messages with User Details' as info,
    m.id,
    m.sender_id,
    m.recipient_id,
    m.sender_role,
    m.recipient_role,
    m.subject,
    sender.full_name as sender_name,
    sender.role as sender_profile_role,
    recipient.full_name as recipient_name,
    recipient.role as recipient_profile_role,
    m.sent_at
FROM messages m
LEFT JOIN profiles sender ON m.sender_id = sender.id
LEFT JOIN profiles recipient ON m.recipient_id = recipient.id
ORDER BY m.created_at DESC
LIMIT 10;

-- 4. Check nurse requests to see if patients are connected
SELECT 
    'Nurse Requests with Patient Details' as info,
    nr.id as request_id,
    nr.patient_id,
    nr.nurse_id,
    p.full_name as patient_name,
    p.email as patient_email,
    p.role as patient_role,
    n.full_name as nurse_name,
    n.role as nurse_role
FROM nurse_requests nr
LEFT JOIN profiles p ON nr.patient_id = p.id
LEFT JOIN profiles n ON nr.nurse_id = n.id
ORDER BY nr.created_at DESC
LIMIT 10;

-- 5. Check if there are any messages from/to patients
SELECT 
    'Messages Involving Patients' as info,
    m.id,
    m.sender_id,
    m.recipient_id,
    m.sender_role,
    m.recipient_role,
    sender.full_name as sender_name,
    sender.role as sender_profile_role,
    recipient.full_name as recipient_name,
    recipient.role as recipient_profile_role,
    m.subject,
    m.sent_at
FROM messages m
LEFT JOIN profiles sender ON m.sender_id = sender.id
LEFT JOIN profiles recipient ON m.recipient_id = recipient.id
WHERE sender.role = 'patient' OR recipient.role = 'patient'
ORDER BY m.created_at DESC;

-- 6. Check if there are any messages from/to nurses
SELECT 
    'Messages Involving Nurses' as info,
    m.id,
    m.sender_id,
    m.recipient_id,
    m.sender_role,
    m.recipient_role,
    sender.full_name as sender_name,
    sender.role as sender_profile_role,
    recipient.full_name as recipient_name,
    recipient.role as recipient_profile_role,
    m.subject,
    m.sent_at
FROM messages m
LEFT JOIN profiles sender ON m.sender_id = sender.id
LEFT JOIN profiles recipient ON m.recipient_id = recipient.id
WHERE sender.role = 'nurse' OR recipient.role = 'nurse'
ORDER BY m.created_at DESC; 