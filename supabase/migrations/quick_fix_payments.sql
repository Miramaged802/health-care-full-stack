-- Quick fix for payments table to support nurse requests
-- Run this script directly in your Supabase SQL Editor

-- 1. Add the missing nurse_request_id column
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS nurse_request_id uuid;

-- 2. Add the foreign key constraint
ALTER TABLE payments 
ADD CONSTRAINT IF NOT EXISTS fk_payments_nurse_request 
FOREIGN KEY (nurse_request_id) REFERENCES nurse_requests(id) ON DELETE SET NULL;

-- 3. Create index for better performance
CREATE INDEX IF NOT EXISTS idx_payments_nurse_request_id 
ON payments(nurse_request_id);

-- 4. Add missing RLS policies for payments
CREATE POLICY IF NOT EXISTS "Patients can create payments" ON payments
  FOR INSERT WITH CHECK (patient_id = auth.uid());

CREATE POLICY IF NOT EXISTS "Patients can update own payments" ON payments
  FOR UPDATE USING (patient_id = auth.uid());

-- 5. Verify the changes
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'payments' 
AND table_schema = 'public'
ORDER BY ordinal_position; 