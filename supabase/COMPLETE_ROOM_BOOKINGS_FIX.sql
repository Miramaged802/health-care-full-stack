-- COMPLETE ROOM BOOKINGS FIX
-- Run this ENTIRE script in Supabase SQL Editor to fix all room_bookings issues

-- 1. First, let's check if the room_bookings table exists and its structure
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'room_bookings') THEN
        RAISE EXCEPTION 'room_bookings table does not exist. Please create it first.';
    END IF;
END $$;

-- 2. Check the current table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'room_bookings'
ORDER BY ordinal_position;

-- 3. Ensure the status column exists and has the correct type
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'room_bookings' AND column_name = 'status'
    ) THEN
        ALTER TABLE room_bookings ADD COLUMN status VARCHAR(20) DEFAULT 'pending';
    END IF;
END $$;

-- 4. Enable RLS on room_bookings
ALTER TABLE room_bookings ENABLE ROW LEVEL SECURITY;

-- 5. Drop ALL existing policies to start fresh
DROP POLICY IF EXISTS "Admins can view all room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Admins can update all room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Admins can insert room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Admins can delete room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Patients can view own room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Patients can create room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Patients can update own room bookings" ON room_bookings;
DROP POLICY IF EXISTS "Patients can delete own room bookings" ON room_bookings;

-- 6. Create comprehensive RLS policies for room_bookings

-- Admin policies - give full access to admins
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

-- Patient policies - patients can only access their own bookings
CREATE POLICY "Patients can view own room bookings" ON room_bookings
  FOR SELECT USING (patient_id = auth.uid());

CREATE POLICY "Patients can create room bookings" ON room_bookings
  FOR INSERT WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Patients can update own room bookings" ON room_bookings
  FOR UPDATE USING (patient_id = auth.uid());

CREATE POLICY "Patients can delete own room bookings" ON room_bookings
  FOR DELETE USING (patient_id = auth.uid());

-- 7. Verify the policies were created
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

-- 8. Check if there are any room bookings in the table
SELECT COUNT(*) as total_bookings FROM room_bookings;

-- 9. Show a sample booking to verify structure
SELECT * FROM room_bookings LIMIT 1;

-- 10. Test admin access (this should work if you're logged in as admin)
-- Uncomment the line below to test admin access to room_bookings
-- SELECT * FROM room_bookings LIMIT 5;
