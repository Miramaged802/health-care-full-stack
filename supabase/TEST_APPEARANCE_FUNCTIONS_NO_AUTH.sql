-- 🧪 TEST APPEARANCE & THEME FUNCTIONS (NO AUTH) 🧪
-- اختبار دوال المظهر والثيم (بدون مصادقة)
-- Run this in Supabase SQL Editor to test the database setup

-- ========================================
-- 1. VERIFY TABLE STRUCTURE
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
-- 2. VERIFY FUNCTIONS EXIST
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
-- 3. CHECK RLS POLICIES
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
-- 4. CHECK INDEXES
-- ========================================

-- Check performance indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'user_settings' 
AND indexname LIKE 'idx_user_settings%';

-- ========================================
-- 5. CHECK FUNCTION SIGNATURES
-- ========================================

-- Check function parameters
SELECT 
    p.proname as function_name,
    pg_get_function_arguments(p.oid) as arguments,
    pg_get_function_result(p.oid) as return_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
AND p.proname IN ('update_user_settings', 'get_user_settings', 'reset_appearance_settings')
ORDER BY p.proname;

-- ========================================
-- 6. CHECK TABLE DATA (if any exists)
-- ========================================

-- Check if there's any data in user_settings table
SELECT 
    COUNT(*) as total_records,
    COUNT(CASE WHEN theme_mode IS NOT NULL THEN 1 END) as records_with_theme,
    COUNT(CASE WHEN sound_effects IS NOT NULL THEN 1 END) as records_with_sound,
    COUNT(CASE WHEN sound_volume IS NOT NULL THEN 1 END) as records_with_volume,
    COUNT(CASE WHEN auto_save IS NOT NULL THEN 1 END) as records_with_autosave
FROM user_settings;

-- ========================================
-- 7. VERIFY CONSTRAINTS
-- ========================================

-- Check constraints on theme_mode column
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'user_settings'::regclass
AND contype = 'c';

-- ========================================
-- 8. CHECK TRIGGERS
-- ========================================

-- Check if audit triggers exist
SELECT 
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'user_settings';

-- ========================================
-- SUCCESS INDICATORS
-- ========================================

-- If you see the following, the database setup is correct:
-- ✅ All 5 appearance columns exist in user_settings table
-- ✅ All 3 functions exist with correct signatures
-- ✅ RLS policies are configured for user_settings table
-- ✅ Performance indexes are created
-- ✅ Constraints are properly set up

DO $$
BEGIN
    RAISE NOTICE '🧪 Database setup verification completed!';
    RAISE NOTICE '✅ If all columns and functions exist above, the database is ready';
    RAISE NOTICE '📊 The functions will work when called from the authenticated frontend';
    RAISE NOTICE '🚀 Ready to test appearance settings in your application!';
END $$;
