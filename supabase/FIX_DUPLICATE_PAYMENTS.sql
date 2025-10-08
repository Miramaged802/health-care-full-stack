-- FIX_DUPLICATE_PAYMENTS.sql
-- This script fixes duplicate payments that may have been created by multiple runs of fix_nurse_payments.sql

-- 1. First, let's see what duplicates we have
SELECT 
    patient_id,
    nurse_request_id,
    amount,
    description,
    COUNT(*) as duplicate_count
FROM payments 
WHERE nurse_request_id IS NOT NULL
GROUP BY patient_id, nurse_request_id, amount, description
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- 2. Create a temporary table to identify which records to keep
CREATE TEMP TABLE payments_to_keep AS
SELECT DISTINCT ON (patient_id, nurse_request_id, amount, description)
    id,
    patient_id,
    nurse_request_id,
    amount,
    description,
    created_at
FROM payments 
WHERE nurse_request_id IS NOT NULL
ORDER BY patient_id, nurse_request_id, amount, description, created_at ASC;

-- 3. Delete duplicate payments, keeping only the oldest one for each unique combination
DELETE FROM payments 
WHERE nurse_request_id IS NOT NULL
AND id NOT IN (SELECT id FROM payments_to_keep);

-- 4. Also check for duplicates based on invoice_number (should be unique)
SELECT 
    invoice_number,
    COUNT(*) as duplicate_count
FROM payments 
WHERE invoice_number IS NOT NULL
GROUP BY invoice_number
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- 5. Fix invoice_number duplicates by keeping the oldest record
DELETE FROM payments 
WHERE id IN (
    SELECT p1.id
    FROM payments p1
    INNER JOIN payments p2 ON p1.invoice_number = p2.invoice_number
    WHERE p1.id > p2.id
    AND p1.invoice_number IS NOT NULL
);

-- 6. Check for any remaining duplicates based on all key fields
SELECT 
    patient_id,
    nurse_request_id,
    appointment_id,
    room_booking_id,
    amount,
    description,
    COUNT(*) as duplicate_count
FROM payments 
GROUP BY patient_id, nurse_request_id, appointment_id, room_booking_id, amount, description
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- 7. Final cleanup - remove any remaining duplicates keeping the oldest record
DELETE FROM payments 
WHERE id IN (
    SELECT p1.id
    FROM payments p1
    INNER JOIN payments p2 ON (
        p1.patient_id = p2.patient_id
        AND (p1.nurse_request_id IS NULL AND p2.nurse_request_id IS NULL OR p1.nurse_request_id = p2.nurse_request_id)
        AND (p1.appointment_id IS NULL AND p2.appointment_id IS NULL OR p1.appointment_id = p2.appointment_id)
        AND (p1.room_booking_id IS NULL AND p2.room_booking_id IS NULL OR p1.room_booking_id = p2.room_booking_id)
        AND p1.amount = p2.amount
        AND p1.description = p2.description
    )
    WHERE p1.id > p2.id
);

-- 8. Verify the fix
SELECT 
    'Total payments after cleanup' as check_type,
    COUNT(*) as count
FROM payments;

SELECT 
    'Payments by type' as check_type,
    CASE 
        WHEN nurse_request_id IS NOT NULL THEN 'Nurse Request'
        WHEN appointment_id IS NOT NULL THEN 'Appointment'
        WHEN room_booking_id IS NOT NULL THEN 'Room Booking'
        ELSE 'Other'
    END as payment_type,
    COUNT(*) as count
FROM payments
GROUP BY 
    CASE 
        WHEN nurse_request_id IS NOT NULL THEN 'Nurse Request'
        WHEN appointment_id IS NOT NULL THEN 'Appointment'
        WHEN room_booking_id IS NOT NULL THEN 'Room Booking'
        ELSE 'Other'
    END
ORDER BY payment_type;

-- 9. Add a unique constraint to prevent future duplicates
-- First drop any existing constraints that might conflict
ALTER TABLE payments DROP CONSTRAINT IF EXISTS unique_payment_combination;

-- Add a unique constraint to prevent duplicates (handling NULL values)
-- Note: PostgreSQL unique constraints treat NULL values as distinct, so we need a different approach
-- Instead, we'll create a unique index that handles NULL values properly
CREATE UNIQUE INDEX IF NOT EXISTS unique_payment_combination_idx 
ON payments (patient_id, amount, description)
WHERE nurse_request_id IS NULL AND appointment_id IS NULL AND room_booking_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_nurse_payment_idx 
ON payments (patient_id, nurse_request_id, amount, description)
WHERE nurse_request_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_appointment_payment_idx 
ON payments (patient_id, appointment_id, amount, description)
WHERE appointment_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS unique_room_payment_idx 
ON payments (patient_id, room_booking_id, amount, description)
WHERE room_booking_id IS NOT NULL;

-- 10. Final verification - no duplicates should exist
SELECT 
    'Verification - No duplicates should exist below' as check_type,
    patient_id,
    nurse_request_id,
    appointment_id,
    room_booking_id,
    amount,
    description,
    COUNT(*) as count
FROM payments 
GROUP BY patient_id, nurse_request_id, appointment_id, room_booking_id, amount, description
HAVING COUNT(*) > 1
ORDER BY count DESC;
