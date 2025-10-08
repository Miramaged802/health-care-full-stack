-- =====================================================
-- COMPREHENSIVE FIX FOR FULL_NAME COLUMN ERROR
-- =====================================================
-- This script fixes the "column 'full_name' does not exist" error
-- إصلاح شامل لمشكلة عمود full_name
-- Run this in Supabase SQL Editor

-- Step 1: Check current database connection and table structure
DO $$
BEGIN
    RAISE NOTICE 'Starting comprehensive fix for full_name column error...';
    RAISE NOTICE 'Current database: %', current_database();
    RAISE NOTICE 'Current schema: %', current_schema();
END $$;

-- Step 2: Verify profiles table exists and check its structure
DO $$
DECLARE
    table_exists BOOLEAN;
    column_count INTEGER;
    col RECORD;
BEGIN
    -- Check if profiles table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) INTO table_exists;
    
    IF table_exists THEN
        RAISE NOTICE 'profiles table exists in public schema';
        
        -- Count columns in profiles table
        SELECT COUNT(*) INTO column_count
        FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public';
        
        RAISE NOTICE 'profiles table has % columns', column_count;
        
        -- List all columns in profiles table
        RAISE NOTICE 'Columns in profiles table:';
        FOR col IN 
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns 
            WHERE table_name = 'profiles' 
            AND table_schema = 'public'
            ORDER BY ordinal_position
        LOOP
            RAISE NOTICE '  - % (%)', col.column_name, col.data_type;
        END LOOP;
    ELSE
        RAISE NOTICE '❌ profiles table does not exist in public schema';
        RAISE EXCEPTION 'profiles table not found. Please check your database connection.';
    END IF;
END $$;

-- Step 3: Ensure full_name column exists with proper structure
DO $$
BEGIN
    -- Check if full_name column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
        AND table_schema = 'public'
    ) THEN
        -- Add full_name column
        ALTER TABLE public.profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE 'Added full_name column to profiles table';
    ELSE
        RAISE NOTICE 'full_name column already exists';
    END IF;
    
    -- Check if name column exists (for backward compatibility)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'name'
        AND table_schema = 'public'
    ) THEN
        -- Add name column
        ALTER TABLE public.profiles ADD COLUMN name TEXT;
        RAISE NOTICE 'Added name column to profiles table';
    ELSE
        RAISE NOTICE 'name column already exists';
    END IF;
END $$;

-- Step 4: Populate missing name values safely
DO $$
DECLARE
    updated_count INTEGER;
BEGIN
    -- Populate full_name if missing
    UPDATE public.profiles 
    SET full_name = COALESCE(full_name, name, email, 'User ' || SUBSTRING(id::text, 1, 8))
    WHERE full_name IS NULL OR full_name = '';
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated % profiles with full_name values', updated_count;
    
    -- Populate name if missing
    UPDATE public.profiles 
    SET name = COALESCE(name, full_name, email, 'User ' || SUBSTRING(id::text, 1, 8))
    WHERE name IS NULL OR name = '';
    
    GET DIAGNOSTICS updated_count = ROW_COUNT;
    RAISE NOTICE 'Updated % profiles with name values', updated_count;
END $$;

-- Step 5: Fix RLS policies to ensure full_name access
DO $$
BEGIN
    RAISE NOTICE 'Fixing RLS policies for profiles table...';
    
    -- Temporarily disable RLS to test access
    ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'Temporarily disabled RLS for testing';
    
    -- Test direct access to full_name column
    PERFORM COUNT(*) FROM public.profiles WHERE full_name IS NOT NULL;
    RAISE NOTICE 'Successfully accessed full_name column';
    
    -- Re-enable RLS
    ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'Re-enabled RLS';
    
    -- Drop existing problematic policies
    DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_select_public_policy" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_select_all_policy" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_select_anon_policy" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_delete_policy" ON public.profiles;
    
    RAISE NOTICE 'Dropped existing problematic policies';
    
    -- Create permissive policies for authenticated users
    CREATE POLICY "profiles_select_authenticated" ON public.profiles
        FOR SELECT USING (auth.role() = 'authenticated');
    
    CREATE POLICY "profiles_insert_authenticated" ON public.profiles
        FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    
    CREATE POLICY "profiles_update_own" ON public.profiles
        FOR UPDATE USING (auth.uid() = id);
    
    CREATE POLICY "profiles_delete_own" ON public.profiles
        FOR DELETE USING (auth.uid() = id);
    
    RAISE NOTICE 'Created new RLS policies for profiles table';
END $$;

-- Step 6: Create indexes for better performance
DO $$
BEGIN
    RAISE NOTICE 'Creating performance indexes...';
    
    CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON public.profiles(full_name);
    CREATE INDEX IF NOT EXISTS idx_profiles_name ON public.profiles(name);
    CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
    CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
    CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
    
    RAISE NOTICE 'Created performance indexes';
END $$;

-- Step 7: Create a function to ensure profile data consistency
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 8: Create trigger to maintain data consistency
DROP TRIGGER IF EXISTS trigger_ensure_profile_consistency ON public.profiles;
CREATE TRIGGER trigger_ensure_profile_consistency
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION ensure_profile_consistency();

DO $$
BEGIN
    RAISE NOTICE 'Created profile consistency trigger';
END $$;

-- Step 9: Create a view for consistent profile access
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
FROM public.profiles;

-- Step 10: Grant permissions
GRANT SELECT ON profiles_consistent TO authenticated;
GRANT SELECT ON profiles_consistent TO anon;

DO $$
BEGIN
    RAISE NOTICE 'Created profiles_consistent view';
END $$;

-- Step 11: Final verification
DO $$
DECLARE
    total_profiles INTEGER;
    profiles_with_full_name INTEGER;
    profiles_with_name INTEGER;
    test_query_result TEXT;
BEGIN
    -- Count total profiles
    SELECT COUNT(*) INTO total_profiles FROM public.profiles;
    
    -- Count profiles with full_name
    SELECT COUNT(*) INTO profiles_with_full_name FROM public.profiles WHERE full_name IS NOT NULL AND full_name != '';
    
    -- Count profiles with name
    SELECT COUNT(*) INTO profiles_with_name FROM public.profiles WHERE name IS NOT NULL AND name != '';
    
    -- Test a simple query with full_name
    BEGIN
        SELECT full_name INTO test_query_result FROM public.profiles LIMIT 1;
        RAISE NOTICE 'Test query with full_name successful';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Test query with full_name failed: %', SQLERRM;
    END;
    
    RAISE NOTICE '';
    RAISE NOTICE 'FINAL VERIFICATION RESULTS:';
    RAISE NOTICE '=====================================';
    RAISE NOTICE 'Total profiles: %', total_profiles;
    RAISE NOTICE 'Profiles with full_name: %', profiles_with_full_name;
    RAISE NOTICE 'Profiles with name: %', profiles_with_name;
    RAISE NOTICE '=====================================';
    
    IF profiles_with_full_name = total_profiles THEN
        RAISE NOTICE 'SUCCESS: All profiles have full_name values!';
    ELSE
        RAISE NOTICE 'WARNING: Some profiles are missing full_name values';
    END IF;
END $$;

-- Step 12: Show sample of profiles for verification
SELECT 
    'Sample Profiles' as status,
    id,
    email,
    full_name,
    name,
    role,
    is_active
FROM public.profiles
LIMIT 5;
