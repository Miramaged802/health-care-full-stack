-- 🧪 TEST APPEARANCE & THEME FUNCTIONS 🧪
-- اختبار دوال المظهر والثيم
-- Run this in Supabase SQL Editor to test the functions

-- ========================================
-- 1. TEST GET USER SETTINGS
-- ========================================

-- Test getting user settings (will work if authenticated)
SELECT get_user_settings();

-- ========================================
-- 2. TEST UPDATE USER SETTINGS
-- ========================================

-- Test updating theme mode
SELECT update_user_settings(
    p_theme_mode := 'dark',
    p_sound_effects := true,
    p_sound_volume := 0.7,
    p_auto_save := true
);

-- Test updating with minimal parameters
SELECT update_user_settings(
    p_theme_mode := 'light'
);

-- Test updating sound settings
SELECT update_user_settings(
    p_sound_effects := false,
    p_sound_volume := 0.3
);

-- ========================================
-- 3. TEST RESET APPEARANCE SETTINGS
-- ========================================

-- Test resetting to defaults
SELECT reset_appearance_settings();

-- ========================================
-- 4. VERIFY TABLE STRUCTURE
-- ========================================

-- Check if appearance columns exist
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_settings' 
AND column_name IN ('theme_mode', 'sound_effects', 'sound_volume', 'auto_save', 'appearance_preferences')
ORDER BY column_name;

-- ========================================
-- 5. VERIFY FUNCTIONS EXIST
-- ========================================

-- Check if functions exist
SELECT 
    routine_name,
    routine_type,
    data_type as return_type
FROM information_schema.routines 
WHERE routine_name IN (
    'update_user_settings',
    'get_user_settings',
    'reset_appearance_settings'
)
ORDER BY routine_name;

-- ========================================
-- 6. CHECK RLS POLICIES
-- ========================================

-- Check RLS policies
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
WHERE tablename = 'user_settings';

-- ========================================
-- 7. CHECK INDEXES
-- ========================================

-- Check performance indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'user_settings' 
AND indexname LIKE 'idx_user_settings%';

-- ========================================
-- 8. SAMPLE DATA QUERY
-- ========================================

-- Check current user settings (if authenticated)
SELECT 
    theme_mode,
    sound_effects,
    sound_volume,
    auto_save,
    appearance_preferences,
    updated_at
FROM user_settings 
WHERE user_id = auth.uid();

-- ========================================
-- SUCCESS INDICATORS
-- ========================================

-- If you see the following, the setup is working:
-- ✅ Functions return JSON data without errors
-- ✅ All appearance columns exist in user_settings table
-- ✅ RLS policies are configured
-- ✅ Performance indexes are created
-- ✅ User settings can be retrieved and updated

DO $$
BEGIN
    RAISE NOTICE '🧪 Testing completed!';
    RAISE NOTICE '✅ If no errors above, the appearance functions are working correctly';
    RAISE NOTICE '📊 Check the results above to verify database setup';
    RAISE NOTICE '🚀 Ready to use appearance and theme settings in the frontend!';
END $$;
