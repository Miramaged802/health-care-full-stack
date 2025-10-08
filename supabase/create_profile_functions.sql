-- ===================================================================
-- CREATE MISSING PROFILE FUNCTIONS
-- ===================================================================
-- Run this in your Supabase SQL Editor to create missing profile functions

-- Create update_user_profile function
CREATE OR REPLACE FUNCTION public.update_user_profile(
    user_id uuid,
    profile_data jsonb
)
RETURNS profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result profiles;
BEGIN
    -- Check if user is updating their own profile or is admin
    IF auth.uid() != user_id AND NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Access denied. You can only update your own profile.';
    END IF;

    -- Update the profile with the provided data
    UPDATE profiles
    SET 
        full_name = COALESCE((profile_data->>'full_name')::text, full_name),
        email = COALESCE((profile_data->>'email')::text, email),
        phone = COALESCE((profile_data->>'phone')::text, phone),
        date_of_birth = COALESCE((profile_data->>'date_of_birth')::date, date_of_birth),
        gender = COALESCE((profile_data->>'gender')::text, gender),
        address = COALESCE((profile_data->>'address')::text, address),
        specialization = COALESCE((profile_data->>'specialization')::text, specialization),
        department = COALESCE((profile_data->>'department')::text, department),
        experience_years = COALESCE((profile_data->>'experience_years')::integer, experience_years),
        bio = COALESCE((profile_data->>'bio')::text, bio),
        avatar_url = COALESCE((profile_data->>'avatar_url')::text, avatar_url),
        emergency_contact = COALESCE((profile_data->>'emergency_contact')::text, emergency_contact),
        blood_type = COALESCE((profile_data->>'blood_type')::text, blood_type),
        updated_at = now()
    WHERE id = user_id
    RETURNING * INTO result;

    -- Check if update was successful
    IF result IS NULL THEN
        RAISE EXCEPTION 'Profile not found or update failed for user ID: %', user_id;
    END IF;

    RETURN result;
END;
$$;

-- Create update_user_avatar_url function (used in photo upload)
CREATE OR REPLACE FUNCTION public.update_user_avatar_url(
    user_id uuid,
    new_avatar_url text
)
RETURNS profiles
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result profiles;
BEGIN
    -- Check if user is updating their own avatar or is admin
    IF auth.uid() != user_id AND NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Access denied. You can only update your own avatar.';
    END IF;

    -- Update the avatar URL
    UPDATE profiles
    SET 
        avatar_url = new_avatar_url,
        updated_at = now()
    WHERE id = user_id
    RETURNING * INTO result;

    -- Check if update was successful
    IF result IS NULL THEN
        RAISE EXCEPTION 'Profile not found or avatar update failed for user ID: %', user_id;
    END IF;

    RETURN result;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.update_user_profile(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_avatar_url(uuid, text) TO authenticated;

-- Verify functions were created
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_user_profile') THEN
        RAISE NOTICE '✅ update_user_profile function created successfully!';
    ELSE
        RAISE EXCEPTION '❌ Failed to create update_user_profile function';
    END IF;

    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_user_avatar_url') THEN
        RAISE NOTICE '✅ update_user_avatar_url function created successfully!';
    ELSE
        RAISE EXCEPTION '❌ Failed to create update_user_avatar_url function';
    END IF;

    RAISE NOTICE '📋 Profile functions are now available for use!';
END $$;
