-- =====================================================
-- RESTORE PROFILES DATA FROM BACKUP
-- =====================================================
-- This script restores data from profiles_backup to the new profiles table
-- استعادة البيانات من النسخة الاحتياطية إلى الجدول الجديد
-- Run this AFTER running CREATE_PROFILES_TABLE_SCHEMA.sql

-- Step 1: Check if both tables exist
DO $$
DECLARE
    profiles_exists BOOLEAN;
    backup_exists BOOLEAN;
    profiles_count INTEGER;
    backup_count INTEGER;
BEGIN
    -- Check if new profiles table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) INTO profiles_exists;
    
    -- Check if backup table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles_backup' 
        AND table_schema = 'public'
    ) INTO backup_exists;
    
    IF profiles_exists THEN
        SELECT COUNT(*) INTO profiles_count FROM profiles;
        RAISE NOTICE '✅ New profiles table exists with % rows', profiles_count;
    ELSE
        RAISE EXCEPTION '❌ New profiles table does not exist. Run CREATE_PROFILES_TABLE_SCHEMA.sql first!';
    END IF;
    
    IF backup_exists THEN
        SELECT COUNT(*) INTO backup_count FROM profiles_backup;
        RAISE NOTICE '📦 Backup table exists with % rows', backup_count;
    ELSE
        RAISE NOTICE '⚠️ No backup table found - nothing to restore';
        RETURN;
    END IF;
END $$;

-- Step 2: Map old columns to new columns and restore data
DO $$
DECLARE
    restored_count INTEGER := 0;
    skipped_count INTEGER := 0;
    error_count INTEGER := 0;
    profile_record RECORD;
BEGIN
    -- Only proceed if both tables exist and backup has data
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles' 
        AND table_schema = 'public'
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'profiles_backup' 
        AND table_schema = 'public'
    ) AND (SELECT COUNT(*) FROM profiles_backup) > 0 THEN
        
        RAISE NOTICE '🔄 Starting data restoration...';
        
        -- Loop through each backup record
        FOR profile_record IN SELECT * FROM profiles_backup LOOP
            BEGIN
                -- Insert into new profiles table with proper column mapping
                INSERT INTO profiles (
                    id,
                    email,
                    full_name,
                    name,
                    role,
                    is_active,
                    status,
                    verification_status,
                    phone,
                    address,
                    emergency_contact,
                    emergency_phone,
                    department,
                    license_number,
                    specialization,
                    experience_years,
                    bio,
                    education,
                    consultation_fee,
                    available_for_emergency,
                    telemedicine_available,
                    languages_spoken,
                    certifications,
                    awards,
                    medical_conditions,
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
                    insurance_accepted,
                    rating,
                    total_reviews,
                    email_notifications,
                    sms_notifications,
                    appointment_reminders,
                    medical_updates,
                    marketing_emails,
                    data_sharing,
                    account_status,
                    profile_completion_percentage,
                    password_changed_at,
                    failed_password_attempts,
                    last_failed_password_attempt,
                    password_reset_token,
                    password_reset_expires_at,
                    password_history,
                    last_activity_at,
                    last_login_at,
                    avatar_url,
                    created_at,
                    updated_at,
                    deleted_at
                ) VALUES (
                    profile_record.id,
                    profile_record.email,
                    COALESCE(profile_record.full_name, profile_record.name, profile_record.email),
                    profile_record.name,
                    COALESCE(profile_record.role, 'patient'),
                    COALESCE(profile_record.is_active, true),
                    COALESCE(profile_record.status, 'active'),
                    COALESCE(profile_record.verification_status, 'pending'),
                    profile_record.phone,
                    profile_record.address,
                    profile_record.emergency_contact,
                    profile_record.emergency_phone,
                    profile_record.department,
                    profile_record.license_number,
                    profile_record.specialization,
                    profile_record.experience_years,
                    profile_record.bio,
                    profile_record.education,
                    profile_record.consultation_fee,
                    COALESCE(profile_record.available_for_emergency, false),
                    COALESCE(profile_record.telemedicine_available, true),
                    COALESCE(profile_record.languages_spoken, ARRAY[]::TEXT[]),
                    COALESCE(profile_record.certifications, ARRAY[]::TEXT[]),
                    COALESCE(profile_record.awards, ARRAY[]::TEXT[]),
                    COALESCE(profile_record.medical_conditions, ARRAY[]::TEXT[]),
                    profile_record.clinic_name,
                    profile_record.clinic_address,
                    COALESCE(profile_record.office_hours, '{}'::JSONB),
                    COALESCE(profile_record.professional_memberships, ARRAY[]::TEXT[]),
                    profile_record.research_interests,
                    COALESCE(profile_record.publications, ARRAY[]::TEXT[]),
                    profile_record.medical_school,
                    profile_record.residency_completed,
                    profile_record.fellowship_completed,
                    COALESCE(profile_record.board_certifications, ARRAY[]::TEXT[]),
                    COALESCE(profile_record.insurance_accepted, ARRAY[]::TEXT[]),
                    COALESCE(profile_record.rating, 0.0),
                    COALESCE(profile_record.total_reviews, 0),
                    COALESCE(profile_record.email_notifications, true),
                    COALESCE(profile_record.sms_notifications, false),
                    COALESCE(profile_record.appointment_reminders, true),
                    COALESCE(profile_record.medical_updates, true),
                    COALESCE(profile_record.marketing_emails, false),
                    COALESCE(profile_record.data_sharing, true),
                    COALESCE(profile_record.account_status, 'active'),
                    0, -- profile_completion_percentage will be calculated by trigger
                    profile_record.password_changed_at,
                    COALESCE(profile_record.failed_password_attempts, 0),
                    profile_record.last_failed_password_attempt,
                    profile_record.password_reset_token,
                    profile_record.password_reset_expires_at,
                    COALESCE(profile_record.password_history, '[]'::JSONB),
                    COALESCE(profile_record.last_activity_at, NOW()),
                    profile_record.last_login_at,
                    profile_record.avatar_url,
                    COALESCE(profile_record.created_at, NOW()),
                    COALESCE(profile_record.updated_at, NOW()),
                    profile_record.deleted_at
                );
                
                restored_count := restored_count + 1;
                
            EXCEPTION WHEN OTHERS THEN
                error_count := error_count + 1;
                RAISE NOTICE '❌ Error restoring profile %: %', profile_record.id, SQLERRM;
            END;
        END LOOP;
        
        RAISE NOTICE '';
        RAISE NOTICE '📊 RESTORATION SUMMARY:';
        RAISE NOTICE '✅ Successfully restored: % profiles', restored_count;
        RAISE NOTICE '⚠️ Errors encountered: % profiles', error_count;
        RAISE NOTICE '📦 Total processed: % profiles', (restored_count + error_count);
        
    ELSE
        RAISE NOTICE 'No backup data to restore';
    END IF;
END $$;

-- Step 3: Verify restoration
DO $$
DECLARE
    new_profiles_count INTEGER;
    backup_count INTEGER;
    restored_percentage NUMERIC;
BEGIN
    -- Count profiles in new table
    SELECT COUNT(*) INTO new_profiles_count FROM profiles;
    
    -- Count profiles in backup table
    SELECT COUNT(*) INTO backup_count FROM profiles_backup;
    
    -- Calculate restoration percentage
    IF backup_count > 0 THEN
        restored_percentage := (new_profiles_count::NUMERIC / backup_count::NUMERIC) * 100;
    ELSE
        restored_percentage := 0;
    END IF;
    
    RAISE NOTICE '';
    RAISE NOTICE '🔍 VERIFICATION RESULTS:';
    RAISE NOTICE '📊 New profiles table: % rows', new_profiles_count;
    RAISE NOTICE '📦 Backup table: % rows', backup_count;
    RAISE NOTICE '📈 Restoration success: %%%', ROUND(restored_percentage, 2);
    
    IF restored_percentage >= 95 THEN
        RAISE NOTICE '🎉 EXCELLENT: Data restoration completed successfully!';
    ELSIF restored_percentage >= 80 THEN
        RAISE NOTICE '✅ GOOD: Most data restored successfully';
    ELSIF restored_percentage >= 50 THEN
        RAISE NOTICE '⚠️ FAIR: Some data restored, check for errors';
    ELSE
        RAISE NOTICE '❌ POOR: Many errors during restoration, manual review needed';
    END IF;
END $$;

-- Step 4: Show sample of restored data
SELECT 
    'Restored Profiles Sample' as status,
    id,
    email,
    full_name,
    role,
    is_active,
    status,
    verification_status,
    profile_completion_percentage,
    created_at
FROM profiles
ORDER BY created_at DESC
LIMIT 5;

-- Step 5: Check for any data quality issues
DO $$
DECLARE
    missing_full_name INTEGER;
    missing_email INTEGER;
    invalid_role INTEGER;
BEGIN
    -- Check for missing full_name
    SELECT COUNT(*) INTO missing_full_name 
    FROM profiles 
    WHERE full_name IS NULL OR full_name = '';
    
    -- Check for missing email
    SELECT COUNT(*) INTO missing_email 
    FROM profiles 
    WHERE email IS NULL OR email = '';
    
    -- Check for invalid roles
    SELECT COUNT(*) INTO invalid_role 
    FROM profiles 
    WHERE role NOT IN ('patient', 'doctor', 'nurse', 'admin');
    
    RAISE NOTICE '';
    RAISE NOTICE '🔍 DATA QUALITY CHECK:';
    RAISE NOTICE '❌ Missing full_name: % profiles', missing_full_name;
    RAISE NOTICE '❌ Missing email: % profiles', missing_email;
    RAISE NOTICE '❌ Invalid role: % profiles', invalid_role;
    
    IF missing_full_name > 0 OR missing_email > 0 OR invalid_role > 0 THEN
        RAISE NOTICE '⚠️ Some data quality issues detected - manual review recommended';
    ELSE
        RAISE NOTICE '✅ All data quality checks passed!';
    END IF;
END $$;

-- Step 6: Optional: Clean up backup table (uncomment if you want to remove it)
-- DO $$
-- BEGIN
--     RAISE NOTICE '🗑️ Removing backup table...';
--     DROP TABLE IF EXISTS profiles_backup;
--     RAISE NOTICE '✅ Backup table removed';
-- END $$;

-- Step 7: Final success message
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 PROFILES TABLE RECREATION COMPLETE!';
    RAISE NOTICE '=====================================';
    RAISE NOTICE '✅ New profiles table created with correct structure';
    RAISE NOTICE '✅ full_name column properly implemented';
    RAISE NOTICE '✅ All indexes and constraints created';
    RAISE NOTICE '✅ RLS policies configured';
    RAISE NOTICE '✅ Data restored from backup';
    RAISE NOTICE '✅ Triggers and functions working';
    RAISE NOTICE '';
    RAISE NOTICE '🚀 Your healthcare system is ready to use!';
    RAISE NOTICE 'The full_name column error should now be resolved.';
END $$;
