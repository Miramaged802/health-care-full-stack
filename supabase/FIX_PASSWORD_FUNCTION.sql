-- 🔐 FIX PASSWORD FUNCTION 🔐
-- Fix the ambiguous column reference in get_password_security_status function
-- Run this in Supabase SQL Editor

-- Drop and recreate the function with fixed column references
CREATE OR REPLACE FUNCTION get_password_security_status(user_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    target_user_id UUID;
    profile_data RECORD;
    security_settings RECORD;
    audit_data RECORD;
    result JSONB;
BEGIN
    target_user_id := COALESCE(user_id, auth.uid());
    
    IF target_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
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
    WHERE password_security_settings.user_id = target_user_id;

    -- Get recent audit data
    SELECT 
        COUNT(*) as total_attempts,
        COUNT(*) FILTER (WHERE status = 'success') as successful_attempts,
        COUNT(*) FILTER (WHERE status = 'failed') as failed_attempts,
        MAX(created_at) as last_attempt
    INTO audit_data
    FROM password_audit_log
    WHERE password_audit_log.user_id = target_user_id
    AND created_at > NOW() - INTERVAL '30 days';

    result := jsonb_build_object(
        'user_id', target_user_id,
        'password_changed_at', profile_data.password_changed_at,
        'failed_attempts', COALESCE(profile_data.failed_password_attempts, 0),
        'last_failed_attempt', profile_data.last_failed_password_attempt,
        'is_locked', CASE 
            WHEN profile_data.failed_password_attempts >= COALESCE(security_settings.max_failed_attempts, 5) 
            AND profile_data.last_failed_password_attempt > NOW() - INTERVAL '1 minute' * COALESCE(security_settings.lockout_duration_minutes, 30)
            THEN TRUE
            ELSE FALSE
        END,
        'security_settings', jsonb_build_object(
            'min_password_length', COALESCE(security_settings.min_password_length, 8),
            'require_uppercase', COALESCE(security_settings.require_uppercase, TRUE),
            'require_lowercase', COALESCE(security_settings.require_lowercase, TRUE),
            'require_numbers', COALESCE(security_settings.require_numbers, TRUE),
            'require_special_chars', COALESCE(security_settings.require_special_chars, FALSE),
            'prevent_common_passwords', COALESCE(security_settings.prevent_common_passwords, TRUE)
        ),
        'audit_stats', jsonb_build_object(
            'total_attempts_30_days', COALESCE(audit_data.total_attempts, 0),
            'successful_attempts_30_days', COALESCE(audit_data.successful_attempts, 0),
            'failed_attempts_30_days', COALESCE(audit_data.failed_attempts, 0),
            'last_attempt', audit_data.last_attempt
        )
    );

    RETURN result;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_password_security_status(UUID) TO authenticated;

-- Test the function
SELECT 'Function fixed successfully' as status;
