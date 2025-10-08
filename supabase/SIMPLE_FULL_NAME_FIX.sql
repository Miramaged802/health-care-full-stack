-- =====================================================
-- SIMPLE & ROBUST FIX FOR FULL_NAME COLUMN ERROR
-- =====================================================
-- This script is designed to be safe and handle existing data gracefully
-- Run this in Supabase SQL Editor

-- Step 1: Add full_name column if missing (safe operation)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
    ) THEN
        ALTER TABLE profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE '✅ Added full_name column to profiles table';
    ELSE
        RAISE NOTICE '✅ full_name column already exists';
    END IF;
END $$;

-- Step 2: Add name column if missing (safe operation)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'name'
    ) THEN
        ALTER TABLE profiles ADD COLUMN name TEXT;
        RAISE NOTICE '✅ Added name column to profiles table';
    ELSE
        RAISE NOTICE '✅ name column already exists';
    END IF;
END $$;

-- Step 3: Populate missing name values safely
UPDATE profiles 
SET full_name = COALESCE(full_name, name, email, 'User ' || SUBSTRING(id::text, 1, 8))
WHERE full_name IS NULL OR full_name = '';

UPDATE profiles 
SET name = COALESCE(name, full_name, email, 'User ' || SUBSTRING(id::text, 1, 8))
WHERE name IS NULL OR name = '';

-- Step 4: Ensure messages table has correct structure
DO $$
BEGIN
    -- Check if messages table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        RAISE NOTICE '✅ Messages table exists, checking columns...';
        
        -- Add missing columns safely
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sender_role') THEN
            ALTER TABLE messages ADD COLUMN sender_role VARCHAR(20) DEFAULT 'patient';
            RAISE NOTICE '✅ Added sender_role column';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'recipient_role') THEN
            ALTER TABLE messages ADD COLUMN recipient_role VARCHAR(20) DEFAULT 'doctor';
            RAISE NOTICE '✅ Added recipient_role column';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sent_at') THEN
            ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
            RAISE NOTICE '✅ Added sent_at column';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'read_at') THEN
            ALTER TABLE messages ADD COLUMN read_at TIMESTAMP WITH TIME ZONE;
            RAISE NOTICE '✅ Added read_at column';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'status') THEN
            ALTER TABLE messages ADD COLUMN status VARCHAR(20) DEFAULT 'sent';
            RAISE NOTICE '✅ Added status column';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'priority') THEN
            ALTER TABLE messages ADD COLUMN priority VARCHAR(20) DEFAULT 'normal';
            RAISE NOTICE '✅ Added priority column';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'is_read') THEN
            ALTER TABLE messages ADD COLUMN is_read BOOLEAN DEFAULT FALSE;
            RAISE NOTICE '✅ Added is_read column';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'updated_at') THEN
            ALTER TABLE messages ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
            RAISE NOTICE '✅ Added updated_at column';
        END IF;
        
        -- Handle content vs message column naming
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'content') 
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'message') THEN
            ALTER TABLE messages RENAME COLUMN content TO message;
            RAISE NOTICE '✅ Renamed content column to message';
        END IF;
        
        -- Ensure message column exists
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'message') THEN
            ALTER TABLE messages ADD COLUMN message TEXT NOT NULL DEFAULT '';
            RAISE NOTICE '✅ Added message column';
        END IF;
        
    ELSE
        RAISE NOTICE '❌ Messages table does not exist - creating it...';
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
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        RAISE NOTICE '✅ Created messages table from scratch';
    END IF;
END $$;

-- Step 5: Create indexes safely (IF NOT EXISTS handles duplicates)
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(name);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON messages(sent_at);

-- Step 6: Handle RLS policies safely
DO $$
BEGIN
    RAISE NOTICE '🔧 Checking RLS policies...';
    
    -- Check if RLS is enabled on profiles
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'profiles' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE '✅ Enabled RLS on profiles table';
    END IF;
    
    -- Check if RLS is enabled on messages
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE tablename = 'messages' 
        AND rowsecurity = true
    ) THEN
        ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE '✅ Enabled RLS on messages table';
    END IF;
    
    RAISE NOTICE '✅ RLS policies checked';
END $$;

-- Step 7: Final verification
DO $$
DECLARE
    column_exists BOOLEAN;
    record_count INTEGER;
    message_count INTEGER;
BEGIN
    -- Check if full_name column exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
    ) INTO column_exists;
    
    IF column_exists THEN
        RAISE NOTICE '✅ full_name column exists in profiles table';
        
        -- Count records with full_name populated
        SELECT COUNT(*) INTO record_count
        FROM profiles 
        WHERE full_name IS NOT NULL AND full_name != '';
        
        RAISE NOTICE '✅ % profiles have full_name populated', record_count;
        
        -- Count messages
        SELECT COUNT(*) INTO message_count
        FROM messages;
        
        RAISE NOTICE '✅ % messages in messages table', message_count;
        
    ELSE
        RAISE NOTICE '❌ full_name column still missing from profiles table';
    END IF;
END $$;

-- Final summary
SELECT 
    '🎉 Simple fix completed!' as status,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name,
    COUNT(name) as profiles_with_name,
    (SELECT COUNT(*) FROM messages) as total_messages
FROM profiles;
