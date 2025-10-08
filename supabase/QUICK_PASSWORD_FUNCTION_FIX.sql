-- 🔧 QUICK PASSWORD FUNCTION FIX 🔧
-- This script fixes the function parameter conflict issue
-- Run this in Supabase SQL Editor if you get the parameter name error

-- 1. Drop existing functions to resolve parameter conflicts
DROP FUNCTION IF EXISTS get_password_security_status(UUID);
DROP FUNCTION IF EXISTS get_password_security_status(uuid);
DROP FUNCTION IF EXISTS update_user_settings(JSONB);
DROP FUNCTION IF EXISTS update_user_settings(jsonb);

-- 2. Recreate the get_password_security_status function with correct parameter name
CREATE OR REPLACE FUNCTION get_password_security_status(target_user_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    profile_data RECORD;
    security_settings RECORD;
    failed_attempts_count INTEGER;
    result JSONB;
BEGIN
    -- Use provided user_id or current user
    IF target_user_id IS NULL THEN
        target_user_id := auth.uid();
    END IF;
    
    -- Get profile data
    SELECT 
        password_changed_at,
        failed_password_attempts,
        last_failed_password_attempt
    INTO profile_data
    FROM profiles
    WHERE id = target_user_id;
    
    -- Get security settings
    SELECT * INTO security_settings
    FROM password_security_settings
    WHERE user_id = target_user_id;
    
    -- If no security settings exist, create default ones
    IF security_settings IS NULL THEN
        INSERT INTO password_security_settings (user_id)
        VALUES (target_user_id)
        RETURNING * INTO security_settings;
    END IF;
    
    -- Get recent failed attempts count
    SELECT COUNT(*) INTO failed_attempts_count
    FROM password_audit_log
    WHERE user_id = target_user_id
    AND action = 'password_change_failed'
    AND created_at > NOW() - INTERVAL '1 hour';
    
    -- Build result
    result := jsonb_build_object(
        'password_changed_at', profile_data.password_changed_at,
        'failed_attempts', COALESCE(profile_data.failed_password_attempts, 0),
        'last_failed_attempt', profile_data.last_failed_password_attempt,
        'is_locked', CASE 
            WHEN profile_data.failed_password_attempts >= COALESCE(security_settings.max_failed_attempts, 5)
            AND profile_data.last_failed_password_attempt > NOW() - INTERVAL '1 minute' * COALESCE(security_settings.lockout_duration_minutes, 30)
            THEN true
            ELSE false
        END,
        'security_settings', jsonb_build_object(
            'min_password_length', COALESCE(security_settings.min_password_length, 8),
            'require_uppercase', COALESCE(security_settings.require_uppercase, true),
            'require_lowercase', COALESCE(security_settings.require_lowercase, true),
            'require_numbers', COALESCE(security_settings.require_numbers, true),
            'require_special_chars', COALESCE(security_settings.require_special_chars, false),
            'prevent_common_passwords', COALESCE(security_settings.prevent_common_passwords, true)
        )
    );
    
    RETURN result;
END;
$$;

-- 3. Recreate the update_user_settings function
CREATE OR REPLACE FUNCTION update_user_settings(settings JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id UUID;
    result JSONB;
BEGIN
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;
    
    -- Update profile with settings
    UPDATE profiles
    SET 
        email_notifications = COALESCE(settings->>'email_notifications', email_notifications)::boolean,
        sms_notifications = COALESCE(settings->>'sms_notifications', sms_notifications)::boolean,
        appointment_reminders = COALESCE(settings->>'appointment_reminders', appointment_reminders)::boolean,
        medical_updates = COALESCE(settings->>'medical_updates', medical_updates)::boolean,
        marketing_emails = COALESCE(settings->>'marketing_emails', marketing_emails)::boolean,
        data_sharing = COALESCE(settings->>'data_sharing', data_sharing)::boolean,
        updated_at = NOW()
    WHERE id = current_user_id;
    
    -- Return updated profile
    SELECT to_jsonb(p.*) INTO result
    FROM profiles p
    WHERE p.id = current_user_id;
    
    RETURN result;
END;
$$;

-- 4. Grant permissions
GRANT EXECUTE ON FUNCTION get_password_security_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_settings(JSONB) TO authenticated;

-- 5. Verify functions are created successfully
SELECT 
    'Function fix complete' as status,
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_schema = 'public'
AND routine_name IN ('get_password_security_status', 'update_user_settings')
ORDER BY routine_name;
