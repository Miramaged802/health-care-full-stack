-- Fix Doctor Profile Update Function
-- This script fixes the update_user_profile function to properly handle all fields

-- Drop and recreate the update_user_profile function with better field handling
CREATE OR REPLACE FUNCTION update_user_profile(
    user_id UUID,
    profile_data JSONB
)
RETURNS profiles AS $$
DECLARE
    updated_profile profiles;
BEGIN
    -- Update the profile with provided data
    UPDATE profiles 
    SET 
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
        specialization = CASE 
            WHEN profile_data ? 'specialization' THEN profile_data->>'specialization'
            ELSE specialization
        END,
        education = CASE 
            WHEN profile_data ? 'education' THEN profile_data->>'education'
            ELSE education
        END,
        bio = CASE 
            WHEN profile_data ? 'bio' THEN profile_data->>'bio'
            ELSE bio
        END,
        avatar_url = CASE 
            WHEN profile_data ? 'avatar_url' THEN profile_data->>'avatar_url'
            ELSE avatar_url
        END,
        updated_at = NOW()
    WHERE id = user_id
    RETURNING * INTO updated_profile;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User profile not found for ID: %', user_id;
    END IF;
    
    RETURN updated_profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Test the function
DO $$
DECLARE
    test_user_id UUID;
    test_result profiles;
BEGIN
    -- Find a doctor user to test with
    SELECT id INTO test_user_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RAISE NOTICE 'No doctor found for testing';
        RETURN;
    END IF;
    
    -- Test updating with all fields
    SELECT * INTO test_result FROM update_user_profile(
        test_user_id,
        '{
            "full_name": "Test Doctor",
            "email": "test@example.com",
            "phone": "1234567890",
            "specialization": "Cardiologist",
            "license_number": "TEST123",
            "experience_years": 10,
            "department": "Cardiology",
            "education": "MD from Test University",
            "bio": "Test bio",
            "address": "Test Address"
        }'::jsonb
    );
    
    RAISE NOTICE 'Test update successful for user: %', test_user_id;
    RAISE NOTICE 'Updated profile: %', test_result;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Test failed: %', SQLERRM;
END $$; 