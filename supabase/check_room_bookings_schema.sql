-- Check Room Bookings Table Structure
-- Run this in Supabase SQL Editor

-- Check if the table exists
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_name = 'room_bookings';

-- Check the table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'room_bookings'
ORDER BY ordinal_position;

-- Check if RLS is enabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'room_bookings';

-- Check existing RLS policies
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

-- Check if there are any room bookings in the table
SELECT COUNT(*) as total_bookings FROM room_bookings;

-- Check a sample booking to see the structure
SELECT * FROM room_bookings LIMIT 1;
