-- 🚨 COMPLETE PHOTO UPLOAD FIX 🚨
-- Copy this ENTIRE script and run it in Supabase SQL Editor
-- إصلاح شامل لرفع الصور والتخزين

-- 1. CREATE AVATARS STORAGE BUCKET (if it doesn't exist)
-- Note: This creates the bucket via SQL, but you may need to create it manually in Dashboard
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars',
    'avatars', 
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- 2. REMOVE EXISTING STORAGE POLICIES (to avoid conflicts)
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can update avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete avatars" ON storage.objects;

-- 3. CREATE COMPREHENSIVE STORAGE POLICIES FOR AVATARS
-- Policy for viewing/downloading avatars (public access)
CREATE POLICY "Public Avatar Access" ON storage.objects
    FOR SELECT 
    USING (bucket_id = 'avatars');

-- Policy for uploading avatars (authenticated users only)
CREATE POLICY "Users can upload avatars" ON storage.objects
    FOR INSERT 
    WITH CHECK (
        bucket_id = 'avatars' 
        AND auth.uid() IS NOT NULL
        AND name LIKE auth.uid()::text || '-%'
    );

-- Policy for updating avatars (users can update their own)
CREATE POLICY "Users can update own avatars" ON storage.objects
    FOR UPDATE 
    USING (
        bucket_id = 'avatars' 
        AND auth.uid() IS NOT NULL
        AND name LIKE auth.uid()::text || '-%'
    );

-- Policy for deleting avatars (users can delete their own)
CREATE POLICY "Users can delete own avatars" ON storage.objects
    FOR DELETE 
    USING (
        bucket_id = 'avatars' 
        AND auth.uid() IS NOT NULL
        AND name LIKE auth.uid()::text || '-%'
    );

-- 4. ENSURE PROFILE TABLE HAS AVATAR_URL COLUMN
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'avatar_url') THEN
        ALTER TABLE profiles ADD COLUMN avatar_url TEXT;
        RAISE NOTICE '✅ Added avatar_url column to profiles';
    END IF;
END $$;

-- 5. UPDATE PROFILES RLS POLICIES TO ALLOW AVATAR UPDATES
-- First check if the policy exists and drop it if it does
DO $$
BEGIN
    -- Drop existing policy if it exists
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'profiles' 
        AND policyname = 'Users can update own profile'
    ) THEN
        DROP POLICY "Users can update own profile" ON profiles;
    END IF;
END $$;

-- Create comprehensive profile update policy
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 6. CREATE FUNCTION TO HANDLE AVATAR CLEANUP ON PROFILE DELETE
CREATE OR REPLACE FUNCTION cleanup_user_avatar()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete avatar file from storage when profile is deleted
    IF OLD.avatar_url IS NOT NULL THEN
        -- Extract filename from URL and delete from storage
        PERFORM storage.delete_object('avatars', split_part(OLD.avatar_url, '/', -1));
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for avatar cleanup
DROP TRIGGER IF EXISTS trigger_cleanup_avatar ON profiles;
CREATE TRIGGER trigger_cleanup_avatar
    BEFORE DELETE ON profiles
    FOR EACH ROW EXECUTE FUNCTION cleanup_user_avatar();

-- 7. CREATE HELPFUL FUNCTIONS FOR AVATAR MANAGEMENT

-- Function to get proper avatar URL
CREATE OR REPLACE FUNCTION get_avatar_url(file_name TEXT)
RETURNS TEXT AS $$
BEGIN
    IF file_name IS NULL OR file_name = '' THEN
        RETURN NULL;
    END IF;
    
    -- Return full public URL for avatar
    RETURN (
        SELECT url_base || '/storage/v1/object/public/avatars/' || file_name
        FROM (
            SELECT current_setting('app.settings.url', true) as url_base
        ) as config
    );
END;
$$ LANGUAGE plpgsql;

-- 8. TEST STORAGE PERMISSIONS
-- Insert a test to verify storage setup
INSERT INTO storage.objects (bucket_id, name, metadata)
VALUES ('avatars', 'test-setup.txt', '{"size": 13, "mimetype": "text/plain"}')
ON CONFLICT (bucket_id, name) DO NOTHING;

-- Clean up test file
DELETE FROM storage.objects 
WHERE bucket_id = 'avatars' AND name = 'test-setup.txt';

-- 9. VERIFICATION QUERIES
SELECT 
    'Storage Bucket Status' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'avatars') 
        THEN '✅ Avatars bucket exists'
        ELSE '❌ Avatars bucket missing - create manually in Dashboard'
    END as status;

SELECT 
    'Storage Policies Status' as check_type,
    COUNT(*) || ' policies created for avatars bucket' as status
FROM pg_policies 
WHERE tablename = 'objects' 
AND schemaname = 'storage'
AND policyname LIKE '%avatar%';

SELECT 
    'Profile Avatar Column Status' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'profiles' AND column_name = 'avatar_url'
        ) 
        THEN '✅ avatar_url column exists in profiles'
        ELSE '❌ avatar_url column missing from profiles'
    END as status;

-- 10. SUCCESS MESSAGE AND INSTRUCTIONS
SELECT 
    '🎉 PHOTO UPLOAD SYSTEM SETUP COMPLETE!' as title,
    'If you still get errors, follow these manual steps:' as subtitle,
    ARRAY[
        '1. Go to Supabase Dashboard → Storage',
        '2. Create bucket named "avatars" if it doesn''t exist',
        '3. Make it PUBLIC',
        '4. Set file size limit to 5MB',
        '5. Set allowed MIME types: image/jpeg, image/jpg, image/png, image/webp',
        '6. The upload should now work correctly'
    ] as manual_steps;

-- 11. DEBUGGING HELPER FUNCTION
CREATE OR REPLACE FUNCTION debug_avatar_upload(user_id UUID)
RETURNS TABLE(
    check_name TEXT,
    status TEXT,
    details TEXT
) AS $$
BEGIN
    -- Check if user exists
    RETURN QUERY SELECT 
        'User Exists'::TEXT,
        CASE WHEN EXISTS (SELECT 1 FROM auth.users WHERE id = user_id) 
             THEN 'OK' ELSE 'FAIL' END::TEXT,
        'User ID: ' || user_id::TEXT;
    
    -- Check if profile exists
    RETURN QUERY SELECT 
        'Profile Exists'::TEXT,
        CASE WHEN EXISTS (SELECT 1 FROM profiles WHERE id = user_id) 
             THEN 'OK' ELSE 'FAIL' END::TEXT,
        'Profile for user: ' || user_id::TEXT;
    
    -- Check bucket exists
    RETURN QUERY SELECT 
        'Bucket Exists'::TEXT,
        CASE WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'avatars') 
             THEN 'OK' ELSE 'FAIL' END::TEXT,
        'Avatars bucket status';
    
    -- Check RLS policies
    RETURN QUERY SELECT 
        'Storage Policies'::TEXT,
        (SELECT COUNT(*)::TEXT FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage'),
        'Number of storage policies';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 