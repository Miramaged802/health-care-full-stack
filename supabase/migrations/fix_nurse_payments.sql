-- Fix Nurse Request Payments Connection
-- This script ensures nurse requests are properly connected to payments

-- 1. First check if nurse_request_id column exists and add it if missing
DO $$
BEGIN
    -- Add nurse_request_id column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'nurse_request_id'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE payments ADD COLUMN nurse_request_id uuid;
        
        -- Add foreign key constraint
        ALTER TABLE payments 
        ADD CONSTRAINT fk_payments_nurse_request 
        FOREIGN KEY (nurse_request_id) REFERENCES nurse_requests(id) ON DELETE SET NULL;
        
        -- Create index for better performance
        CREATE INDEX idx_payments_nurse_request_id ON payments(nurse_request_id);
        
        RAISE NOTICE 'Added nurse_request_id column to payments table';
    ELSE
        RAISE NOTICE 'nurse_request_id column already exists in payments table';
    END IF;
END $$;

-- 2. Add missing RLS policies for payments
DO $$
BEGIN
    -- Check and add INSERT policy for patients
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'payments' 
        AND policyname = 'Patients can create payments'
    ) THEN
        CREATE POLICY "Patients can create payments" ON payments
          FOR INSERT WITH CHECK (patient_id = auth.uid());
        RAISE NOTICE 'Added INSERT policy for patients on payments table';
    END IF;

    -- Check and add UPDATE policy for patients  
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'payments' 
        AND policyname = 'Patients can update own payments'
    ) THEN
        CREATE POLICY "Patients can update own payments" ON payments
          FOR UPDATE USING (patient_id = auth.uid());
        RAISE NOTICE 'Added UPDATE policy for patients on payments table';
    END IF;
END $$;

-- 3. Create a function to automatically create payments for nurse requests
CREATE OR REPLACE FUNCTION create_payment_for_nurse_request()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create payment if estimated_cost is greater than 0
    IF NEW.estimated_cost IS NOT NULL AND NEW.estimated_cost > 0 THEN
        INSERT INTO payments (
            patient_id,
            nurse_request_id,
            amount,
            description,
            status,
            due_date,
            created_at,
            updated_at
        ) VALUES (
            NEW.patient_id,
            NEW.id,
            NEW.estimated_cost,
            'Nurse Request: ' || NEW.request_type,
            'pending',
            NEW.requested_date,
            NOW(),
            NOW()
        );
        
        RAISE NOTICE 'Created payment for nurse request: %', NEW.id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Create trigger to automatically create payments for new nurse requests
DROP TRIGGER IF EXISTS trigger_create_payment_for_nurse_request ON nurse_requests;
CREATE TRIGGER trigger_create_payment_for_nurse_request
    AFTER INSERT ON nurse_requests
    FOR EACH ROW
    EXECUTE FUNCTION create_payment_for_nurse_request();

-- 5. Backfill payments for existing nurse requests that don't have payments
INSERT INTO payments (
    patient_id,
    nurse_request_id,
    amount,
    description,
    status,
    due_date,
    created_at,
    updated_at
)
SELECT 
    nr.patient_id,
    nr.id,
    nr.estimated_cost,
    'Nurse Request: ' || nr.request_type,
    'pending',
    nr.requested_date,
    nr.created_at,
    NOW()
FROM nurse_requests nr
LEFT JOIN payments p ON p.nurse_request_id = nr.id
WHERE p.id IS NULL 
AND nr.estimated_cost IS NOT NULL 
AND nr.estimated_cost > 0;

-- 6. Create a view for nurse request payments with full details
CREATE OR REPLACE VIEW nurse_request_payments AS
SELECT 
    p.*,
    nr.request_type,
    nr.description as nurse_request_description,
    nr.requested_date,
    nr.requested_time,
    nr.duration_hours,
    nr.priority,
    nr.status as nurse_request_status,
    nr.services,
    nr.address as service_address,
    prof.full_name as patient_name,
    prof.email as patient_email,
    nurse_prof.full_name as nurse_name
FROM payments p
LEFT JOIN nurse_requests nr ON p.nurse_request_id = nr.id
LEFT JOIN profiles prof ON p.patient_id = prof.id
LEFT JOIN profiles nurse_prof ON nr.nurse_id = nurse_prof.id
WHERE p.nurse_request_id IS NOT NULL;

-- 7. Verify the setup
SELECT 
    'Payments table columns' as check_type,
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'payments' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check existing nurse requests and their payments
SELECT 
    COUNT(*) as total_nurse_requests,
    COUNT(p.id) as requests_with_payments,
    COUNT(*) - COUNT(p.id) as requests_without_payments
FROM nurse_requests nr
LEFT JOIN payments p ON p.nurse_request_id = nr.id;

-- Show sample data
SELECT 
    nr.id as nurse_request_id,
    nr.request_type,
    nr.estimated_cost,
    p.id as payment_id,
    p.amount as payment_amount,
    p.status as payment_status
FROM nurse_requests nr
LEFT JOIN payments p ON p.nurse_request_id = nr.id
ORDER BY nr.created_at DESC
LIMIT 5; 