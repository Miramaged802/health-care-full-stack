-- =====================================================
-- CHECK DATABASE CONNECTION AND INSTANCE
-- =====================================================
-- This script helps diagnose connection issues
-- سكريبت للتحقق من اتصال قاعدة البيانات
-- Run this in Supabase SQL Editor

-- Step 1: Check current database connection
SELECT 
    'Connection Info' as info_type,
    current_database() as database_name,
    current_schema() as schema_name,
    current_user as current_user,
    inet_server_addr() as server_address,
    inet_server_port() as server_port,
    version() as postgres_version;

-- Step 2: Check if we can access the profiles table
DO $$
DECLARE
    table_exists BOOLEAN;
    column_count INTEGER;
    full_name_exists BOOLEAN;
BEGIN
    -- Check if profiles table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) INTO table_exists;
    
    IF table_exists THEN
        RAISE NOTICE '✅ profiles table exists in public schema';
        
        -- Count total columns
        SELECT COUNT(*) INTO column_count
        FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public';
        
        RAISE NOTICE '📊 profiles table has % columns', column_count;
        
        -- Check if full_name column exists
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'profiles' 
            AND column_name = 'full_name'
            AND table_schema = 'public'
        ) INTO full_name_exists;
        
        IF full_name_exists THEN
            RAISE NOTICE '✅ full_name column exists in profiles table';
        ELSE
            RAISE NOTICE '❌ full_name column MISSING from profiles table';
        END IF;
        
        -- List all columns
        RAISE NOTICE 'Columns in profiles table:';
        FOR col IN 
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns 
            WHERE table_name = 'profiles' 
            AND table_schema = 'public'
            ORDER BY ordinal_position
        LOOP
            RAISE NOTICE '  - % (%%, nullable: %%)', col.column_name, col.data_type, col.is_nullable;
        END LOOP;
        
    ELSE
        RAISE NOTICE '❌ profiles table does not exist in public schema';
        RAISE NOTICE 'This suggests you might be connected to the wrong database instance';
    END IF;
END $$;

-- Step 3: Test basic queries
SELECT 
    'Basic Query Test' as test_type,
    COUNT(*) as total_profiles
FROM public.profiles;

-- Step 4: Test full_name access specifically
DO $$
DECLARE
    test_result TEXT;
    error_message TEXT;
BEGIN
    BEGIN
        SELECT full_name INTO test_result FROM public.profiles LIMIT 1;
        RAISE NOTICE '✅ SUCCESS: Can access full_name column';
        RAISE NOTICE 'Sample full_name value: %', test_result;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS error_message = MESSAGE_TEXT;
        RAISE NOTICE '❌ ERROR: Cannot access full_name column';
        RAISE NOTICE 'Error details: %', error_message;
    END;
END $$;

-- Step 5: Check RLS status
SELECT 
    'RLS Status' as status_type,
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'profiles';

-- Step 6: Check RLS policies
SELECT 
    'RLS Policies' as policy_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'profiles';

-- Step 7: Show sample data
SELECT 
    'Sample Data' as data_type,
    id,
    email,
    full_name,
    role,
    is_active,
    created_at
FROM public.profiles
LIMIT 3;
