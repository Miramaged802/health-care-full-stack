-- 🎨 APPEARANCE & THEME DATABASE SETUP 🎨
-- إعداد قاعدة البيانات لإعدادات المظهر والثيم
-- Run this in Supabase SQL Editor

-- ========================================
-- 1. USER SETTINGS TABLE ENHANCEMENT
-- ========================================

-- Add appearance and theme columns to user_settings table if they don't exist
DO $$ 
BEGIN
    -- Add theme_mode column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'theme_mode'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN theme_mode VARCHAR(20) DEFAULT 'system' CHECK (theme_mode IN ('light', 'dark', 'system'));
    END IF;

    -- Add sound_effects column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'sound_effects'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN sound_effects BOOLEAN DEFAULT TRUE;
    END IF;

    -- Add sound_volume column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'sound_volume'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN sound_volume DECIMAL(3,2) DEFAULT 0.5 CHECK (sound_volume >= 0 AND sound_volume <= 1);
    END IF;

    -- Add auto_save column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'auto_save'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN auto_save BOOLEAN DEFAULT FALSE;
    END IF;

    -- Add appearance_preferences column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'appearance_preferences'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN appearance_preferences JSONB DEFAULT '{}';
    END IF;
END $$;

-- ========================================
-- 2. UPDATE USER SETTINGS FUNCTION
-- ========================================

-- Drop existing function if it exists to avoid conflicts
-- Drop all possible function signatures to ensure clean replacement
DROP FUNCTION IF EXISTS update_user_settings();
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN, BOOLEAN);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, VARCHAR);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, VARCHAR, BOOLEAN);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, VARCHAR, BOOLEAN, DECIMAL);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, VARCHAR, BOOLEAN, DECIMAL, BOOLEAN);
DROP FUNCTION IF EXISTS update_user_settings(VARCHAR, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN, VARCHAR, BOOLEAN, DECIMAL, BOOLEAN, JSONB);

-- Create the update_user_settings function with all parameters
CREATE OR REPLACE FUNCTION update_user_settings(
    p_profile_visibility VARCHAR DEFAULT NULL,
    p_show_contact_info BOOLEAN DEFAULT NULL,
    p_show_specialization BOOLEAN DEFAULT NULL,
    p_allow_direct_messages BOOLEAN DEFAULT NULL,
    p_data_sharing BOOLEAN DEFAULT NULL,
    p_theme_mode VARCHAR DEFAULT NULL,
    p_sound_effects BOOLEAN DEFAULT NULL,
    p_sound_volume DECIMAL DEFAULT NULL,
    p_auto_save BOOLEAN DEFAULT NULL,
    p_appearance_preferences JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_settings_id UUID;
    v_updated_settings JSONB;
BEGIN
    -- Get current user ID
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;

    -- Check if user settings exist
    SELECT id INTO v_settings_id 
    FROM user_settings 
    WHERE user_id = v_user_id;

    -- If settings don't exist, create them
    IF v_settings_id IS NULL THEN
        INSERT INTO user_settings (
            user_id,
            profile_visibility,
            show_contact_info,
            show_specialization,
            allow_direct_messages,
            data_sharing,
            theme_mode,
            sound_effects,
            sound_volume,
            auto_save,
            appearance_preferences
        ) VALUES (
            v_user_id,
            COALESCE(p_profile_visibility, 'public'),
            COALESCE(p_show_contact_info, TRUE),
            COALESCE(p_show_specialization, TRUE),
            COALESCE(p_allow_direct_messages, TRUE),
            COALESCE(p_data_sharing, TRUE),
            COALESCE(p_theme_mode, 'system'),
            COALESCE(p_sound_effects, TRUE),
            COALESCE(p_sound_volume, 0.5),
            COALESCE(p_auto_save, FALSE),
            COALESCE(p_appearance_preferences, '{}')
        )
        RETURNING id INTO v_settings_id;
    ELSE
        -- Update existing settings
        UPDATE user_settings SET
            profile_visibility = COALESCE(p_profile_visibility, profile_visibility),
            show_contact_info = COALESCE(p_show_contact_info, show_contact_info),
            show_specialization = COALESCE(p_show_specialization, show_specialization),
            allow_direct_messages = COALESCE(p_allow_direct_messages, allow_direct_messages),
            data_sharing = COALESCE(p_data_sharing, data_sharing),
            theme_mode = COALESCE(p_theme_mode, theme_mode),
            sound_effects = COALESCE(p_sound_effects, sound_effects),
            sound_volume = COALESCE(p_sound_volume, sound_volume),
            auto_save = COALESCE(p_auto_save, auto_save),
            appearance_preferences = COALESCE(p_appearance_preferences, appearance_preferences),
            updated_at = NOW()
        WHERE user_id = v_user_id;
    END IF;

    -- Return updated settings
    SELECT to_jsonb(us.*) INTO v_updated_settings
    FROM user_settings us
    WHERE us.user_id = v_user_id;

    RETURN v_updated_settings;
END;
$$;

-- ========================================
-- 3. GET USER SETTINGS FUNCTION
-- ========================================

-- Drop existing get_user_settings function if it exists
DROP FUNCTION IF EXISTS get_user_settings();

-- Create or replace the get_user_settings function
CREATE OR REPLACE FUNCTION get_user_settings()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_settings JSONB;
BEGIN
    -- Get current user ID
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;

    -- Get user settings
    SELECT to_jsonb(us.*) INTO v_settings
    FROM user_settings us
    WHERE us.user_id = v_user_id;

    -- Return settings or default values if not found
    IF v_settings IS NULL THEN
        v_settings := jsonb_build_object(
            'profile_visibility', 'public',
            'show_contact_info', TRUE,
            'show_specialization', TRUE,
            'allow_direct_messages', TRUE,
            'data_sharing', TRUE,
            'theme_mode', 'system',
            'sound_effects', TRUE,
            'sound_volume', 0.5,
            'auto_save', FALSE,
            'appearance_preferences', '{}'
        );
    END IF;

    RETURN v_settings;
END;
$$;

-- ========================================
-- 4. RLS POLICIES
-- ========================================

-- Enable RLS on user_settings table
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Policy for users to read their own settings
DROP POLICY IF EXISTS "Users can read their own settings" ON user_settings;
CREATE POLICY "Users can read their own settings" ON user_settings
    FOR SELECT USING (auth.uid() = user_id);

-- Policy for users to insert their own settings
DROP POLICY IF EXISTS "Users can insert their own settings" ON user_settings;
CREATE POLICY "Users can insert their own settings" ON user_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy for users to update their own settings
DROP POLICY IF EXISTS "Users can update their own settings" ON user_settings;
CREATE POLICY "Users can update their own settings" ON user_settings
    FOR UPDATE USING (auth.uid() = user_id);

-- ========================================
-- 5. INDEXES FOR PERFORMANCE
-- ========================================

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_settings_theme_mode ON user_settings(theme_mode);
CREATE INDEX IF NOT EXISTS idx_user_settings_updated_at ON user_settings(updated_at);

-- ========================================
-- 6. TRIGGERS FOR AUDIT LOGGING
-- ========================================

-- Create audit log table for appearance changes
CREATE TABLE IF NOT EXISTS appearance_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on audit log
ALTER TABLE appearance_audit_log ENABLE ROW LEVEL SECURITY;

-- Policy for users to read their own audit logs
CREATE POLICY "Users can read their own appearance audit logs" ON appearance_audit_log
    FOR SELECT USING (auth.uid() = user_id);

-- Function to log appearance changes
CREATE OR REPLACE FUNCTION log_appearance_change(
    p_action VARCHAR,
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_client_info JSONB;
BEGIN
    -- Get current user ID
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RETURN;
    END IF;

    -- Get client information (simplified)
    v_client_info := jsonb_build_object(
        'ip_address', inet_client_addr(),
        'user_agent', current_setting('request.headers', true)::jsonb->>'user-agent'
    );

    -- Insert audit log
    INSERT INTO appearance_audit_log (
        user_id,
        action,
        old_values,
        new_values,
        ip_address,
        user_agent
    ) VALUES (
        v_user_id,
        p_action,
        p_old_values,
        p_new_values,
        (v_client_info->>'ip_address')::inet,
        v_client_info->>'user_agent'
    );
END;
$$;

-- Trigger to log appearance changes
CREATE OR REPLACE FUNCTION trigger_appearance_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Log the change
    PERFORM log_appearance_change(
        CASE 
            WHEN TG_OP = 'INSERT' THEN 'created'
            WHEN TG_OP = 'UPDATE' THEN 'updated'
            WHEN TG_OP = 'DELETE' THEN 'deleted'
        END,
        CASE WHEN TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
    );
    
    RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS appearance_audit_trigger ON user_settings;
CREATE TRIGGER appearance_audit_trigger
    AFTER INSERT OR UPDATE OR DELETE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION trigger_appearance_audit();

-- ========================================
-- 7. HELPER FUNCTIONS
-- ========================================

-- Drop existing get_theme_statistics function if it exists
DROP FUNCTION IF EXISTS get_theme_statistics();

-- Function to get theme statistics
CREATE OR REPLACE FUNCTION get_theme_statistics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_stats JSONB;
BEGIN
    SELECT jsonb_build_object(
        'total_users', COUNT(*),
        'light_mode_users', COUNT(*) FILTER (WHERE theme_mode = 'light'),
        'dark_mode_users', COUNT(*) FILTER (WHERE theme_mode = 'dark'),
        'system_mode_users', COUNT(*) FILTER (WHERE theme_mode = 'system'),
        'sound_enabled_users', COUNT(*) FILTER (WHERE sound_effects = TRUE),
        'auto_save_enabled_users', COUNT(*) FILTER (WHERE auto_save = TRUE)
    ) INTO v_stats
    FROM user_settings;
    
    RETURN v_stats;
END;
$$;

-- Drop existing reset_appearance_settings function if it exists
DROP FUNCTION IF EXISTS reset_appearance_settings();

-- Function to reset user appearance settings
CREATE OR REPLACE FUNCTION reset_appearance_settings()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_default_settings JSONB;
BEGIN
    -- Get current user ID
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;

    -- Reset to default appearance settings
    UPDATE user_settings SET
        theme_mode = 'system',
        sound_effects = TRUE,
        sound_volume = 0.5,
        auto_save = FALSE,
        appearance_preferences = '{}',
        updated_at = NOW()
    WHERE user_id = v_user_id;

    -- Return updated settings
    SELECT to_jsonb(us.*) INTO v_default_settings
    FROM user_settings us
    WHERE us.user_id = v_user_id;

    RETURN v_default_settings;
END;
$$;

-- ========================================
-- 8. COMMENTS AND DOCUMENTATION
-- ========================================

COMMENT ON TABLE user_settings IS 'Stores user preferences including appearance and theme settings';
COMMENT ON COLUMN user_settings.theme_mode IS 'User theme preference: light, dark, or system';
COMMENT ON COLUMN user_settings.sound_effects IS 'Whether sound effects are enabled';
COMMENT ON COLUMN user_settings.sound_volume IS 'Sound volume level (0.0 to 1.0)';
COMMENT ON COLUMN user_settings.auto_save IS 'Whether settings auto-save is enabled';
COMMENT ON COLUMN user_settings.appearance_preferences IS 'JSON object storing additional appearance preferences';

COMMENT ON TABLE appearance_audit_log IS 'Audit log for appearance and theme setting changes';
COMMENT ON FUNCTION update_user_settings IS 'Updates user settings including appearance and theme preferences';
COMMENT ON FUNCTION get_user_settings IS 'Retrieves user settings with defaults for missing values';
COMMENT ON FUNCTION get_theme_statistics IS 'Returns statistics about theme usage across users';
COMMENT ON FUNCTION reset_appearance_settings IS 'Resets user appearance settings to defaults';

-- ========================================
-- 9. VERIFICATION QUERIES
-- ========================================

-- Verify the setup
SELECT 
    'user_settings table' as table_name,
    COUNT(*) as column_count
FROM information_schema.columns 
WHERE table_name = 'user_settings'
UNION ALL
SELECT 
    'appearance_audit_log table' as table_name,
    COUNT(*) as column_count
FROM information_schema.columns 
WHERE table_name = 'appearance_audit_log';

-- Check if functions exist
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_name IN (
    'update_user_settings',
    'get_user_settings',
    'get_theme_statistics',
    'reset_appearance_settings',
    'log_appearance_change'
);

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

-- Display success message
DO $$
BEGIN
    RAISE NOTICE '✅ Appearance & Theme database setup completed successfully!';
    RAISE NOTICE '📊 User settings table enhanced with appearance and theme columns';
    RAISE NOTICE '🔧 Functions created for managing appearance settings';
    RAISE NOTICE '🔒 RLS policies configured for security';
    RAISE NOTICE '📝 Audit logging enabled for appearance changes';
    RAISE NOTICE '🚀 Ready to store appearance and theme preferences!';
END $$;
