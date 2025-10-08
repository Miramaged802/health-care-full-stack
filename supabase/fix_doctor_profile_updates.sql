-- Fix Doctor Profile Updates
-- This script updates the database function to handle all the new doctor profile fields

-- Drop and recreate the update_user_profile function with ALL new doctor fields
CREATE OR REPLACE FUNCTION update_user_profile(
    user_id UUID,
    profile_data JSONB
)
RETURNS profiles AS $$
DECLARE
    updated_profile profiles;
BEGIN
    -- Update the profile with ALL provided data including new doctor fields
    UPDATE profiles 
    SET 
        -- Basic fields
        full_name = CASE 
            WHEN profile_data ? 'full_name' THEN profile_data->>'full_name'
            ELSE full_name
        END,
        email = CASE 
            WHEN profile_data ? 'email' THEN profile_data->>'email'
            ELSE email
        END,
        phone = CASE 
            WHEN profile_data ? 'phone' THEN profile_data->>'phone'
            ELSE phone
        END,
        address = CASE 
            WHEN profile_data ? 'address' THEN profile_data->>'address'
            ELSE address
        END,
        bio = CASE 
            WHEN profile_data ? 'bio' THEN profile_data->>'bio'
            ELSE bio
        END,
        avatar_url = CASE 
            WHEN profile_data ? 'avatar_url' THEN profile_data->>'avatar_url'
            ELSE avatar_url
        END,
        
        -- Doctor-specific basic fields
        specialization = CASE 
            WHEN profile_data ? 'specialization' THEN profile_data->>'specialization'
            ELSE specialization
        END,
        license_number = CASE 
            WHEN profile_data ? 'license_number' THEN profile_data->>'license_number'
            ELSE license_number
        END,
        experience_years = CASE 
            WHEN profile_data ? 'experience_years' THEN (profile_data->>'experience_years')::INTEGER
            ELSE experience_years
        END,
        department = CASE 
            WHEN profile_data ? 'department' THEN profile_data->>'department'
            ELSE department
        END,
        education = CASE 
            WHEN profile_data ? 'education' THEN profile_data->>'education'
            ELSE education
        END,
        
        -- Consultation and fees
        consultation_fee = CASE 
            WHEN profile_data ? 'consultation_fee' THEN (profile_data->>'consultation_fee')::DECIMAL(10,2)
            ELSE consultation_fee
        END,
        
        -- Service availability
        available_for_emergency = CASE 
            WHEN profile_data ? 'available_for_emergency' THEN (profile_data->>'available_for_emergency')::BOOLEAN
            ELSE available_for_emergency
        END,
        telemedicine_available = CASE 
            WHEN profile_data ? 'telemedicine_available' THEN (profile_data->>'telemedicine_available')::BOOLEAN
            ELSE telemedicine_available
        END,
        
        -- Array fields (languages, certifications, etc.)
        languages_spoken = CASE 
            WHEN profile_data ? 'languages_spoken' THEN 
                CASE 
                    WHEN jsonb_typeof(profile_data->'languages_spoken') = 'array' 
                    THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'languages_spoken'))
                    ELSE languages_spoken
                END
            ELSE languages_spoken
        END,
        certifications = CASE 
            WHEN profile_data ? 'certifications' THEN 
                CASE 
                    WHEN jsonb_typeof(profile_data->'certifications') = 'array' 
                    THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'certifications'))
                    ELSE certifications
                END
            ELSE certifications
        END,
        awards = CASE 
            WHEN profile_data ? 'awards' THEN 
                CASE 
                    WHEN jsonb_typeof(profile_data->'awards') = 'array' 
                    THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'awards'))
                    ELSE awards
                END
            ELSE awards
        END,
        professional_memberships = CASE 
            WHEN profile_data ? 'professional_memberships' THEN 
                CASE 
                    WHEN jsonb_typeof(profile_data->'professional_memberships') = 'array' 
                    THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'professional_memberships'))
                    ELSE professional_memberships
                END
            ELSE professional_memberships
        END,
        publications = CASE 
            WHEN profile_data ? 'publications' THEN 
                CASE 
                    WHEN jsonb_typeof(profile_data->'publications') = 'array' 
                    THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'publications'))
                    ELSE publications
                END
            ELSE publications
        END,
        board_certifications = CASE 
            WHEN profile_data ? 'board_certifications' THEN 
                CASE 
                    WHEN jsonb_typeof(profile_data->'board_certifications') = 'array' 
                    THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'board_certifications'))
                    ELSE board_certifications
                END
            ELSE board_certifications
        END,
        insurance_accepted = CASE 
            WHEN profile_data ? 'insurance_accepted' THEN 
                CASE 
                    WHEN jsonb_typeof(profile_data->'insurance_accepted') = 'array' 
                    THEN (SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'insurance_accepted'))
                    ELSE insurance_accepted
                END
            ELSE insurance_accepted
        END,
        
        -- Clinic information
        clinic_name = CASE 
            WHEN profile_data ? 'clinic_name' THEN profile_data->>'clinic_name'
            ELSE clinic_name
        END,
        clinic_address = CASE 
            WHEN profile_data ? 'clinic_address' THEN profile_data->>'clinic_address'
            ELSE clinic_address
        END,
        
        -- JSON fields (office hours)
        office_hours = CASE 
            WHEN profile_data ? 'office_hours' THEN profile_data->'office_hours'
            ELSE office_hours
        END,
        
        -- Education fields
        medical_school = CASE 
            WHEN profile_data ? 'medical_school' THEN profile_data->>'medical_school'
            ELSE medical_school
        END,
        residency_completed = CASE 
            WHEN profile_data ? 'residency_completed' THEN profile_data->>'residency_completed'
            ELSE residency_completed
        END,
        fellowship_completed = CASE 
            WHEN profile_data ? 'fellowship_completed' THEN profile_data->>'fellowship_completed'
            ELSE fellowship_completed
        END,
        
        -- Research and professional development
        research_interests = CASE 
            WHEN profile_data ? 'research_interests' THEN profile_data->>'research_interests'
            ELSE research_interests
        END,
        
        -- System fields
        updated_at = NOW(),
        last_activity_at = NOW()
        
    WHERE id = user_id
    RETURNING * INTO updated_profile;
    
    -- Check if update was successful
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User profile not found for ID: %', user_id;
    END IF;
    
    -- Update profile completion percentage if function exists
    BEGIN
        UPDATE profiles 
        SET profile_completion_percentage = calculate_doctor_profile_completion(user_id)
        WHERE id = user_id;
    EXCEPTION
        WHEN OTHERS THEN
            -- Ignore errors if function doesn't exist
            NULL;
    END;
    
    RETURN updated_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_user_profile(UUID, JSONB) TO authenticated;

-- Test the function with sample data
DO $$
DECLARE
    test_result profiles;
BEGIN
    -- This will only work if there's an existing doctor profile
    SELECT * INTO test_result FROM profiles WHERE role = 'doctor' LIMIT 1;
    
    IF FOUND THEN
        RAISE NOTICE 'Testing update_user_profile function with user: %', test_result.full_name;
        
        -- Test update
        SELECT * INTO test_result FROM update_user_profile(
            test_result.id,
            '{"specialization": "Test Specialty", "consultation_fee": "150.00"}'::jsonb
        );
        
        RAISE NOTICE 'Function test successful. Updated specialization: %', test_result.specialization;
    ELSE
        RAISE NOTICE 'No doctor profiles found for testing';
    END IF;
END;
$$;

-- Show function information
SELECT 
    'update_user_profile function updated successfully!' as status,
    'Supports all new doctor profile fields' as description;
