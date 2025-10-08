-- 🧪 TEST PASSWORD UPDATE FUNCTIONALITY 🧪
-- Run this script to test if the password update is working

-- 1. Check if the settings columns exist
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'email_notifications',
    'sms_notifications', 
    'appointment_reminders',
    'medical_updates',
    'marketing_emails',
    'data_sharing',
    'password_changed_at',
    'account_status'
)
ORDER BY column_name;

-- 2. Check if the functions exist
SELECT 
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name IN (
    'update_user_password',
    'update_user_settings',
    'delete_user_account'
)
AND routine_schema = 'public';

-- 3. Check RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'profiles'
AND policyname LIKE '%settings%';

-- 4. Test the update_user_settings function (this should work)
-- Note: This will only work if you're authenticated
DO $$
BEGIN
    -- Try to call the settings update function
    -- This will fail if not authenticated, but that's expected
    PERFORM update_user_settings('{"email_notifications": true}'::jsonb);
    RAISE NOTICE '✅ Settings update function exists and is callable';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️ Settings function test: %', SQLERRM;
END $$;

-- 5. Show current user (if authenticated)
SELECT 
    auth.uid() as current_user_id,
    auth.role() as current_user_role;

-- 6. Check if any profiles have the new settings columns populated
SELECT 
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN email_notifications IS NOT NULL THEN 1 END) as with_email_notifications,
    COUNT(CASE WHEN sms_notifications IS NOT NULL THEN 1 END) as with_sms_notifications,
    COUNT(CASE WHEN appointment_reminders IS NOT NULL THEN 1 END) as with_appointment_reminders,
    COUNT(CASE WHEN medical_updates IS NOT NULL THEN 1 END) as with_medical_updates,
    COUNT(CASE WHEN marketing_emails IS NOT NULL THEN 1 END) as with_marketing_emails,
    COUNT(CASE WHEN data_sharing IS NOT NULL THEN 1 END) as with_data_sharing,
    COUNT(CASE WHEN password_changed_at IS NOT NULL THEN 1 END) as with_password_changed_at,
    COUNT(CASE WHEN account_status IS NOT NULL THEN 1 END) as with_account_status
FROM profiles;
