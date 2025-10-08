-- 🔍 TEST PASSWORD AUDIT TABLE 🔍
-- Run this in Supabase SQL Editor to verify the table is working

-- 1. Check if table exists
SELECT 
    'Table exists' as check_type,
    COUNT(*) as count
FROM information_schema.tables 
WHERE table_name = 'password_audit_log' 
AND table_schema = 'public';

-- 2. Check table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'password_audit_log' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 3. Check indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'password_audit_log';

-- 4. Check RLS policies
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'password_audit_log';

-- 5. Test insert (replace USER_ID with an actual user ID from your profiles table)
-- First, get a user ID:
SELECT id, email FROM profiles LIMIT 1;

-- Then test insert (uncomment and replace USER_ID):
/*
INSERT INTO password_audit_log (
    user_id, 
    action, 
    status, 
    user_agent, 
    details
) VALUES (
    'REPLACE_WITH_ACTUAL_USER_ID'::uuid,
    'test_insert',
    'success',
    'test_user_agent',
    '{"test": true, "timestamp": "2024-01-15T10:00:00Z"}'::jsonb
);

-- Check if insert worked
SELECT 
    action,
    status,
    details,
    created_at
FROM password_audit_log 
WHERE action = 'test_insert'
ORDER BY created_at DESC;
*/

-- 6. Check current audit logs
SELECT 
    action,
    status,
    details,
    created_at,
    user_agent
FROM password_audit_log 
ORDER BY created_at DESC 
LIMIT 10;
