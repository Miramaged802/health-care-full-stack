-- =====================================================
-- QUICK FIX FOR FULL_NAME COLUMN ERROR
-- =====================================================
-- Run this in Supabase SQL Editor to fix the error immediately

-- Step 1: Add full_name column if missing
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
    ) THEN
        ALTER TABLE profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE 'Added full_name column to profiles table';
    ELSE
        RAISE NOTICE 'full_name column already exists';
    END IF;
END $$;

-- Step 2: Add name column if missing (for backward compatibility)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'name'
    ) THEN
        ALTER TABLE profiles ADD COLUMN name TEXT;
        RAISE NOTICE 'Added name column to profiles table';
    ELSE
        RAISE NOTICE 'name column already exists';
    END IF;
END $$;

-- Step 3: Populate missing full_name values
UPDATE profiles 
SET full_name = COALESCE(name, email, 'Unknown User')
WHERE full_name IS NULL OR full_name = '';

-- Step 4: Populate missing name values
UPDATE profiles 
SET name = COALESCE(full_name, email, 'Unknown User')
WHERE name IS NULL OR name = '';

-- Step 5: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(name);

-- Step 6: Verify the fix
SELECT 
    'Fix completed!' as status,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name,
    COUNT(name) as profiles_with_name
FROM profiles;
