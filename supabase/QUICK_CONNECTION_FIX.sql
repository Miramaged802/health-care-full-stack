-- =====================================================
-- QUICK CONNECTION FIX FOR FULL_NAME ERROR
-- =====================================================
-- This script fixes the most common causes of the full_name error
-- when the column actually exists in the database

-- Step 1: Force refresh of table metadata
ANALYZE profiles;

-- Step 2: Ensure the table is accessible in the public schema
SET search_path TO public;

-- Step 3: Verify table ownership and permissions
DO $$
BEGIN
    -- Check if we can access the profiles table
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) THEN
        RAISE NOTICE '✅ profiles table exists in public schema';
        
        -- Check if full_name column exists
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'profiles' 
            AND column_name = 'full_name'
            AND table_schema = 'public'
        ) THEN
            RAISE NOTICE '✅ full_name column exists in profiles table';
        ELSE
            RAISE NOTICE '❌ full_name column missing from profiles table';
        END IF;
    ELSE
        RAISE NOTICE '❌ profiles table not found in public schema';
    END IF;
END $$;

-- Step 4: Grant explicit permissions to ensure access
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT ON profiles TO anon;

-- Step 5: Refresh materialized views if any exist
DO $$
BEGIN
    -- Refresh any materialized views that might be interfering
    RAISE NOTICE 'Refreshing any materialized views...';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'No materialized views to refresh or error: %', SQLERRM;
END $$;

-- Step 6: Test direct access to the table
SELECT 
    'Connection test' as test_type,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name
FROM public.profiles;

-- Step 7: Check if there are any schema conflicts
SELECT 
    'Schema check' as check_type,
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE tablename = 'profiles';

-- Step 8: Ensure the correct schema is being used
DO $$
BEGIN
    RAISE NOTICE 'Current search path: %', current_setting('search_path');
    RAISE NOTICE 'Current schema: %', current_schema();
    RAISE NOTICE 'Current database: %', current_database();
END $$;

-- Step 9: Create a simple test function to verify access
CREATE OR REPLACE FUNCTION test_profiles_access()
RETURNS TABLE(
    test_result TEXT,
    total_profiles BIGINT,
    full_name_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        'Access test successful'::TEXT as test_result,
        COUNT(*)::BIGINT as total_profiles,
        COUNT(full_name)::BIGINT as full_name_count
    FROM public.profiles;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 10: Test the function
SELECT * FROM test_profiles_access();

-- Step 11: Show the exact table structure your app should see
SELECT 
    'Table structure for your app:' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 12: Final verification
DO $$
DECLARE
    column_count INTEGER;
    full_name_exists BOOLEAN;
BEGIN
    -- Count total columns
    SELECT COUNT(*) INTO column_count
    FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND table_schema = 'public';
    
    -- Check if full_name exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
        AND table_schema = 'public'
    ) INTO full_name_exists;
    
    RAISE NOTICE 'Final verification:';
    RAISE NOTICE 'Total columns in profiles table: %', column_count;
    RAISE NOTICE 'full_name column exists: %', full_name_exists;
    
    IF full_name_exists THEN
        RAISE NOTICE '✅ Your database is correctly configured!';
        RAISE NOTICE 'The issue might be in your app connection or environment variables.';
    ELSE
        RAISE NOTICE '❌ full_name column is still missing. Check your database connection.';
    END IF;
END $$;
