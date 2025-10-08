-- URGENT: Fix full_name column issue
-- This script ensures the full_name column exists in the profiles table
-- Run this in Supabase SQL Editor IMMEDIATELY

-- Check if full_name column exists
DO $$
BEGIN
    -- Check if the full_name column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
        AND table_schema = 'public'
    ) THEN
        -- Add the full_name column if it doesn't exist
        ALTER TABLE public.profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE 'Added full_name column to profiles table';
    ELSE
        RAISE NOTICE 'full_name column already exists in profiles table';
    END IF;
END $$;

-- Ensure all existing profiles have a full_name value
UPDATE public.profiles 
SET full_name = COALESCE(full_name, 'User ' || SUBSTRING(id::text, 1, 8))
WHERE full_name IS NULL OR full_name = '';

-- Make sure the column is not null for future records
ALTER TABLE public.profiles ALTER COLUMN full_name SET NOT NULL;

-- Update any profiles that might have empty names
UPDATE public.profiles 
SET full_name = 'User ' || SUBSTRING(id::text, 1, 8)
WHERE full_name = '';

-- Verify the fix
SELECT 
    'Column Check' as status,
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN full_name IS NOT NULL AND full_name != '' THEN 1 END) as profiles_with_names,
    COUNT(CASE WHEN full_name IS NULL OR full_name = '' THEN 1 END) as profiles_without_names
FROM public.profiles;

-- Show sample of profiles
SELECT 
    'Sample Profiles' as status,
    id,
    email,
    full_name,
    role
FROM public.profiles
LIMIT 5;
