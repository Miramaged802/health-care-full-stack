-- 🔍 VERIFY PASSWORD UPDATE SETUP 🔍
-- Run this script to verify the password update functionality is properly configured

-- 1. Check if the password_changed_at column exists
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name = 'password_changed_at';

-- 2. Check if the update_user_password function exists
SELECT 
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name = 'update_user_password'
AND routine_schema = 'public';

-- 3. Check RLS policies for password updates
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
AND (policyname LIKE '%password%' OR policyname LIKE '%settings%' OR policyname LIKE '%update%');

-- 4. Check if any profiles have password_changed_at populated
SELECT 
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN password_changed_at IS NOT NULL THEN 1 END) as with_password_changed_at,
    COUNT(CASE WHEN password_changed_at IS NULL THEN 1 END) as without_password_changed_at
FROM profiles;

-- 5. Show sample profile data (without sensitive info)
SELECT 
    id,
    email,
    role,
    is_active,
    password_changed_at,
    updated_at
FROM profiles 
LIMIT 5;

-- 6. Check if the authenticated user can update their own profile
-- This will only work if you're authenticated
DO $$
BEGIN
    -- Try to update a test field (this should work if authenticated)
    UPDATE profiles 
    SET updated_at = NOW() 
    WHERE id = auth.uid();
    
    IF FOUND THEN
        RAISE NOTICE '✅ User can update their own profile';
    ELSE
        RAISE NOTICE '⚠️ User cannot update their own profile or not authenticated';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ Error updating profile: %', SQLERRM;
END $$;

-- 7. Check current authentication status
SELECT 
    auth.uid() as current_user_id,
    auth.role() as current_user_role,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN '✅ Authenticated'
        ELSE '❌ Not authenticated'
    END as auth_status;
