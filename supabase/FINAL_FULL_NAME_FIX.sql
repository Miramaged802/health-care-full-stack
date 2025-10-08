-- =====================================================
-- FINAL COMPREHENSIVE FIX FOR FULL_NAME COLUMN ERROR
-- =====================================================
-- Run this in Supabase SQL Editor to fix all full_name issues
-- إصلاح شامل لمشكلة عمود full_name

-- Step 1: Ensure profiles table has correct structure
DO $$
BEGIN
    RAISE NOTICE '🔧 Starting comprehensive profiles table fix...';
    
    -- Add full_name column if missing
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
    
    -- Add name column if missing (for backward compatibility)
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

-- Step 2: Populate missing name values
UPDATE profiles 
SET full_name = COALESCE(full_name, name, email, 'User ' || SUBSTRING(id::text, 1, 8))
WHERE full_name IS NULL OR full_name = '';

UPDATE profiles 
SET name = COALESCE(name, full_name, email, 'User ' || SUBSTRING(id::text, 1, 8))
WHERE name IS NULL OR name = '';

-- Step 3: Ensure messages table has correct structure
DO $$
BEGIN
    RAISE NOTICE '🔧 Fixing messages table structure...';
    
    -- Check if messages table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        RAISE NOTICE '✅ Messages table exists, checking columns...';
        
        -- Add missing columns if they don't exist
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

-- Step 4: Create proper indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(name);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON profiles(is_active);

CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON messages(sent_at);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);

-- Step 5: Update RLS policies to ensure proper access
DO $$
BEGIN
    RAISE NOTICE '🔧 Updating RLS policies...';
    
    -- Drop existing policies first to avoid conflicts
    DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
    
    -- Create permissive policies for authenticated users
    CREATE POLICY "Users can view all profiles" ON profiles
        FOR SELECT USING (auth.role() = 'authenticated');
    
    CREATE POLICY "Users can update own profile" ON profiles
        FOR UPDATE USING (auth.uid() = id);
    
    CREATE POLICY "Users can insert own profile" ON profiles
        FOR INSERT WITH CHECK (auth.uid() = id);
    
    RAISE NOTICE '✅ Updated RLS policies for profiles table';
    
    -- Ensure messages table has proper policies
    DROP POLICY IF EXISTS "Users can view messages" ON messages;
    DROP POLICY IF EXISTS "Users can insert messages" ON messages;
    DROP POLICY IF EXISTS "Users can update messages" ON messages;
    
    CREATE POLICY "Users can view messages" ON messages
        FOR SELECT USING (
            auth.uid() = sender_id OR auth.uid() = recipient_id
        );
    
    CREATE POLICY "Users can insert messages" ON messages
        FOR INSERT WITH CHECK (auth.uid() = sender_id);
    
    CREATE POLICY "Users can update messages" ON messages
        FOR UPDATE USING (auth.uid() = recipient_id);
    
    RAISE NOTICE '✅ Updated RLS policies for messages table';
END $$;

-- Step 6: Create a function to ensure profile data consistency
CREATE OR REPLACE FUNCTION ensure_profile_consistency()
RETURNS TRIGGER AS $$
BEGIN
    -- Ensure full_name is always populated
    IF NEW.full_name IS NULL OR NEW.full_name = '' THEN
        NEW.full_name = COALESCE(NEW.name, NEW.email, 'Unknown User');
    END IF;
    
    -- Ensure name is populated for backward compatibility
    IF NEW.name IS NULL OR NEW.name = '' THEN
        NEW.name = NEW.full_name;
    END IF;
    
    -- Ensure email is always lowercase
    IF NEW.email IS NOT NULL THEN
        NEW.email = LOWER(NEW.email);
    END IF;
    
    -- Set updated_at timestamp
    NEW.updated_at = NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Create trigger to maintain data consistency
DROP TRIGGER IF EXISTS trigger_ensure_profile_consistency ON profiles;
CREATE TRIGGER trigger_ensure_profile_consistency
    BEFORE INSERT OR UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION ensure_profile_consistency();

-- Step 8: Create a view for consistent profile access
CREATE OR REPLACE VIEW profiles_consistent AS
SELECT 
    id,
    COALESCE(full_name, name, email, 'Unknown User') as display_name,
    full_name,
    name,
    email,
    role,
    phone,
    date_of_birth,
    avatar_url,
    is_active,
    created_at,
    updated_at
FROM profiles;

-- Step 9: Grant permissions
GRANT SELECT ON profiles_consistent TO authenticated;
GRANT SELECT ON profiles_consistent TO anon;

-- Step 10: Update existing profiles to ensure data consistency
UPDATE profiles 
SET 
    full_name = COALESCE(full_name, name, email, 'User ' || SUBSTRING(id::text, 1, 8)),
    name = COALESCE(name, full_name, email, 'User ' || SUBSTRING(id::text, 1, 8))
WHERE full_name IS NULL OR name IS NULL OR full_name = '' OR name = '';

-- Step 11: Final verification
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

-- Step 12: Create a test function to verify the fix
CREATE OR REPLACE FUNCTION test_profile_fix()
RETURNS TEXT AS $$
DECLARE
    test_user_id UUID;
    test_result TEXT;
BEGIN
    -- Create a test profile
    INSERT INTO profiles (id, email, role, full_name, name)
    VALUES (gen_random_uuid(), 'test@example.com', 'patient', 'Test User', 'Test User')
    RETURNING id INTO test_user_id;
    
    -- Test the profiles_consistent view
    SELECT display_name INTO test_result
    FROM profiles_consistent
    WHERE id = test_user_id;
    
    -- Clean up test data
    DELETE FROM profiles WHERE id = test_user_id;
    
    RETURN 'Profile fix test successful. Test user display name: ' || test_result;
END;
$$ LANGUAGE plpgsql;

-- Step 13: Record this migration
CREATE TABLE IF NOT EXISTS schema_migrations (
    id SERIAL PRIMARY KEY,
    migration_name TEXT NOT NULL,
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    status TEXT DEFAULT 'applied'
);

INSERT INTO schema_migrations (migration_name, status)
VALUES ('FINAL_FULL_NAME_FIX', 'applied')
ON CONFLICT DO NOTHING;

-- Final verification
SELECT 
    '🎉 Schema fix completed successfully!' as status,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name,
    COUNT(name) as profiles_with_name,
    (SELECT COUNT(*) FROM messages) as total_messages
FROM profiles;
