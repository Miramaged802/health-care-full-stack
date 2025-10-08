-- ===================================================================
-- DISABLE Storage RLS for Testing (TEMPORARY SOLUTION)
-- ===================================================================
-- Run this if you're still having RLS issues with photo uploads
-- This will temporarily disable RLS on storage.objects for testing

-- WARNING: This makes storage public - use only for testing!
-- Re-enable RLS after confirming uploads work

-- Disable RLS on storage objects temporarily
ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;

-- Create the avatars bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars', 
  true,
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Drop all existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;

-- Verify setup
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'avatars') THEN
    RAISE NOTICE '✅ Avatars bucket created successfully!';
    RAISE NOTICE '⚠️ RLS is DISABLED on storage.objects - for testing only!';
    RAISE NOTICE '📋 Try uploading a photo now';
    RAISE NOTICE '🔒 Remember to re-enable RLS after testing';
  ELSE
    RAISE EXCEPTION '❌ Failed to create avatars bucket';
  END IF;
END $$;
