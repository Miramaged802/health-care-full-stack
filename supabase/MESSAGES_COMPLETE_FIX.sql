-- 🚨 COMPREHENSIVE MESSAGES FIX 🚨
-- Copy this ENTIRE script and run it in Supabase SQL Editor
-- إصلاح شامل لنظام الرسائل

-- 1. Ensure messages table has correct structure
DO $$
BEGIN
    -- Check if messages table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        -- Add missing columns if they don't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sender_role') THEN
            ALTER TABLE messages ADD COLUMN sender_role VARCHAR(20) DEFAULT 'patient';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'recipient_role') THEN
            ALTER TABLE messages ADD COLUMN recipient_role VARCHAR(20) DEFAULT 'doctor';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sent_at') THEN
            ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'read_at') THEN
            ALTER TABLE messages ADD COLUMN read_at TIMESTAMP WITH TIME ZONE;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'status') THEN
            ALTER TABLE messages ADD COLUMN status VARCHAR(20) DEFAULT 'sent';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'priority') THEN
            ALTER TABLE messages ADD COLUMN priority VARCHAR(20) DEFAULT 'normal';
        END IF;
        
        -- Fix priority column type if it's enum
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'priority' AND data_type != 'character varying') THEN
            ALTER TABLE messages ALTER COLUMN priority TYPE VARCHAR(20) USING priority::text;
        END IF;
        
        -- Ensure message column exists (rename content if needed)
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'content') 
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'message') THEN
            ALTER TABLE messages RENAME COLUMN content TO message;
        END IF;
        
    ELSE
        -- Create messages table from scratch
        CREATE TABLE messages (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
            sender_role VARCHAR(20) NOT NULL DEFAULT 'patient',
            recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
            recipient_role VARCHAR(20) NOT NULL DEFAULT 'doctor',
            subject VARCHAR(200) NOT NULL,
            message TEXT NOT NULL,
            priority VARCHAR(20) DEFAULT 'normal',
            status VARCHAR(20) DEFAULT 'sent',
            is_read BOOLEAN DEFAULT FALSE,
            sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            read_at TIMESTAMP WITH TIME ZONE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            parent_message_id UUID REFERENCES messages(id) ON DELETE SET NULL
        );
    END IF;
END $$;

-- 2. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON messages(sent_at);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
CREATE INDEX IF NOT EXISTS idx_messages_priority ON messages(priority);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_read ON messages(recipient_id, is_read);

-- 3. Ensure all users have proper roles
UPDATE profiles 
SET role = 'patient' 
WHERE role IS NULL OR role = '';

-- 4. Create RLS policies for messages
DO $$
BEGIN
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "Users can view their own messages" ON messages;
    DROP POLICY IF EXISTS "Users can create messages" ON messages;
    DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
    
    -- Create new policies
    CREATE POLICY "Users can view their own messages" ON messages
        FOR SELECT USING (
            auth.uid() = sender_id OR auth.uid() = recipient_id
        );
    
    CREATE POLICY "Users can create messages" ON messages
        FOR INSERT WITH CHECK (
            auth.uid() = sender_id
        );
    
    CREATE POLICY "Users can update their own messages" ON messages
        FOR UPDATE USING (
            auth.uid() = sender_id OR auth.uid() = recipient_id
        );
    
    -- Enable RLS
    ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
END $$;

-- 5. Create function to update message read status
CREATE OR REPLACE FUNCTION mark_message_as_read(message_id UUID, user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE messages 
    SET is_read = TRUE, read_at = NOW()
    WHERE id = message_id AND recipient_id = user_id;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Create function to get messages with user details
CREATE OR REPLACE FUNCTION get_messages_with_users(user_id UUID)
RETURNS TABLE (
    id UUID,
    sender_id UUID,
    sender_role VARCHAR(20),
    sender_name VARCHAR(255),
    recipient_id UUID,
    recipient_role VARCHAR(20),
    recipient_name VARCHAR(255),
    subject VARCHAR(200),
    message TEXT,
    priority VARCHAR(20),
    status VARCHAR(20),
    is_read BOOLEAN,
    sent_at TIMESTAMP WITH TIME ZONE,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id,
        m.sender_id,
        m.sender_role,
        s.full_name as sender_name,
        m.recipient_id,
        m.recipient_role,
        r.full_name as recipient_name,
        m.subject,
        m.message,
        m.priority,
        m.status,
        m.is_read,
        m.sent_at,
        m.read_at,
        m.created_at,
        m.updated_at
    FROM messages m
    LEFT JOIN profiles s ON m.sender_id = s.id
    LEFT JOIN profiles r ON m.recipient_id = r.id
    WHERE m.sender_id = user_id OR m.recipient_id = user_id
    ORDER BY m.sent_at DESC, m.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Update existing messages to have proper roles if missing
UPDATE messages 
SET sender_role = COALESCE(sender_role, 'patient'),
    recipient_role = COALESCE(recipient_role, 'doctor'),
    sent_at = COALESCE(sent_at, created_at),
    status = COALESCE(status, 'sent'),
    priority = COALESCE(priority, 'normal')
WHERE sender_role IS NULL OR recipient_role IS NULL OR sent_at IS NULL OR status IS NULL OR priority IS NULL;

-- 8. Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_messages_updated_at ON messages;
CREATE TRIGGER trigger_messages_updated_at
    BEFORE UPDATE ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_messages_updated_at();

-- 9. Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON messages TO authenticated;
GRANT EXECUTE ON FUNCTION mark_message_as_read(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_messages_with_users(UUID) TO authenticated;

-- 10. Verify the fix
DO $$
DECLARE
    message_count INTEGER;
    user_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO message_count FROM messages;
    SELECT COUNT(*) INTO user_count FROM profiles WHERE role IS NOT NULL;
    
    RAISE NOTICE '✅ Messages fix completed successfully!';
    RAISE NOTICE '📊 Total messages: %', message_count;
    RAISE NOTICE '👥 Users with roles: %', user_count;
    RAISE NOTICE '🔧 Messages table structure updated';
    RAISE NOTICE '🔐 RLS policies configured';
    RAISE NOTICE '📈 Indexes created for performance';
END $$; 