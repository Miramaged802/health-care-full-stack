-- =====================================================
-- BACKUP AND DELETE PROFILES TABLE
-- =====================================================
-- This script safely backs up existing profiles data and deletes the table
-- نسخ احتياطي آمن لحذف جدول الملفات الشخصية
-- Run this BEFORE running CREATE_PROFILES_TABLE_SCHEMA.sql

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
    backup_file_name TEXT;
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

-- Step 4: Drop dependent objects first
DO $$
BEGIN
    -- Drop triggers first (they depend on functions)
    DROP TRIGGER IF EXISTS trigger_profiles_updated_at ON profiles;
    DROP TRIGGER IF EXISTS trigger_update_profile_completion ON profiles;
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    
    RAISE NOTICE '✅ Dropped all triggers';
    
    -- Drop functions (now safe to drop since triggers are gone)
    DROP FUNCTION IF EXISTS update_profiles_updated_at() CASCADE;
    DROP FUNCTION IF EXISTS calculate_profile_completion(UUID) CASCADE;
    DROP FUNCTION IF EXISTS update_profile_completion_trigger() CASCADE;
    DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
    
    RAISE NOTICE '✅ Dropped all functions';
    
    -- Drop views
    DROP VIEW IF EXISTS profiles_public;
    DROP VIEW IF EXISTS profiles_consistent;
    
    RAISE NOTICE '✅ Dropped all views';
    
    -- Drop indexes
    DROP INDEX IF EXISTS idx_profiles_email;
    DROP INDEX IF EXISTS idx_profiles_full_name;
    DROP INDEX IF EXISTS idx_profiles_name;
    DROP INDEX IF EXISTS idx_profiles_role;
    DROP INDEX IF EXISTS idx_profiles_is_active;
    DROP INDEX IF EXISTS idx_profiles_status;
    DROP INDEX IF EXISTS idx_profiles_verification_status;
    DROP INDEX IF EXISTS idx_profiles_department;
    DROP INDEX IF EXISTS idx_profiles_specialization;
    DROP INDEX IF EXISTS idx_profiles_license_number;
    DROP INDEX IF EXISTS idx_profiles_experience_years;
    DROP INDEX IF EXISTS idx_profiles_consultation_fee;
    DROP INDEX IF EXISTS idx_profiles_rating;
    DROP INDEX IF EXISTS idx_profiles_created_at;
    DROP INDEX IF EXISTS idx_profiles_updated_at;
    DROP INDEX IF EXISTS idx_profiles_last_activity_at;
    DROP INDEX IF EXISTS idx_profiles_role_active;
    DROP INDEX IF EXISTS idx_profiles_full_name_fts;
    DROP INDEX IF EXISTS idx_profiles_bio_fts;
    DROP INDEX IF EXISTS idx_profiles_specialization_fts;
    DROP INDEX IF EXISTS idx_profiles_languages_spoken;
    DROP INDEX IF EXISTS idx_profiles_certifications;
    DROP INDEX IF EXISTS idx_profiles_medical_conditions;
    
    RAISE NOTICE '✅ Dropped all indexes';
    
    -- Drop policies
    DROP POLICY IF EXISTS "profiles_select_policy" ON profiles;
    DROP POLICY IF EXISTS "profiles_insert_policy" ON profiles;
    DROP POLICY IF EXISTS "profiles_update_policy" ON profiles;
    DROP POLICY IF EXISTS "profiles_delete_policy" ON profiles;
    DROP POLICY IF EXISTS "profiles_admin_policy" ON profiles;
    
    RAISE NOTICE '✅ Dropped all RLS policies';
    
END $$;

-- Step 5: Drop foreign key constraints
DO $$
BEGIN
    -- Drop foreign key constraint to auth.users
    ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
    RAISE NOTICE '✅ Dropped foreign key constraint';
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
    
    IF backup_exists THEN
        SELECT COUNT(*) INTO backup_count FROM profiles_backup;
    END IF;
    
    IF NOT table_exists THEN
        RAISE NOTICE '✅ SUCCESS: Profiles table has been completely removed';
        
        IF backup_exists THEN
            RAISE NOTICE '📦 Backup table exists with % rows', backup_count;
            RAISE NOTICE '🔒 Your data is safe in profiles_backup table';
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
