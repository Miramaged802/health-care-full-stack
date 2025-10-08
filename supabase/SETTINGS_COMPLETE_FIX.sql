-- 🚨 COMPLETE SETTINGS FIX 🚨
-- Copy this ENTIRE script and run it in Supabase SQL Editor
-- إصلاح شامل لإعدادات المستخدم

-- 1. ADD SETTINGS COLUMNS TO PROFILES TABLE
DO $$
BEGIN
    -- Add notification settings columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'email_notifications') THEN
        ALTER TABLE profiles ADD COLUMN email_notifications BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added email_notifications column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'sms_notifications') THEN
        ALTER TABLE profiles ADD COLUMN sms_notifications BOOLEAN DEFAULT false;
        RAISE NOTICE '✅ Added sms_notifications column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'appointment_reminders') THEN
        ALTER TABLE profiles ADD COLUMN appointment_reminders BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added appointment_reminders column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'medical_updates') THEN
        ALTER TABLE profiles ADD COLUMN medical_updates BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added medical_updates column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'marketing_emails') THEN
        ALTER TABLE profiles ADD COLUMN marketing_emails BOOLEAN DEFAULT false;
        RAISE NOTICE '✅ Added marketing_emails column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'data_sharing') THEN
        ALTER TABLE profiles ADD COLUMN data_sharing BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added data_sharing column';
    END IF;
    
    -- Add account settings columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'account_status') THEN
        ALTER TABLE profiles ADD COLUMN account_status VARCHAR(20) DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'deleted'));
        RAISE NOTICE '✅ Added account_status column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'last_login_at') THEN
        ALTER TABLE profiles ADD COLUMN last_login_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE '✅ Added last_login_at column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'password_changed_at') THEN
        ALTER TABLE profiles ADD COLUMN password_changed_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE '✅ Added password_changed_at column';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'deleted_at') THEN
        ALTER TABLE profiles ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE '✅ Added deleted_at column';
    END IF;
END $$;

-- 2. CREATE PASSWORD UPDATE FUNCTION
CREATE OR REPLACE FUNCTION update_user_password(
    current_password TEXT,
    new_password TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    user_id UUID;
    current_user_email TEXT;
BEGIN
    -- Get current user ID and email
    user_id := auth.uid();
    
    IF user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;
    
    -- Get user email from profiles table
    SELECT email INTO current_user_email 
    FROM profiles 
    WHERE id = user_id;
    
    IF current_user_email IS NULL THEN
        RAISE EXCEPTION 'User profile not found';
    END IF;
    
    -- Note: Password update should be handled by the client-side Supabase Auth API
    -- This function will only update the timestamp in the profiles table
    -- The actual password change should be done using supabase.auth.updateUser() in the frontend
    
    -- Update password_changed_at timestamp
    UPDATE profiles 
    SET password_changed_at = NOW(),
        updated_at = NOW()
    WHERE id = user_id;
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to update password timestamp: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. CREATE ACCOUNT DELETION FUNCTION
CREATE OR REPLACE FUNCTION delete_user_account()
RETURNS BOOLEAN AS $$
DECLARE
    user_id UUID;
BEGIN
    -- Get current user ID
    user_id := auth.uid();
    
    IF user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;
    
    -- Soft delete: mark account as deleted
    UPDATE profiles 
    SET account_status = 'deleted',
        deleted_at = NOW(),
        updated_at = NOW(),
        is_active = false
    WHERE id = user_id;
    
    -- Delete user from auth.users (this will cascade to profiles)
    -- Note: This requires admin privileges, so we'll just mark as deleted
    -- The actual auth user deletion should be handled by admin or through Supabase dashboard
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to delete account: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. CREATE SETTINGS UPDATE FUNCTION
CREATE OR REPLACE FUNCTION update_user_settings(
    settings_data JSONB
)
RETURNS profiles AS $$
DECLARE
    user_id UUID;
    updated_profile profiles;
BEGIN
    -- Get current user ID
    user_id := auth.uid();
    
    IF user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;
    
    -- Update settings
    UPDATE profiles 
    SET 
        email_notifications = COALESCE((settings_data->>'email_notifications')::BOOLEAN, email_notifications),
        sms_notifications = COALESCE((settings_data->>'sms_notifications')::BOOLEAN, sms_notifications),
        appointment_reminders = COALESCE((settings_data->>'appointment_reminders')::BOOLEAN, appointment_reminders),
        medical_updates = COALESCE((settings_data->>'medical_updates')::BOOLEAN, medical_updates),
        marketing_emails = COALESCE((settings_data->>'marketing_emails')::BOOLEAN, marketing_emails),
        data_sharing = COALESCE((settings_data->>'data_sharing')::BOOLEAN, data_sharing),
        updated_at = NOW()
    WHERE id = user_id
    RETURNING * INTO updated_profile;
    
    IF updated_profile IS NULL THEN
        RAISE EXCEPTION 'User profile not found';
    END IF;
    
    RETURN updated_profile;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to update settings: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. UPDATE RLS POLICIES FOR SETTINGS
-- Allow users to update their own settings
DROP POLICY IF EXISTS "Users can update their own settings" ON profiles;
CREATE POLICY "Users can update their own settings" ON profiles
    FOR UPDATE USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Allow users to read their own settings
DROP POLICY IF EXISTS "Users can read their own settings" ON profiles;
CREATE POLICY "Users can read their own settings" ON profiles
    FOR SELECT USING (auth.uid() = id);

-- 6. CREATE INDEXES FOR BETTER PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_deleted_at ON profiles(deleted_at);
CREATE INDEX IF NOT EXISTS idx_profiles_last_login ON profiles(last_login_at);

-- 7. CREATE TRIGGER TO UPDATE last_login_at
CREATE OR REPLACE FUNCTION update_last_login()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_login_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_update_last_login ON profiles;

-- Create trigger
CREATE TRIGGER trigger_update_last_login
    BEFORE UPDATE ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_last_login();

-- 8. GRANT NECESSARY PERMISSIONS
GRANT EXECUTE ON FUNCTION update_user_password(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_user_account() TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_settings(JSONB) TO authenticated;

-- 9. CREATE DEFAULT SETTINGS FOR EXISTING USERS
UPDATE profiles 
SET 
    email_notifications = COALESCE(email_notifications, true),
    sms_notifications = COALESCE(sms_notifications, false),
    appointment_reminders = COALESCE(appointment_reminders, true),
    medical_updates = COALESCE(medical_updates, true),
    marketing_emails = COALESCE(marketing_emails, false),
    data_sharing = COALESCE(data_sharing, true),
    account_status = COALESCE(account_status, 'active')
WHERE email_notifications IS NULL 
   OR sms_notifications IS NULL 
   OR appointment_reminders IS NULL 
   OR medical_updates IS NULL 
   OR marketing_emails IS NULL 
   OR data_sharing IS NULL 
   OR account_status IS NULL;

-- 10. VERIFICATION QUERY
SELECT 
    'Settings columns added successfully' as status,
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN email_notifications IS NOT NULL THEN 1 END) as profiles_with_email_notifications,
    COUNT(CASE WHEN sms_notifications IS NOT NULL THEN 1 END) as profiles_with_sms_notifications,
    COUNT(CASE WHEN appointment_reminders IS NOT NULL THEN 1 END) as profiles_with_appointment_reminders,
    COUNT(CASE WHEN medical_updates IS NOT NULL THEN 1 END) as profiles_with_medical_updates,
    COUNT(CASE WHEN marketing_emails IS NOT NULL THEN 1 END) as profiles_with_marketing_emails,
    COUNT(CASE WHEN data_sharing IS NOT NULL THEN 1 END) as profiles_with_data_sharing
FROM profiles;
