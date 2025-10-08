-- Fix Room Bookings RLS Policies for Admin Access
-- Run this in Supabase SQL Editor

-- First, let's check if the room_bookings table exists and has RLS enabled
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'room_bookings') THEN
        RAISE EXCEPTION 'room_bookings table does not exist';
    END IF;
END $$;

-- Enable RLS on room_bookings if not already enabled
ALTER TABLE room_bookings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can view all room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Admins can update all room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Patients can view own room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Patients can create room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Patients can update own room bookings" ON room_bookings;

-- Create comprehensive RLS policies for room_bookings
-- Admin policies
CREATE POLICY "Admins can view all room bookings" ON room_bookings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update all room bookings" ON room_bookings
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can insert room bookings" ON room_bookings
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can delete room bookings" ON room_bookings
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Patient policies
CREATE POLICY "Patients can view own room bookings" ON room_bookings
  FOR SELECT USING (patient_id = auth.uid());

CREATE POLICY "Patients can create room bookings" ON room_bookings
  FOR INSERT WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Patients can update own room bookings" ON room_bookings
  FOR UPDATE USING (patient_id = auth.uid());

-- Verify the policies were created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'room_bookings'
ORDER BY policyname;
