-- Add nurse_request_id column to payments table
-- This migration adds support for linking payments to nurse requests

-- Add the nurse_request_id column to payments table
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS nurse_request_id uuid REFERENCES nurse_requests(id) ON DELETE SET NULL;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_payments_nurse_request_id 
ON payments(nurse_request_id);

-- Add missing policies for payments table if they don't exist
-- (This ensures payments can be created by patients)
DO $$
BEGIN
    -- Check if INSERT policy exists for patients
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'payments' 
        AND policyname = 'Patients can create payments'
    ) THEN
        CREATE POLICY "Patients can create payments" ON payments
          FOR INSERT WITH CHECK (patient_id = auth.uid());
    END IF;

    -- Check if UPDATE policy exists for patients  
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'payments' 
        AND policyname = 'Patients can update own payments'
    ) THEN
        CREATE POLICY "Patients can update own payments" ON payments
          FOR UPDATE USING (patient_id = auth.uid());
    END IF;
END $$; 