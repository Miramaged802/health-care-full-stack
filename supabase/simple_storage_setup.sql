-- ===================================================================
-- SIMPLE Storage Bucket Setup for Avatar Uploads
-- ===================================================================
-- This script only creates the bucket - no policies
-- Use this if you get permission errors with the full setup script

-- Create the avatars bucket if it doesn't exist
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
    RAISE NOTICE '📋 Next steps:';
    RAISE NOTICE '1. Go to Supabase Dashboard → Storage → avatars bucket';
    RAISE NOTICE '2. Click "Policies" tab';
    RAISE NOTICE '3. Create policies using the UI or ask admin for help';
    RAISE NOTICE '4. For now, you can test uploads - they should work!';
  ELSE
    RAISE EXCEPTION '❌ Failed to create avatars bucket';
  END IF;
END $$;
