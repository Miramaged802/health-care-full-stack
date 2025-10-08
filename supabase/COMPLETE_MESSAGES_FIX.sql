-- ====================================
-- COMPLETE MESSAGES TABLE FIX
-- ====================================
-- This script ensures messages work properly with read status updates
-- Run this in your Supabase SQL Editor

-- Step 1: Enable RLS and drop existing policies
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Drop all existing message policies to start fresh
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
DROP POLICY IF EXISTS "Users can view their messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Recipients can update message read status" ON messages;
DROP POLICY IF EXISTS "Recipients can mark messages as read" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;
DROP POLICY IF EXISTS "Users can update message status" ON messages;
DROP POLICY IF EXISTS "Users can delete their messages" ON messages;

-- Step 2: Create comprehensive RLS policies

-- SELECT policy: Users can view messages they sent or received
CREATE POLICY "messages_select_policy" ON messages
    FOR SELECT USING (
        auth.uid() = sender_id OR auth.uid() = recipient_id
    );

-- INSERT policy: Users can send messages (only as sender)
CREATE POLICY "messages_insert_policy" ON messages
    FOR INSERT WITH CHECK (
        auth.uid() = sender_id
    );

-- UPDATE policy: Only recipients can mark messages as read
CREATE POLICY "messages_update_policy" ON messages
    FOR UPDATE USING (
        auth.uid() = recipient_id
    )
    WITH CHECK (
        auth.uid() = recipient_id AND 
        -- Ensure only read-related fields can be updated by recipients
        (
            OLD.sender_id = NEW.sender_id AND
            OLD.recipient_id = NEW.recipient_id AND
            OLD.sender_role = NEW.sender_role AND
            OLD.recipient_role = NEW.recipient_role AND
            OLD.subject = NEW.subject AND
            OLD.message = NEW.message AND
            OLD.priority = NEW.priority AND
            OLD.status = NEW.status AND
            OLD.sent_at = NEW.sent_at
        )
    );

-- DELETE policy: Users can delete messages they sent or received
CREATE POLICY "messages_delete_policy" ON messages
    FOR DELETE USING (
        auth.uid() = sender_id OR auth.uid() = recipient_id
    );

-- Step 3: Create enhanced function for marking messages as read
CREATE OR REPLACE FUNCTION mark_message_as_read_enhanced(
    message_id UUID,
    user_id UUID
)
RETURNS TABLE (
    id UUID,
    is_read BOOLEAN,
    read_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
) AS $$
DECLARE
    message_exists BOOLEAN;
    is_recipient BOOLEAN;
BEGIN
    -- Check if message exists and user is the recipient
    SELECT EXISTS(
        SELECT 1 FROM messages 
        WHERE messages.id = message_id
    ) INTO message_exists;
    
    SELECT EXISTS(
        SELECT 1 FROM messages 
        WHERE messages.id = message_id AND recipient_id = user_id
    ) INTO is_recipient;
    
    -- Raise error if message doesn't exist
    IF NOT message_exists THEN
        RAISE EXCEPTION 'Message not found';
    END IF;
    
    -- Raise error if user is not the recipient
    IF NOT is_recipient THEN
        RAISE EXCEPTION 'You can only mark your own received messages as read';
    END IF;
    
    -- Update the message and return the updated fields
    UPDATE messages 
    SET 
        is_read = TRUE,
        read_at = COALESCE(read_at, NOW()),
        updated_at = NOW()
    WHERE messages.id = message_id AND recipient_id = user_id;
    
    -- Return the updated message data
    RETURN QUERY
    SELECT 
        messages.id,
        messages.is_read,
        messages.read_at,
        messages.updated_at
    FROM messages 
    WHERE messages.id = message_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_sender_recipient ON messages(sender_id, recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_read ON messages(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_messages_created_at_desc ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at_desc ON messages(sent_at DESC);

-- Step 5: Grant necessary permissions
GRANT EXECUTE ON FUNCTION mark_message_as_read_enhanced(UUID, UUID) TO authenticated;

-- Step 6: Verify table structure and constraints
DO $$
BEGIN
    -- Check if required columns exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'messages' AND column_name = 'is_read'
    ) THEN
        ALTER TABLE messages ADD COLUMN is_read BOOLEAN DEFAULT FALSE;
        RAISE NOTICE '✅ Added is_read column';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'messages' AND column_name = 'read_at'
    ) THEN
        ALTER TABLE messages ADD COLUMN read_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE '✅ Added read_at column';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'messages' AND column_name = 'sent_at'
    ) THEN
        ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added sent_at column';
    END IF;
END $$;

-- Step 7: Update any existing messages without proper timestamps
UPDATE messages 
SET 
    sent_at = COALESCE(sent_at, created_at),
    updated_at = COALESCE(updated_at, created_at)
WHERE sent_at IS NULL OR updated_at IS NULL;

-- Step 8: Verification and status check
DO $$
DECLARE
    policy_count INTEGER;
    message_count INTEGER;
BEGIN
    -- Count policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies 
    WHERE tablename = 'messages';
    
    -- Count messages
    SELECT COUNT(*) INTO message_count
    FROM messages;
    
    -- Report status
    RAISE NOTICE '=== MESSAGES TABLE FIX COMPLETED ===';
    RAISE NOTICE '✅ RLS Policies: % active', policy_count;
    RAISE NOTICE '✅ Messages in database: %', message_count;
    RAISE NOTICE '✅ Enhanced mark-as-read function created';
    RAISE NOTICE '✅ Performance indexes created';
    RAISE NOTICE '';
    RAISE NOTICE '🔧 Next steps:';
    RAISE NOTICE '1. Test marking messages as read';
    RAISE NOTICE '2. Verify read status persists after page refresh';
    RAISE NOTICE '3. Test reply functionality';
    RAISE NOTICE '';
    RAISE NOTICE '📱 Ready to use! Messages should now work properly.';
END $$; 