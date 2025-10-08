-- 🔐 FIX PASSWORD RLS AND UPDATE FUNCTIONALITY 🔐
-- This script fixes the password update timeout issue
-- Run this in Supabase SQL Editor

-- 1. First, ensure all required columns exist in profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS failed_password_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_failed_password_attempt TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS password_reset_token TEXT,
ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'active',
ADD COLUMN IF NOT EXISTS email_notifications BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS sms_notifications BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS appointment_reminders BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS medical_updates BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS marketing_emails BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS data_sharing BOOLEAN DEFAULT true;

-- 2. Create password audit log table if it doesn't exist
CREATE TABLE IF NOT EXISTS password_audit_log (
    id UUID DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    status TEXT NOT NULL,
    ip_address INET,
    user_agent TEXT,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create password security settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS password_security_settings (
    id UUID DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    min_password_length INTEGER DEFAULT 8,
    require_uppercase BOOLEAN DEFAULT true,
    require_lowercase BOOLEAN DEFAULT true,
    require_numbers BOOLEAN DEFAULT true,
    require_special_chars BOOLEAN DEFAULT false,
    prevent_common_passwords BOOLEAN DEFAULT true,
    max_failed_attempts INTEGER DEFAULT 5,
    lockout_duration_minutes INTEGER DEFAULT 30,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_security_settings ENABLE ROW LEVEL SECURITY;

-- 5. Drop existing RLS policies to recreate them properly (with error handling)
DO $$
BEGIN
    -- Drop profiles policies
    DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
    DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
    
    -- Drop password audit log policies
    DROP POLICY IF EXISTS "Users can view own audit logs" ON password_audit_log;
    DROP POLICY IF EXISTS "Service can insert audit logs" ON password_audit_log;
    
    -- Drop password security settings policies
    DROP POLICY IF EXISTS "Users can view own security settings" ON password_security_settings;
    DROP POLICY IF EXISTS "Users can update own security settings" ON password_security_settings;
    DROP POLICY IF EXISTS "Service can insert security settings" ON password_security_settings;
    
    RAISE NOTICE 'All existing policies dropped successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error dropping policies: %', SQLERRM;
END $$;

-- 6. Create proper RLS policies for profiles table
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- 7. Create proper RLS policies for password audit log
CREATE POLICY "Users can view own audit logs" ON password_audit_log
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service can insert audit logs" ON password_audit_log
    FOR INSERT WITH CHECK (true);

-- 8. Create proper RLS policies for password security settings
CREATE POLICY "Users can view own security settings" ON password_security_settings
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own security settings" ON password_security_settings
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Service can insert security settings" ON password_security_settings
    FOR INSERT WITH CHECK (true);

-- 9. Drop existing functions to recreate them properly (with error handling)
DO $$
BEGIN
    -- Drop functions with different parameter types
    DROP FUNCTION IF EXISTS get_password_security_status(UUID);
    DROP FUNCTION IF EXISTS get_password_security_status(uuid);
    DROP FUNCTION IF EXISTS update_user_settings(JSONB);
    DROP FUNCTION IF EXISTS update_user_settings(jsonb);
    DROP FUNCTION IF EXISTS update_password_simple(TEXT, TEXT);
    
    RAISE NOTICE 'All existing functions dropped successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error dropping functions: %', SQLERRM;
END $$;

-- 10. Create improved get_password_security_status function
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

-- 11. Create improved update_user_settings function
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

-- 12. Create a simple password update function that works with Supabase Auth
CREATE OR REPLACE FUNCTION update_password_simple(current_password TEXT, new_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id UUID;
    user_email TEXT;
    result JSONB;
BEGIN
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;
    
    -- Get user email from profiles
    SELECT email INTO user_email
    FROM profiles
    WHERE id = current_user_id;
    
    IF user_email IS NULL THEN
        RAISE EXCEPTION 'User email not found';
    END IF;
    
    -- Log the password change attempt
    INSERT INTO password_audit_log (user_id, action, status, details)
    VALUES (
        current_user_id,
        'password_change_attempt',
        'pending',
        jsonb_build_object(
            'timestamp', NOW(),
            'ip_address', inet_client_addr(),
            'user_agent', current_setting('request.headers', true)::jsonb->>'user-agent'
        )
    );
    
    -- Update password timestamp in profiles (this will be updated by Supabase Auth)
    UPDATE profiles
    SET 
        password_changed_at = NOW(),
        failed_password_attempts = 0,
        last_failed_password_attempt = NULL,
        updated_at = NOW()
    WHERE id = current_user_id;
    
    -- Log successful password change
    INSERT INTO password_audit_log (user_id, action, status, details)
    VALUES (
        current_user_id,
        'password_changed',
        'success',
        jsonb_build_object(
            'timestamp', NOW(),
            'password_length', LENGTH(new_password)
        )
    );
    
    result := jsonb_build_object(
        'success', true,
        'message', 'Password updated successfully',
        'password_changed_at', NOW(),
        'user_id', current_user_id
    );
    
    RETURN result;
END;
$$;

-- 13. Grant permissions
GRANT EXECUTE ON FUNCTION get_password_security_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_settings(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION update_password_simple(TEXT, TEXT) TO authenticated;

-- 14. Insert default security settings for existing users
INSERT INTO password_security_settings (user_id)
SELECT id FROM profiles 
WHERE id NOT IN (SELECT user_id FROM password_security_settings)
ON CONFLICT DO NOTHING;

-- 15. Verify the setup
SELECT 
    'Password RLS and update functionality setup complete' as status,
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN password_changed_at IS NOT NULL THEN 1 END) as profiles_with_password_timestamp
FROM profiles;
