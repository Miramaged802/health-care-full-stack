-- 🎨 APPEARANCE & THEME DATABASE FIX 🎨
-- إصلاح قاعدة البيانات لإعدادات المظهر والثيم
-- Run this in Supabase SQL Editor to fix function conflicts

-- ========================================
-- 1. CLEAN UP EXISTING FUNCTIONS
-- ========================================

-- Drop all existing function variations to avoid conflicts
DO $$ 
BEGIN
    -- Drop update_user_settings functions with different signatures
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
    
    -- Drop other functions
    DROP FUNCTION IF EXISTS get_user_settings();
    DROP FUNCTION IF EXISTS reset_appearance_settings();
    DROP FUNCTION IF EXISTS get_theme_statistics();
    DROP FUNCTION IF EXISTS log_appearance_change(VARCHAR, JSONB, JSONB);
    DROP FUNCTION IF EXISTS trigger_appearance_audit();
    
    RAISE NOTICE '✅ Cleaned up existing functions';
END $$;

-- ========================================
-- 2. ADD APPEARANCE COLUMNS TO USER_SETTINGS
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
        RAISE NOTICE '✅ Added theme_mode column';
    END IF;

    -- Add sound_effects column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'sound_effects'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN sound_effects BOOLEAN DEFAULT TRUE;
        RAISE NOTICE '✅ Added sound_effects column';
    END IF;

    -- Add sound_volume column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'sound_volume'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN sound_volume DECIMAL(3,2) DEFAULT 0.5 CHECK (sound_volume >= 0 AND sound_volume <= 1);
        RAISE NOTICE '✅ Added sound_volume column';
    END IF;

    -- Add auto_save column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'auto_save'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN auto_save BOOLEAN DEFAULT FALSE;
        RAISE NOTICE '✅ Added auto_save column';
    END IF;

    -- Add appearance_preferences column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'user_settings' 
        AND column_name = 'appearance_preferences'
    ) THEN
        ALTER TABLE user_settings 
        ADD COLUMN appearance_preferences JSONB DEFAULT '{}';
        RAISE NOTICE '✅ Added appearance_preferences column';
    END IF;
END $$;

-- ========================================
-- 3. CREATE UPDATE USER SETTINGS FUNCTION
-- ========================================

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
-- 4. CREATE GET USER SETTINGS FUNCTION
-- ========================================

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
-- 5. CREATE RESET APPEARANCE SETTINGS FUNCTION
-- ========================================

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
-- 6. SET UP RLS POLICIES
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
-- 7. CREATE INDEXES FOR PERFORMANCE
-- ========================================

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_settings_theme_mode ON user_settings(theme_mode);
CREATE INDEX IF NOT EXISTS idx_user_settings_updated_at ON user_settings(updated_at);

-- ========================================
-- 8. TEST THE FUNCTIONS
-- ========================================

-- Test the functions (these will only work if you're authenticated)
DO $$
BEGIN
    RAISE NOTICE '✅ Appearance & Theme database setup completed successfully!';
    RAISE NOTICE '📊 User settings table enhanced with appearance and theme columns';
    RAISE NOTICE '🔧 Functions created for managing appearance settings';
    RAISE NOTICE '🔒 RLS policies configured for security';
    RAISE NOTICE '🚀 Ready to store appearance and theme preferences!';
    RAISE NOTICE '';
    RAISE NOTICE 'To test the functions, run:';
    RAISE NOTICE 'SELECT get_user_settings();';
    RAISE NOTICE 'SELECT update_user_settings(p_theme_mode := ''dark'', p_sound_effects := true);';
    RAISE NOTICE 'SELECT reset_appearance_settings();';
END $$;
