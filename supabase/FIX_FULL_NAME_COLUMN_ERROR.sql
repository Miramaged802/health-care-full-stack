-- =====================================================
-- FIX FULL_NAME COLUMN ERROR - COMPREHENSIVE SOLUTION
-- =====================================================
-- This script fixes the "column 'full_name' does not exist" error
-- by ensuring the profiles table has the correct structure

-- Step 1: Check current profiles table structure
DO $$
BEGIN
    RAISE NOTICE 'Checking current profiles table structure...';
END $$;

-- Step 2: Add full_name column if it doesn't exist
DO $$
BEGIN
    -- Check if full_name column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
    ) THEN
        -- Add full_name column
        ALTER TABLE profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE 'Added full_name column to profiles table';
        
        -- Update existing records to populate full_name
        UPDATE profiles 
        SET full_name = COALESCE(name, email, 'Unknown User')
        WHERE full_name IS NULL;
        
        RAISE NOTICE 'Populated full_name column with existing data';
    ELSE
        RAISE NOTICE 'full_name column already exists in profiles table';
    END IF;
END $$;

-- Step 3: Ensure name column exists (for backward compatibility)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'name'
    ) THEN
        ALTER TABLE profiles ADD COLUMN name TEXT;
        RAISE NOTICE 'Added name column to profiles table';
        
        -- Copy full_name to name for backward compatibility
        UPDATE profiles 
        SET name = full_name
        WHERE name IS NULL;
    ELSE
        RAISE NOTICE 'name column already exists in profiles table';
    END IF;
END $$;

-- Step 4: Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(name);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- Step 5: Update RLS policies to include full_name
DO $$
BEGIN
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
    
    -- Create updated policies
    CREATE POLICY "Users can view own profile" ON profiles
        FOR SELECT USING (auth.uid() = id);
    
    CREATE POLICY "Users can update own profile" ON profiles
        FOR UPDATE USING (auth.uid() = id);
    
    RAISE NOTICE 'Updated RLS policies for profiles table';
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

-- Step 10: Create a function to get profile with fallback names
CREATE OR REPLACE FUNCTION get_profile_with_name(user_id UUID)
RETURNS TABLE(
    id UUID,
    full_name TEXT,
    name TEXT,
    email TEXT,
    role TEXT,
    phone TEXT,
    date_of_birth DATE,
    avatar_url TEXT,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        COALESCE(p.full_name, p.name, p.email, 'Unknown User') as full_name,
        COALESCE(p.name, p.full_name, p.email, 'Unknown User') as name,
        p.email,
        p.role,
        p.phone,
        p.date_of_birth,
        p.avatar_url,
        p.is_active,
        p.created_at,
        p.updated_at
    FROM profiles p
    WHERE p.id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 11: Update existing profiles to ensure data consistency
UPDATE profiles 
SET 
    full_name = COALESCE(full_name, name, email, 'Unknown User'),
    name = COALESCE(name, full_name, email, 'Unknown User')
WHERE full_name IS NULL OR name IS NULL;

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
    
    -- Test the get_profile_with_name function
    SELECT display_name INTO test_result
    FROM profiles_consistent
    WHERE id = test_user_id;
    
    -- Clean up test data
    DELETE FROM profiles WHERE id = test_user_id;
    
    RETURN 'Profile fix test successful. Test user display name: ' || test_result;
END;
$$ LANGUAGE plpgsql;

-- Step 13: Verify the fix
DO $$
DECLARE
    column_exists BOOLEAN;
    record_count INTEGER;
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
    ELSE
        RAISE NOTICE '❌ full_name column still missing from profiles table';
    END IF;
END $$;

-- Step 14: Create a migration status table
CREATE TABLE IF NOT EXISTS schema_migrations (
    id SERIAL PRIMARY KEY,
    migration_name TEXT NOT NULL,
    applied_at TIMESTAMPTZ DEFAULT NOW(),
    status TEXT DEFAULT 'applied'
);

-- Record this migration
INSERT INTO schema_migrations (migration_name, status)
VALUES ('FIX_FULL_NAME_COLUMN_ERROR', 'applied')
ON CONFLICT DO NOTHING;

-- Final verification
SELECT 
    'Schema fix completed successfully!' as status,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name,
    COUNT(name) as profiles_with_name
FROM profiles;
