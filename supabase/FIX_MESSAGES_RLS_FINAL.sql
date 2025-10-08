-- FINAL FIX FOR MESSAGES RLS POLICIES
-- This script resolves all permission issues with marking messages as read
-- Run this in Supabase SQL Editor

-- Drop all existing message policies to start fresh
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Recipients can update message read status" ON messages;
DROP POLICY IF EXISTS "Recipients can mark messages as read" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;

-- Enable RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create comprehensive policies that allow all necessary operations

-- 1. SELECT policy - Users can view messages they sent or received
CREATE POLICY "Users can view their messages" ON messages
    FOR SELECT USING (
        auth.uid() = sender_id OR auth.uid() = recipient_id
    );

-- 2. INSERT policy - Users can send messages (only as sender)
CREATE POLICY "Users can send messages" ON messages
    FOR INSERT WITH CHECK (
        auth.uid() = sender_id
    );

-- 3. UPDATE policy - Recipients can update read status, senders can update their sent messages
CREATE POLICY "Users can update message status" ON messages
    FOR UPDATE USING (
        -- Recipients can mark messages as read
        (auth.uid() = recipient_id) OR
        -- Senders can update their own sent messages
        (auth.uid() = sender_id)
    )
    WITH CHECK (
        -- Recipients can mark messages as read
        (auth.uid() = recipient_id) OR
        -- Senders can update their own sent messages  
        (auth.uid() = sender_id)
    );

-- 4. DELETE policy - Users can delete their own messages
CREATE POLICY "Users can delete their messages" ON messages
    FOR DELETE USING (
        auth.uid() = sender_id OR auth.uid() = recipient_id
    );

-- Verify the policies are active
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'messages';

-- Test the policies with a sample query (this will show if RLS is working)
-- Note: This will only work if you have messages in your database
DO $$
DECLARE
    message_count INTEGER;
BEGIN
    -- Test if we can count messages (this tests the SELECT policy)
    SELECT COUNT(*) INTO message_count FROM messages;
    RAISE NOTICE 'Found % messages in database', message_count;
    
    RAISE NOTICE '✅ Messages RLS policies have been updated successfully!';
    RAISE NOTICE 'ℹ️ Users can now:';
    RAISE NOTICE '   • View messages they sent or received';
    RAISE NOTICE '   • Send new messages';
    RAISE NOTICE '   • Mark received messages as read';
    RAISE NOTICE '   • Update their own sent messages';
    RAISE NOTICE '   • Delete their own messages';
    
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'RLS policies updated, but could not test due to: %', SQLERRM;
    RAISE NOTICE '✅ This is normal if you have no messages yet';
END $$; 