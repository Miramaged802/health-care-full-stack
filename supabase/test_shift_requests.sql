-- Test script for shift_requests table
-- Run this in Supabase SQL Editor to verify the table is working

-- Check if table exists
SELECT EXISTS (
   SELECT FROM information_schema.tables 
   WHERE table_schema = 'public'
   AND table_name = 'shift_requests'
);

-- Check table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'shift_requests'
ORDER BY ordinal_position;

-- Check constraints
SELECT conname, contype, pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'public.shift_requests'::regclass;

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes 
WHERE tablename = 'shift_requests';

-- Check RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'shift_requests';

-- Test insert (replace with actual nurse ID)
-- INSERT INTO public.shift_requests (
--   nurse_id,
--   shift_date,
--   start_time,
--   end_time,
--   shift_type,
--   department,
--   location,
--   max_patients,
--   priority,
--   status
-- ) VALUES (
--   '00000000-0000-0000-0000-000000000000', -- Replace with actual nurse ID
--   CURRENT_DATE + INTERVAL '1 day',
--   '08:00:00',
--   '16:00:00',
--   'Day Shift',
--   'Emergency Department',
--   'Main Hospital',
--   6,
--   'normal',
--   'pending'
-- );

-- Check current data
SELECT 
  id,
  nurse_id,
  shift_date,
  start_time,
  end_time,
  shift_type,
  department,
  location,
  max_patients,
  priority,
  status,
  requested_at,
  created_at
FROM public.shift_requests
ORDER BY requested_at DESC
LIMIT 10;

-- Test query that the application would use
SELECT 
  sr.*,
  p.full_name as nurse_name,
  p.email as nurse_email
FROM public.shift_requests sr
LEFT JOIN public.profiles p ON sr.nurse_id = p.id
WHERE sr.nurse_id = '00000000-0000-0000-0000-000000000000' -- Replace with actual nurse ID
ORDER BY sr.requested_at DESC; 