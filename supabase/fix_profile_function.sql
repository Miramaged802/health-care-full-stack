-- ===================================================================
-- FIX PROFILE UPDATE FUNCTION - CORRECT COLUMNS ONLY
-- ===================================================================
-- Run this in your Supabase SQL Editor to fix the profile function

-- Drop the existing function first
DROP FUNCTION IF EXISTS public.update_user_profile(uuid, jsonb);

-- Create update_user_profile function with ONLY existing columns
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

    -- Update the profile with the provided data (ONLY EXISTING COLUMNS)
    UPDATE profiles
    SET 
        full_name = COALESCE((profile_data->>'full_name')::text, full_name),
        email = COALESCE((profile_data->>'email')::text, email),
        phone = COALESCE((profile_data->>'phone')::text, phone),
        date_of_birth = COALESCE((profile_data->>'date_of_birth')::date, date_of_birth),
        address = COALESCE((profile_data->>'address')::text, address),
        emergency_contact = COALESCE((profile_data->>'emergency_contact')::text, emergency_contact),
        emergency_phone = COALESCE((profile_data->>'emergency_phone')::text, emergency_phone),
        
        -- Professional fields (for doctors/nurses)
        specialization = COALESCE((profile_data->>'specialization')::text, specialization),
        department = COALESCE((profile_data->>'department')::text, department),
        experience_years = COALESCE((profile_data->>'experience_years')::integer, experience_years),
        license_number = COALESCE((profile_data->>'license_number')::text, license_number),
        bio = COALESCE((profile_data->>'bio')::text, bio),
        education = COALESCE((profile_data->>'education')::text, education),
        
        -- Medical practice fields (for doctors)
        consultation_fee = COALESCE((profile_data->>'consultation_fee')::numeric, consultation_fee),
        available_for_emergency = COALESCE((profile_data->>'available_for_emergency')::boolean, available_for_emergency),
        telemedicine_available = COALESCE((profile_data->>'telemedicine_available')::boolean, telemedicine_available),
        
        -- Clinic information
        clinic_name = COALESCE((profile_data->>'clinic_name')::text, clinic_name),
        clinic_address = COALESCE((profile_data->>'clinic_address')::text, clinic_address),
        office_hours = COALESCE((profile_data->>'office_hours')::jsonb, office_hours),
        
        -- Professional details
        research_interests = COALESCE((profile_data->>'research_interests')::text, research_interests),
        publications = COALESCE((profile_data->>'publications')::text, publications),
        medical_school = COALESCE((profile_data->>'medical_school')::text, medical_school),
        residency_completed = COALESCE((profile_data->>'residency_completed')::text, residency_completed),
        fellowship_completed = COALESCE((profile_data->>'fellowship_completed')::text, fellowship_completed),
        
        -- Arrays (handle carefully)
        languages_spoken = CASE 
            WHEN profile_data ? 'languages_spoken' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'languages_spoken'))
            ELSE languages_spoken 
        END,
        certifications = CASE 
            WHEN profile_data ? 'certifications' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'certifications'))
            ELSE certifications 
        END,
        awards = CASE 
            WHEN profile_data ? 'awards' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'awards'))
            ELSE awards 
        END,
        professional_memberships = CASE 
            WHEN profile_data ? 'professional_memberships' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'professional_memberships'))
            ELSE professional_memberships 
        END,
        board_certifications = CASE 
            WHEN profile_data ? 'board_certifications' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'board_certifications'))
            ELSE board_certifications 
        END,
        insurance_accepted = CASE 
            WHEN profile_data ? 'insurance_accepted' THEN 
                (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'insurance_accepted'))
            ELSE insurance_accepted 
        END,
        
        -- Profile settings and preferences
        email_notifications = COALESCE((profile_data->>'email_notifications')::boolean, email_notifications),
        sms_notifications = COALESCE((profile_data->>'sms_notifications')::boolean, sms_notifications),
        appointment_reminders = COALESCE((profile_data->>'appointment_reminders')::boolean, appointment_reminders),
        medical_updates = COALESCE((profile_data->>'medical_updates')::boolean, medical_updates),
        marketing_emails = COALESCE((profile_data->>'marketing_emails')::boolean, marketing_emails),
        data_sharing = COALESCE((profile_data->>'data_sharing')::boolean, data_sharing),
        
        -- Media
        avatar_url = COALESCE((profile_data->>'avatar_url')::text, avatar_url),
        
        -- Automatically update timestamp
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

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.update_user_profile(uuid, jsonb) TO authenticated;

-- Verify function was created
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_user_profile') THEN
        RAISE NOTICE '✅ update_user_profile function fixed successfully!';
        RAISE NOTICE '📋 Function now uses only existing table columns';
        RAISE NOTICE '🚀 Profile updates should work without column errors!';
    ELSE
        RAISE EXCEPTION '❌ Failed to create update_user_profile function';
    END IF;
END $$;
