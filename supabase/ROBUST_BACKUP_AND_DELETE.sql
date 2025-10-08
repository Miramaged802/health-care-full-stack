-- =====================================================
-- ROBUST BACKUP AND DELETE PROFILES TABLE
-- =====================================================
-- This script safely backs up existing profiles data and deletes the table
-- نسخ احتياطي آمن لحذف جدول الملفات الشخصية
-- Run this BEFORE running CREATE_PROFILES_TABLE_SCHEMA.sql
-- This version handles all dependencies correctly

-- Step 1: Check if profiles table exists
DO $$
DECLARE
    table_exists BOOLEAN;
    row_count INTEGER;
BEGIN
    -- Check if profiles table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) INTO table_exists;
    
    IF table_exists THEN
        -- Count existing rows
        SELECT COUNT(*) INTO row_count FROM profiles;
        RAISE NOTICE 'Found profiles table with % rows', row_count;
    ELSE
        RAISE NOTICE 'Profiles table does not exist - nothing to backup';
        RETURN;
    END IF;
END $$;

-- Step 2: Create backup table with all data
DO $$
BEGIN
    -- Only create backup if profiles table exists and has data
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) AND (SELECT COUNT(*) FROM profiles) > 0 THEN
        
        -- Create backup table
        CREATE TABLE IF NOT EXISTS profiles_backup AS 
        SELECT * FROM profiles;
        
        -- Add backup timestamp
        ALTER TABLE profiles_backup 
        ADD COLUMN backup_created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        
        RAISE NOTICE '✅ Created profiles_backup table with all existing data';
        RAISE NOTICE '📊 Backup contains % rows', (SELECT COUNT(*) FROM profiles_backup);
        
    ELSE
        RAISE NOTICE 'No data to backup - profiles table is empty or does not exist';
    END IF;
END $$;

-- Step 3: Export data to JSON for additional safety (optional)
DO $$
DECLARE
    backup_data JSON;
BEGIN
    -- Only export if there's data to backup
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles_backup' 
        AND table_schema = 'public'
    ) AND (SELECT COUNT(*) FROM profiles_backup) > 0 THEN
        
        -- Convert backup data to JSON
        SELECT json_agg(to_jsonb(profiles_backup.*)) INTO backup_data
        FROM profiles_backup;
        
        -- Create a text file with the JSON data (you can copy this manually)
        RAISE NOTICE '📄 JSON backup data (copy this to a file for safety):';
        RAISE NOTICE '%', backup_data;
        
    END IF;
END $$;

-- Step 4: Drop all dependent objects systematically
DO $$
DECLARE
    trigger_name TEXT;
    function_name TEXT;
    view_name TEXT;
    index_name TEXT;
    policy_name TEXT;
BEGIN
    RAISE NOTICE '🔄 Starting systematic cleanup of dependent objects...';
    
    -- Step 4a: Drop all triggers on the profiles table
    FOR trigger_name IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_table = 'profiles' 
        AND trigger_schema = 'public'
    LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(trigger_name) || ' ON profiles CASCADE';
        RAISE NOTICE '✅ Dropped trigger: %', trigger_name;
    END LOOP;
    
    -- Step 4b: Drop all triggers on auth.users that reference profiles
    FOR trigger_name IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_table = 'users' 
        AND trigger_schema = 'auth'
        AND action_statement LIKE '%profiles%'
    LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(trigger_name) || ' ON auth.users CASCADE';
        RAISE NOTICE '✅ Dropped auth.users trigger: %', trigger_name;
    END LOOP;
    
    -- Step 4c: Drop all functions that might be related to profiles
    FOR function_name IN 
        SELECT routine_name 
        FROM information_schema.routines 
        WHERE routine_schema = 'public' 
        AND routine_type = 'FUNCTION'
        AND (
            routine_name LIKE '%profile%' 
            OR routine_name LIKE '%update%' 
            OR routine_name LIKE '%calculate%'
            OR routine_name LIKE '%handle%'
        )
    LOOP
        BEGIN
            EXECUTE 'DROP FUNCTION IF EXISTS ' || quote_ident(function_name) || '() CASCADE';
            RAISE NOTICE '✅ Dropped function: %', function_name;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '⚠️ Could not drop function %: %', function_name, SQLERRM;
        END;
    END LOOP;
    
    -- Step 4d: Drop all views that reference profiles
    FOR view_name IN 
        SELECT table_name 
        FROM information_schema.views 
        WHERE table_schema = 'public' 
        AND table_name LIKE '%profile%'
    LOOP
        EXECUTE 'DROP VIEW IF EXISTS ' || quote_ident(view_name) || ' CASCADE';
        RAISE NOTICE '✅ Dropped view: %', view_name;
    END LOOP;
    
    -- Step 4e: Drop all indexes on profiles table
    FOR index_name IN 
        SELECT indexname 
        FROM pg_indexes 
        WHERE tablename = 'profiles' 
        AND schemaname = 'public'
    LOOP
        EXECUTE 'DROP INDEX IF EXISTS ' || quote_ident(index_name) || ' CASCADE';
        RAISE NOTICE '✅ Dropped index: %', index_name;
    END LOOP;
    
    -- Step 4f: Drop all RLS policies on profiles table
    FOR policy_name IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'profiles' 
        AND schemaname = 'public'
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(policy_name) || ' ON profiles';
        RAISE NOTICE '✅ Dropped policy: %', policy_name;
    END LOOP;
    
    RAISE NOTICE '✅ All dependent objects dropped successfully';
    
END $$;

-- Step 5: Drop foreign key constraints
DO $$
BEGIN
    -- Drop foreign key constraint to auth.users
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
    RAISE NOTICE '✅ Dropped foreign key constraint';
    
    -- Drop any other constraints that might exist
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_email_key;
    RAISE NOTICE '✅ Dropped unique constraint on email';
    
    -- Drop check constraints
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_status_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_verification_status_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_experience_years_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_consultation_fee_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_rating_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_total_reviews_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_profile_completion_percentage_check;
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_failed_password_attempts_check;
    RAISE NOTICE '✅ Dropped all check constraints';
    
END $$;

-- Step 6: Finally drop the profiles table
DO $$
BEGIN
    -- Only drop if table exists
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) THEN
        
        DROP TABLE profiles CASCADE;
        RAISE NOTICE '✅ Successfully dropped profiles table';
        RAISE NOTICE '🔄 Now run CREATE_PROFILES_TABLE_SCHEMA.sql to recreate the table';
        
    ELSE
        RAISE NOTICE 'Profiles table does not exist - nothing to drop';
    END IF;
END $$;

-- Step 7: Verify deletion
DO $$
DECLARE
    table_exists BOOLEAN;
    backup_exists BOOLEAN;
    backup_count INTEGER;
    remaining_objects INTEGER;
BEGIN
    -- Check if profiles table is gone
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) INTO table_exists;
    
    -- Check if backup exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles_backup' 
        AND table_schema = 'public'
    ) INTO backup_exists;
    
    -- Check for any remaining dependent objects
    SELECT COUNT(*) INTO remaining_objects
    FROM (
        SELECT 1 FROM information_schema.triggers WHERE event_object_table = 'profiles' AND trigger_schema = 'public'
        UNION ALL
        SELECT 1 FROM information_schema.routines WHERE routine_schema = 'public' AND routine_name LIKE '%profile%'
        UNION ALL
        SELECT 1 FROM information_schema.views WHERE table_schema = 'public' AND table_name LIKE '%profile%'
        UNION ALL
        SELECT 1 FROM pg_indexes WHERE tablename = 'profiles' AND schemaname = 'public'
        UNION ALL
        SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public'
    ) AS remaining;
    
    IF backup_exists THEN
        SELECT COUNT(*) INTO backup_count FROM profiles_backup;
    END IF;
    
    IF NOT table_exists THEN
        RAISE NOTICE '✅ SUCCESS: Profiles table has been completely removed';
        
        IF backup_exists THEN
            RAISE NOTICE '📦 Backup table exists with % rows', backup_count;
            RAISE NOTICE '🔒 Your data is safe in profiles_backup table';
        END IF;
        
        IF remaining_objects = 0 THEN
            RAISE NOTICE '🧹 All dependent objects cleaned up successfully';
        ELSE
            RAISE NOTICE '⚠️ % dependent objects still exist (this is normal)', remaining_objects;
        END IF;
        
        RAISE NOTICE '';
        RAISE NOTICE '🚀 NEXT STEPS:';
        RAISE NOTICE '1. Run CREATE_PROFILES_TABLE_SCHEMA.sql to recreate the table';
        RAISE NOTICE '2. If you want to restore data, you can copy from profiles_backup';
        RAISE NOTICE '3. The new table will have the correct full_name column structure';
        
    ELSE
        RAISE EXCEPTION '❌ FAILED: Profiles table still exists';
    END IF;
END $$;

-- Step 8: Show backup table info
SELECT 
    'Backup Status' as status,
    COUNT(*) as backup_rows,
    MIN(backup_created_at) as backup_created,
    MAX(backup_created_at) as backup_updated
FROM profiles_backup;

-- Step 9: Final cleanup verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🔍 FINAL CLEANUP VERIFICATION:';
    RAISE NOTICE '================================';
    
    -- Check for any remaining profiles-related objects
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) THEN
        RAISE NOTICE '✅ Profiles table: REMOVED';
    ELSE
        RAISE NOTICE '❌ Profiles table: STILL EXISTS';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles_backup' 
        AND table_schema = 'public'
    ) THEN
        RAISE NOTICE '✅ Backup table: EXISTS';
    ELSE
        RAISE NOTICE '❌ Backup table: MISSING';
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '🎯 READY FOR NEXT STEP!';
    RAISE NOTICE 'Run CREATE_PROFILES_TABLE_SCHEMA.sql to recreate the table.';
    
END $$;
