-- ===================================================================
-- Storage Bucket Setup for Avatar Uploads
-- ===================================================================
-- Run this ENTIRE script in your Supabase SQL Editor
-- This will create the storage bucket and set up proper permissions

-- 1. Create the avatars bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars', 
  true,
  10485760, -- 10MB limit (10 * 1024 * 1024)
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Verify bucket creation
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'avatars') THEN
    RAISE NOTICE '✅ Avatars bucket created successfully!';
  ELSE
    RAISE EXCEPTION '❌ Failed to create avatars bucket';
  END IF;
END $$;

-- Note: RLS is typically already enabled on storage.objects by default in Supabase
-- If you get permission errors, the following policies might already exist or need admin setup

-- Try to create storage policies (may require admin privileges)
-- If these fail, the bucket should still work for basic operations

DO $$
BEGIN
  -- Create policy to allow users to upload their own avatars
  BEGIN
    DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
    CREATE POLICY "Users can upload their own avatar" ON storage.objects
      FOR INSERT WITH CHECK (
        bucket_id = 'avatars' AND 
        (auth.uid()::text = (storage.foldername(name))[1] OR auth.uid()::text = split_part(name, '-', 1))
      );
    RAISE NOTICE '✅ Upload policy created successfully!';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create upload policy (may already exist): %', SQLERRM;
  END;

  -- Create policy to allow public read access to avatars
  BEGIN
    DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
    CREATE POLICY "Anyone can view avatars" ON storage.objects
      FOR SELECT USING (bucket_id = 'avatars');
    RAISE NOTICE '✅ Read policy created successfully!';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create read policy (may already exist): %', SQLERRM;
  END;

  -- Create policy to allow users to update their own avatars
  BEGIN
    DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
    CREATE POLICY "Users can update their own avatar" ON storage.objects
      FOR UPDATE USING (
        bucket_id = 'avatars' AND 
        (auth.uid()::text = (storage.foldername(name))[1] OR auth.uid()::text = split_part(name, '-', 1))
      );
    RAISE NOTICE '✅ Update policy created successfully!';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create update policy (may already exist): %', SQLERRM;
  END;

  -- Create policy to allow users to delete their own avatars
  BEGIN
    DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
    CREATE POLICY "Users can delete their own avatar" ON storage.objects
      FOR DELETE USING (
        bucket_id = 'avatars' AND 
        (auth.uid()::text = (storage.foldername(name))[1] OR auth.uid()::text = split_part(name, '-', 1))
      );
    RAISE NOTICE '✅ Delete policy created successfully!';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE '⚠️ Could not create delete policy (may already exist): %', SQLERRM;
  END;

END $$;
