-- QUICK_DUPLICATE_FIX.sql
-- Quick fix for duplicate payments - run this in Supabase SQL Editor

-- 1. Show current duplicates
SELECT 
    'Current duplicates found:' as info,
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

-- 2. Remove duplicates keeping the oldest record
DELETE FROM payments 
WHERE id IN (
    SELECT p1.id
    FROM payments p1
    INNER JOIN payments p2 ON (
        p1.patient_id = p2.patient_id
        AND (p1.nurse_request_id IS NULL AND p2.nurse_request_id IS NULL OR p1.nurse_request_id = p2.nurse_request_id)
        AND p1.amount = p2.amount
        AND p1.description = p2.description
    )
    WHERE p1.id > p2.id
);

-- 3. Verify fix
SELECT 
    'Payments after cleanup:' as info,
    COUNT(*) as total_payments
FROM payments;

SELECT 
    'Nurse request payments:' as info,
    COUNT(*) as nurse_payments
FROM payments 
WHERE nurse_request_id IS NOT NULL;
