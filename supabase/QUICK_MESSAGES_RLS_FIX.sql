 -- QUICK FIX FOR MESSAGES RLS POLICIES
-- Run this in Supabase SQL Editor to fix 406 errors when marking messages as read

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Recipients can update message read status" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;

-- Create a comprehensive update policy that allows recipients to mark messages as read
CREATE POLICY "Recipients can mark messages as read" ON messages
    FOR UPDATE USING (
        recipient_id = auth.uid() 
        AND (
            -- Only allow updating read status fields
            OLD.sender_id = NEW.sender_id 
            AND OLD.recipient_id = NEW.recipient_id 
            AND OLD.subject = NEW.subject 
            AND OLD.message = NEW.message
        )
    );

-- Ensure the view policy is correct
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
CREATE POLICY "Users can view own messages" ON messages
    FOR SELECT USING (
        sender_id = auth.uid() 
        OR recipient_id = auth.uid()
    );

-- Ensure insert policy is correct  
DROP POLICY IF EXISTS "Users can send messages" ON messages;
CREATE POLICY "Users can send messages" ON messages
    FOR INSERT WITH CHECK (sender_id = auth.uid());

-- Verify RLS is enabled
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ Messages RLS policies fixed!';
    RAISE NOTICE '📬 Users can now mark messages as read without 406 errors';
END $$;