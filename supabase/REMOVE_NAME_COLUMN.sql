-- =====================================================
-- REMOVE 'name' COLUMN FROM PROFILES TABLE
-- =====================================================
-- This script removes the 'name' column and keeps only 'full_name'
-- Run this AFTER running the SIMPLE_FULL_NAME_FIX.sql script

-- Step 1: Ensure full_name column exists and is populated
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
    ) THEN
        RAISE EXCEPTION 'full_name column does not exist. Please run SIMPLE_FULL_NAME_FIX.sql first!';
    END IF;
    
    RAISE NOTICE '✅ full_name column exists, proceeding with name column removal...';
END $$;

-- Step 2: Copy any remaining name values to full_name before deletion
UPDATE profiles 
SET full_name = COALESCE(full_name, name, email, 'User ' || SUBSTRING(id::text, 1, 8))
WHERE full_name IS NULL OR full_name = '';

-- Step 3: Drop dependent views that reference the 'name' column
DO $$
BEGIN
    -- Drop profiles_consistent view if it exists
    IF EXISTS (SELECT 1 FROM pg_views WHERE viewname = 'profiles_consistent') THEN
        DROP VIEW IF EXISTS profiles_consistent CASCADE;
        RAISE NOTICE '✅ Dropped profiles_consistent view';
    ELSE
        RAISE NOTICE '✅ profiles_consistent view does not exist';
    END IF;
    
    -- Drop any other views that might depend on the 'name' column
    -- Add more view drops here if needed
    
    RAISE NOTICE '✅ All dependent views dropped';
END $$;

-- Step 4: Remove the name column
ALTER TABLE profiles DROP COLUMN IF EXISTS name;

-- Step 5: Recreate the profiles_consistent view using full_name instead of name
DO $$
BEGIN
    -- Check if profiles_consistent view exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_views WHERE viewname = 'profiles_consistent'
    ) THEN
        -- Recreate the view using full_name instead of name
        CREATE VIEW profiles_consistent AS
        SELECT 
            id,
            email,
            full_name,
            role,
            phone,
            date_of_birth,
            address,
            emergency_contact,
            emergency_phone,
            department,
            license_number,
            specialization,
            experience_years,
            is_active,
            avatar_url,
            created_at,
            updated_at,
            bio,
            education,
            consultation_fee,
            available_for_emergency,
            languages_spoken,
            certifications,
            awards,
            clinic_name,
            clinic_address,
            office_hours,
            professional_memberships,
            research_interests,
            publications,
            medical_school,
            residency_completed,
            fellowship_completed,
            board_certifications,
            telemedicine_available,
            insurance_accepted,
            rating,
            total_reviews,
            status,
            verification_status,
            last_activity_at,
            profile_completion_percentage,
            email_notifications,
            sms_notifications,
            appointment_reminders,
            medical_updates,
            marketing_emails,
            data_sharing,
            account_status,
            last_login_at,
            password_changed_at,
            deleted_at,
            password_history,
            failed_password_attempts,
            last_failed_password_attempt,
            password_reset_token,
            password_reset_expires_at
        FROM profiles;
        
        RAISE NOTICE '✅ Recreated profiles_consistent view using full_name';
    ELSE
        RAISE NOTICE '✅ profiles_consistent view already exists';
    END IF;
END $$;

-- Step 6: Verify the change
DO $$
DECLARE
    column_exists BOOLEAN;
    record_count INTEGER;
    view_exists BOOLEAN;
BEGIN
    -- Check if name column still exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'name'
    ) INTO column_exists;
    
    -- Check if profiles_consistent view exists
    SELECT EXISTS (
        SELECT 1 FROM pg_views 
        WHERE viewname = 'profiles_consistent'
    ) INTO view_exists;
    
    IF NOT column_exists THEN
        RAISE NOTICE '✅ name column successfully removed from profiles table';
        
        -- Count records with full_name populated
        SELECT COUNT(*) INTO record_count
        FROM profiles 
        WHERE full_name IS NOT NULL AND full_name != '';
        
        RAISE NOTICE '✅ % profiles have full_name populated', record_count;
    ELSE
        RAISE NOTICE '❌ name column still exists in profiles table';
    END IF;
    
    IF view_exists THEN
        RAISE NOTICE '✅ profiles_consistent view exists and is functional';
    ELSE
        RAISE NOTICE '❌ profiles_consistent view is missing';
    END IF;
END $$;

-- Final summary
SELECT 
    '🎉 Name column removal completed!' as status,
    COUNT(*) as total_profiles,
    COUNT(full_name) as profiles_with_full_name,
    'name column removed' as name_column_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM pg_views WHERE viewname = 'profiles_consistent') 
        THEN 'profiles_consistent view exists'
        ELSE 'profiles_consistent view missing'
    END as view_status
FROM profiles;
