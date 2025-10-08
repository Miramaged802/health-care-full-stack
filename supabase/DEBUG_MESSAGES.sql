-- ===============================
-- MESSAGES DEBUG SCRIPT
-- ===============================
-- Run this to check the current state of your messages table

-- Check if messages table exists and its structure
SELECT 
    'Table Structure Check' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'messages' 
ORDER BY ordinal_position;

-- Check RLS status
SELECT 
    'RLS Status' as check_type,
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'messages';

-- Check existing policies
SELECT 
    'Active Policies' as check_type,
    policyname as policy_name,
    cmd as command_type,
    qual as using_clause,
    with_check as with_check_clause
FROM pg_policies 
WHERE tablename = 'messages';

-- Check existing messages
SELECT 
    'Message Data' as check_type,
    COUNT(*) as total_messages,
    COUNT(CASE WHEN is_read = true THEN 1 END) as read_messages,
    COUNT(CASE WHEN is_read = false THEN 1 END) as unread_messages
FROM messages;

-- Show recent messages (if any exist)
SELECT 
    'Recent Messages' as check_type,
    id,
    sender_id,
    recipient_id,
    subject,
    is_read,
    read_at,
    created_at
FROM messages 
ORDER BY created_at DESC 
LIMIT 5;

-- Check if we can insert a test message (this will help identify permission issues)
DO $$
DECLARE
    test_user_id UUID;
    test_message_id UUID;
BEGIN
    -- Try to get a user ID for testing
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Try to insert a test message
        INSERT INTO messages (
            sender_id,
            sender_role,
            recipient_id,
            recipient_role,
            subject,
            message,
            priority,
            is_read,
            sent_at,
            created_at,
            updated_at
        ) VALUES (
            test_user_id,
            'patient',
            test_user_id,
            'doctor',
            'Test Message',
            'This is a test message to check insert permissions',
            'normal',
            false,
            NOW(),
            NOW(),
            NOW()
        ) RETURNING id INTO test_message_id;
        
        RAISE NOTICE '✅ Test message insert: SUCCESS (ID: %)', test_message_id;
        
        -- Try to update the test message
        UPDATE messages 
        SET is_read = true, read_at = NOW() 
        WHERE id = test_message_id;
        
        RAISE NOTICE '✅ Test message update: SUCCESS';
        
        -- Clean up test message
        DELETE FROM messages WHERE id = test_message_id;
        RAISE NOTICE '✅ Test message cleanup: SUCCESS';
        
    ELSE
        RAISE NOTICE '⚠️ No users found for testing';
    END IF;
    
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '❌ Test message operations failed: %', SQLERRM;
END $$;

-- Final status
SELECT 
    'System Status' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN '✅ Table exists'
        ELSE '❌ Table missing'
    END as table_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'messages') THEN '✅ Policies exist'
        ELSE '❌ No policies'
    END as policy_status; 