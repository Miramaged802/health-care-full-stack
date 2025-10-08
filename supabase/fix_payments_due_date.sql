-- ===================================================================
-- QUICK FIX: Add missing due_date column to payments table
-- ===================================================================
-- Run this in your Supabase SQL Editor if you just need to fix the payments issue

-- Add missing columns to payments table
ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS due_date date;

ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS appointment_id uuid;

ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'pending';

ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS paid_date timestamp with time zone;

-- Update existing payments with default values
UPDATE public.payments 
SET due_date = CURRENT_DATE 
WHERE due_date IS NULL;

UPDATE public.payments 
SET payment_method = 'pending' 
WHERE payment_method IS NULL;

-- Add foreign key constraint for appointment_id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'payments_appointment_id_fkey' 
        AND table_name = 'payments'
    ) THEN
        ALTER TABLE public.payments 
        ADD CONSTRAINT payments_appointment_id_fkey 
        FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;
        RAISE NOTICE '✅ Appointment foreign key constraint created';
    ELSE
        RAISE NOTICE '⚠️ Appointment foreign key constraint already exists';
    END IF;
END $$;

-- Verify the column was added
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' 
    AND column_name = 'due_date'
  ) THEN
    RAISE NOTICE '✅ due_date column added successfully to payments table!';
    RAISE NOTICE '📋 You can now create appointments with payments';
  ELSE
    RAISE EXCEPTION '❌ Failed to add due_date column';
  END IF;
END $$;
