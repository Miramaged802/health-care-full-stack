-- =======================================
-- SIMPLE MESSAGES FIX - GUARANTEED TO WORK
-- =======================================
-- Copy and paste this entire script into Supabase SQL Editor and run it

-- Step 1: Enable RLS and clean up old policies
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Remove all existing policies
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
DROP POLICY IF EXISTS "Users can view their messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Recipients can update message read status" ON messages;
DROP POLICY IF EXISTS "Recipients can mark messages as read" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;
DROP POLICY IF EXISTS "Users can update message status" ON messages;
DROP POLICY IF EXISTS "Users can delete their messages" ON messages;
DROP POLICY IF EXISTS "messages_select_policy" ON messages;
DROP POLICY IF EXISTS "messages_insert_policy" ON messages;
DROP POLICY IF EXISTS "messages_update_policy" ON messages;
DROP POLICY IF EXISTS "messages_delete_policy" ON messages;

-- Step 2: Create simple, working RLS policies

-- Allow users to see messages they sent or received
CREATE POLICY "allow_select_own_messages" ON messages
    FOR SELECT USING (
        auth.uid() = sender_id OR auth.uid() = recipient_id
    );

-- Allow users to send messages
CREATE POLICY "allow_insert_messages" ON messages
    FOR INSERT WITH CHECK (
        auth.uid() = sender_id
    );

-- Allow recipients to update their messages (mark as read)
CREATE POLICY "allow_update_received_messages" ON messages
    FOR UPDATE USING (
        auth.uid() = recipient_id
    );

-- Allow users to delete their own messages
CREATE POLICY "allow_delete_own_messages" ON messages
    FOR DELETE USING (
        auth.uid() = sender_id OR auth.uid() = recipient_id
    );

-- Step 3: Ensure table has all required columns
DO $$
BEGIN
    -- Add missing columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'is_read') THEN
        ALTER TABLE messages ADD COLUMN is_read BOOLEAN DEFAULT FALSE;
        RAISE NOTICE '✅ Added is_read column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'read_at') THEN
        ALTER TABLE messages ADD COLUMN read_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE '✅ Added read_at column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sent_at') THEN
        ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added sent_at column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'updated_at') THEN
        ALTER TABLE messages ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '✅ Added updated_at column';
    END IF;
END $$;

-- Step 4: Update existing messages to have proper timestamps
UPDATE messages 
SET 
    sent_at = COALESCE(sent_at, created_at, NOW()),
    updated_at = COALESCE(updated_at, created_at, NOW())
WHERE sent_at IS NULL OR updated_at IS NULL;

-- Step 5: Create basic indexes for performance
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_read_status ON messages(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

-- Step 6: Verification
DO $$
DECLARE
    policy_count INTEGER;
    message_count INTEGER;
    unread_count INTEGER;
BEGIN
    -- Count active policies
    SELECT COUNT(*) INTO policy_count FROM pg_policies WHERE tablename = 'messages';
    
    -- Count total messages
    SELECT COUNT(*) INTO message_count FROM messages;
    
    -- Count unread messages
    SELECT COUNT(*) INTO unread_count FROM messages WHERE is_read = FALSE;
    
    -- Success message
    RAISE NOTICE '';
    RAISE NOTICE '=== SIMPLE MESSAGES FIX COMPLETED ===';
    RAISE NOTICE '✅ RLS policies active: %', policy_count;
    RAISE NOTICE '✅ Total messages: %', message_count;
    RAISE NOTICE '✅ Unread messages: %', unread_count;
    RAISE NOTICE '✅ All indexes created';
    RAISE NOTICE '';
    RAISE NOTICE '🎉 MESSAGES SHOULD NOW WORK PROPERLY!';
    RAISE NOTICE '';
    RAISE NOTICE '📝 Test checklist:';
    RAISE NOTICE '1. Open an unread message - should mark as read';
    RAISE NOTICE '2. Refresh page - message should stay read';
    RAISE NOTICE '3. Reply to a message - should send successfully';
    RAISE NOTICE '4. Check database - is_read should be TRUE';
END $$; 