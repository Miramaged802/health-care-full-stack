-- 🔐 SETUP PASSWORD COLUMNS 🔐
-- Add password-related columns to profiles table if they don't exist
-- Run this in Supabase SQL Editor

-- Add password-related columns to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS failed_password_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_failed_password_attempt TIMESTAMP WITH TIME ZONE;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_profiles_password_changed_at ON profiles(password_changed_at);

-- Verify the columns exist
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND table_schema = 'public'
AND column_name IN ('password_changed_at', 'failed_password_attempts', 'last_failed_password_attempt')
ORDER BY column_name;

-- Test query to ensure everything works
SELECT 
    'Setup completed successfully' as status,
    COUNT(*) as profiles_count
FROM profiles;
