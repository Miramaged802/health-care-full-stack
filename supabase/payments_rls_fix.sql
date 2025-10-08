-- =====================================================
-- PAYMENTS RLS FIX
-- Run this script in Supabase SQL Editor to fix RLS issues for payments
-- =====================================================

-- 1. Create a function to update payments with admin privileges (bypasses RLS)
CREATE OR REPLACE FUNCTION admin_update_payment(
  payment_id UUID,
  update_fields JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER -- This allows the function to run with the privileges of the function owner
AS $$
DECLARE
  result JSONB;
  field_name TEXT;
  field_value TEXT;
  update_query TEXT;
  set_clauses TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Validate that the payment exists
  IF NOT EXISTS (SELECT 1 FROM payments WHERE id = payment_id) THEN
    RAISE EXCEPTION 'Payment with ID % not found', payment_id;
  END IF;

  -- Build dynamic update query
  FOR field_name, field_value IN 
    SELECT key, value::TEXT 
    FROM jsonb_each_text(update_fields)
  LOOP
    -- Validate field names to prevent SQL injection
    IF field_name IN (
      'status', 'payment_method', 'paid_date', 'due_date', 'amount', 'description',
      'invoice_number', 'transaction_id', 'payment_type', 'enhanced_description',
      'patient_id', 'appointment_id', 'nurse_request_id', 'room_booking_id',
      'updated_at', 'created_at', 'payment_date'
    ) THEN
      -- Handle different data types
      IF field_name IN ('status', 'payment_method', 'description', 'invoice_number', 'transaction_id', 'payment_type', 'enhanced_description') THEN
        set_clauses := set_clauses || format('%I = %L', field_name, field_value);
      ELSIF field_name IN ('amount') THEN
        set_clauses := set_clauses || format('%I = %s', field_name, field_value::NUMERIC);
      ELSIF field_name IN ('patient_id', 'appointment_id', 'nurse_request_id', 'room_booking_id') THEN
        set_clauses := set_clauses || format('%I = %L::UUID', field_name, field_value);
      ELSIF field_name IN ('paid_date', 'due_date', 'updated_at', 'created_at', 'payment_date') THEN
        set_clauses := set_clauses || format('%I = %L::TIMESTAMPTZ', field_name, field_value);
      ELSE
        set_clauses := set_clauses || format('%I = %L', field_name, field_value);
      END IF;
    ELSE
      RAISE EXCEPTION 'Invalid field name: %', field_name;
    END IF;
  END LOOP;

  -- Add updated_at if not already present
  IF NOT ('updated_at' = ANY(SELECT key FROM jsonb_object_keys(update_fields))) THEN
    set_clauses := set_clauses || 'updated_at = NOW()';
  END IF;

  -- Execute the update
  update_query := format(
    'UPDATE payments SET %s WHERE id = %L RETURNING to_jsonb(payments.*)',
    array_to_string(set_clauses, ', '),
    payment_id
  );

  EXECUTE update_query INTO result;

  -- Return the updated payment
  RETURN result;
END;
$$;

-- 2. Create a simpler function specifically for payment status updates
CREATE OR REPLACE FUNCTION admin_update_payment_status(
  payment_id UUID,
  new_status TEXT DEFAULT NULL,
  payment_method TEXT DEFAULT NULL,
  transaction_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSONB;
  update_clauses TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Validate that the payment exists
  IF NOT EXISTS (SELECT 1 FROM payments WHERE id = payment_id) THEN
    RAISE EXCEPTION 'Payment with ID % not found', payment_id;
  END IF;

  -- Validate status
  IF new_status IS NOT NULL THEN
    IF new_status NOT IN ('pending', 'paid', 'failed', 'cancelled', 'refunded') THEN
      RAISE EXCEPTION 'Invalid status: %. Must be one of: pending, paid, failed, cancelled, refunded', new_status;
    END IF;
    update_clauses := update_clauses || format('status = %L', new_status);
    
    -- If marking as paid, set paid_date
    IF new_status = 'paid' THEN
      update_clauses := update_clauses || 'paid_date = NOW()';
    END IF;
  END IF;

  -- Handle payment_method
  IF payment_method IS NOT NULL THEN
    update_clauses := update_clauses || format('payment_method = %L', payment_method);
  END IF;

  -- Handle transaction_id
  IF transaction_id IS NOT NULL THEN
    update_clauses := update_clauses || format('transaction_id = %L', transaction_id);
  END IF;

  -- Always update timestamps
  update_clauses := update_clauses || 'updated_at = NOW()';

  -- Execute the update
  EXECUTE format(
    'UPDATE payments SET %s WHERE id = %L RETURNING to_jsonb(payments.*)',
    array_to_string(update_clauses, ', '),
    payment_id
  ) INTO result;

  RETURN result;
END;
$$;

-- 3. Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION admin_update_payment(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_update_payment_status(UUID, TEXT, TEXT, TEXT) TO authenticated;

-- 4. Create or update RLS policies to allow proper payment operations
-- First, let's check if we need to create policies for payments

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own payments" ON payments;
DROP POLICY IF EXISTS "Users can create own payments" ON payments;
DROP POLICY IF EXISTS "Users can update own payments" ON payments;
DROP POLICY IF EXISTS "Admins can manage all payments" ON payments;
DROP POLICY IF EXISTS "Allow payment operations" ON payments;

-- Create comprehensive policies for payments
CREATE POLICY "Allow payment operations" ON payments
  FOR ALL
  TO authenticated
  USING (
    -- Allow if the current user is the patient who owns the payment
    patient_id = auth.uid()
    OR
    -- Allow if the current user is an admin
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
    OR
    -- Allow if the current user is a doctor/nurse associated with the payment through appointments or nurse requests
    EXISTS (
      SELECT 1 FROM appointments a 
      WHERE a.id = payments.appointment_id 
      AND a.doctor_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM nurse_requests nr 
      WHERE nr.id = payments.nurse_request_id 
      AND nr.nurse_id = auth.uid()
    )
  )
  WITH CHECK (
    -- Same conditions for the check
    patient_id = auth.uid()
    OR
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
    OR
    EXISTS (
      SELECT 1 FROM appointments a 
      WHERE a.id = payments.appointment_id 
      AND a.doctor_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM nurse_requests nr 
      WHERE nr.id = payments.nurse_request_id 
      AND nr.nurse_id = auth.uid()
    )
  );

-- 5. Ensure RLS is enabled on payments table
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- 6. Create a simple test function to verify everything works
CREATE OR REPLACE FUNCTION test_payment_update()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  test_payment_id UUID;
  result JSONB;
BEGIN
  -- Get a test payment (first payment)
  SELECT id INTO test_payment_id 
  FROM payments 
  LIMIT 1;
  
  IF test_payment_id IS NULL THEN
    RETURN 'No test payment found';
  END IF;

  -- Test the admin update function
  SELECT admin_update_payment_status(
    test_payment_id,
    'paid',
    'credit_card',
    'test_transaction_123'
  ) INTO result;

  RETURN 'Test successful: Payment ' || (result->>'id') || ' updated to ' || (result->>'status');
EXCEPTION
  WHEN OTHERS THEN
    RETURN 'Test failed: ' || SQLERRM;
END;
$$;

-- Grant execute permission for testing
GRANT EXECUTE ON FUNCTION test_payment_update() TO authenticated;

-- =====================================================
-- USAGE INSTRUCTIONS:
-- =====================================================
-- 1. Run this entire script in Supabase SQL Editor
-- 2. Test the functions with:
--    SELECT test_payment_update();
-- 3. The admin_update_payment function can be called from your app like:
--    supabase.rpc('admin_update_payment', {
--      payment_id: 'payment-uuid',
--      update_fields: { status: 'paid', payment_method: 'credit_card' }
--    })
-- 4. Or use the simpler admin_update_payment_status function:
--    supabase.rpc('admin_update_payment_status', {
--      payment_id: 'payment-uuid',
--      new_status: 'paid',
--      payment_method: 'credit_card',
--      transaction_id: 'txn_123'
--    })
-- =====================================================
