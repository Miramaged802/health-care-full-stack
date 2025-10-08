-- Nurse Profile Migration Script
-- This script adds missing columns to the profiles table for nurse profiles

-- Check if columns exist and add them if they don't
DO $$
BEGIN
    -- Add bio column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'bio') THEN
        ALTER TABLE profiles ADD COLUMN bio TEXT;
        RAISE NOTICE 'Added bio column to profiles table';
    END IF;

    -- Add office_hours column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'office_hours') THEN
        ALTER TABLE profiles ADD COLUMN office_hours JSONB DEFAULT '{}';
        RAISE NOTICE 'Added office_hours column to profiles table';
    END IF;

    -- Add publications column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'publications') THEN
        ALTER TABLE profiles ADD COLUMN publications TEXT;
        RAISE NOTICE 'Added publications column to profiles table';
    END IF;

    -- Add languages_spoken column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'languages_spoken') THEN
        ALTER TABLE profiles ADD COLUMN languages_spoken TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added languages_spoken column to profiles table';
    END IF;

    -- Add certifications column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'certifications') THEN
        ALTER TABLE profiles ADD COLUMN certifications TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added certifications column to profiles table';
    END IF;

    -- Add awards column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'awards') THEN
        ALTER TABLE profiles ADD COLUMN awards TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added awards column to profiles table';
    END IF;

    -- Add professional_memberships column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'professional_memberships') THEN
        ALTER TABLE profiles ADD COLUMN professional_memberships TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added professional_memberships column to profiles table';
    END IF;

    -- Add board_certifications column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'board_certifications') THEN
        ALTER TABLE profiles ADD COLUMN board_certifications TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added board_certifications column to profiles table';
    END IF;

    -- Add insurance_accepted column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'insurance_accepted') THEN
        ALTER TABLE profiles ADD COLUMN insurance_accepted TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added insurance_accepted column to profiles table';
    END IF;

    -- Add available_for_emergency column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'available_for_emergency') THEN
        ALTER TABLE profiles ADD COLUMN available_for_emergency BOOLEAN DEFAULT false;
        RAISE NOTICE 'Added available_for_emergency column to profiles table';
    END IF;

    -- Add telemedicine_available column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'telemedicine_available') THEN
        ALTER TABLE profiles ADD COLUMN telemedicine_available BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added telemedicine_available column to profiles table';
    END IF;

    -- Add clinic_name column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'clinic_name') THEN
        ALTER TABLE profiles ADD COLUMN clinic_name TEXT;
        RAISE NOTICE 'Added clinic_name column to profiles table';
    END IF;

    -- Add clinic_address column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'clinic_address') THEN
        ALTER TABLE profiles ADD COLUMN clinic_address TEXT;
        RAISE NOTICE 'Added clinic_address column to profiles table';
    END IF;

    -- Add research_interests column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'research_interests') THEN
        ALTER TABLE profiles ADD COLUMN research_interests TEXT;
        RAISE NOTICE 'Added research_interests column to profiles table';
    END IF;

    -- Add medical_school column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'medical_school') THEN
        ALTER TABLE profiles ADD COLUMN medical_school TEXT;
        RAISE NOTICE 'Added medical_school column to profiles table';
    END IF;

    -- Add residency_completed column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'residency_completed') THEN
        ALTER TABLE profiles ADD COLUMN residency_completed TEXT;
        RAISE NOTICE 'Added residency_completed column to profiles table';
    END IF;

    -- Add fellowship_completed column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'fellowship_completed') THEN
        ALTER TABLE profiles ADD COLUMN fellowship_completed TEXT;
        RAISE NOTICE 'Added fellowship_completed column to profiles table';
    END IF;

    -- Add consultation_fee column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'consultation_fee') THEN
        ALTER TABLE profiles ADD COLUMN consultation_fee DECIMAL(10,2);
        RAISE NOTICE 'Added consultation_fee column to profiles table';
    END IF;

    RAISE NOTICE 'Nurse profile migration completed successfully!';
END $$;

-- Verify the columns exist
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
    'bio', 'office_hours', 'publications', 'languages_spoken', 
    'certifications', 'awards', 'professional_memberships', 
    'board_certifications', 'insurance_accepted', 'available_for_emergency',
    'telemedicine_available', 'clinic_name', 'clinic_address',
    'research_interests', 'medical_school', 'residency_completed',
    'fellowship_completed', 'consultation_fee'
)
ORDER BY column_name;
