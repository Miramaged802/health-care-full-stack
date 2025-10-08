-- 🧪 TEST MESSAGES FIX 🧪
-- Run this script to test the messages functionality
-- اختبار إصلاح الرسائل

-- 1. Check messages table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'messages' 
ORDER BY ordinal_position;

-- 2. Check if all users have roles
SELECT 
    role,
    COUNT(*) as user_count
FROM profiles 
GROUP BY role;

-- 3. Check messages with sender/recipient details
SELECT 
    m.id,
    m.subject,
    m.sender_role,
    s.full_name as sender_name,
    m.recipient_role,
    r.full_name as recipient_name,
    m.sent_at,
    m.is_read
FROM messages m
LEFT JOIN profiles s ON m.sender_id = s.id
LEFT JOIN profiles r ON m.recipient_id = r.id
ORDER BY m.sent_at DESC
LIMIT 10;

-- 4. Test the get_messages_with_users function
SELECT * FROM get_messages_with_users(
    (SELECT id FROM profiles WHERE role = 'nurse' LIMIT 1)
) LIMIT 5;

-- 5. Check RLS policies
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
WHERE tablename = 'messages';

-- 6. Check indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'messages';

-- 7. Test message creation (if you have test data)
-- This would be done through the application, but we can check the structure
SELECT 
    'Messages table is ready for testing' as status,
    COUNT(*) as total_messages,
    COUNT(CASE WHEN sender_role IS NOT NULL THEN 1 END) as messages_with_sender_role,
    COUNT(CASE WHEN recipient_role IS NOT NULL THEN 1 END) as messages_with_recipient_role
FROM messages; 