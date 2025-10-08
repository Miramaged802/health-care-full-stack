-- Simple Fix: Create Nurse Requests for All Patients
-- Run this in Supabase SQL Editor

-- This script creates nurse requests for all patients
-- This ensures nurses can see patients in the message form

-- First, let's see what we have
SELECT 
    'Current Data' as info,
    COUNT(*) as total_patients,
    (SELECT COUNT(*) FROM profiles WHERE role = 'nurse') as total_nurses
FROM profiles WHERE role = 'patient';

-- Create nurse requests for all patients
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
)
SELECT 
    p.id as patient_id,
    n.id as nurse_id,
    'General Care' as request_type,
    'Regular health monitoring for ' || p.full_name as description,
    'Patient Address' as address,
    CURRENT_DATE + INTERVAL '1 day' as requested_date,
    '10:00:00' as requested_time,
    2 as duration_hours,
    'medium' as priority,
    'pending' as status,
    ARRAY['Health Check', 'General Care'] as services,
    'Regular monitoring visit' as special_instructions,
    100.00 as estimated_cost
FROM profiles p
CROSS JOIN profiles n
WHERE p.role = 'patient' 
  AND n.role = 'nurse'
  AND NOT EXISTS (
      SELECT 1 FROM nurse_requests nr 
      WHERE nr.patient_id = p.id AND nr.nurse_id = n.id
  );

-- Show the results
SELECT 
    'Nurse Requests Created' as status,
    COUNT(*) as total_requests
FROM nurse_requests;

SELECT 
    'Available Patients for Messaging' as info,
    COUNT(DISTINCT patient_id) as unique_patients
FROM nurse_requests;

-- Show some sample data
SELECT 
    p.full_name as patient_name,
    n.full_name as nurse_name,
    nr.request_type,
    nr.status,
    nr.requested_date
FROM nurse_requests nr
JOIN profiles p ON nr.patient_id = p.id
JOIN profiles n ON nr.nurse_id = n.id
ORDER BY nr.created_at DESC
LIMIT 5; 