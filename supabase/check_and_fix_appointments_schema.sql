-- ===================================================================
-- CHECK AND FIX APPOINTMENTS TABLE SCHEMA
-- ===================================================================
-- This script will check what columns exist and add missing ones

-- First, let's see what columns actually exist in the appointments table
DO $$
DECLARE
    col_exists boolean;
BEGIN
    RAISE NOTICE '=== CHECKING APPOINTMENTS TABLE SCHEMA ===';
    
    -- Check for appointment_time column
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'appointment_time'
    ) INTO col_exists;
    
    IF col_exists THEN
        RAISE NOTICE '✅ appointment_time column EXISTS';
    ELSE
        RAISE NOTICE '❌ appointment_time column MISSING';
    END IF;
    
    -- Check for appointment_type column
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'appointment_type'
    ) INTO col_exists;
    
    IF col_exists THEN
        RAISE NOTICE '✅ appointment_type column EXISTS';
    ELSE
        RAISE NOTICE '❌ appointment_type column MISSING';
    END IF;
    
    -- Check for duration_minutes column
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'duration_minutes'
    ) INTO col_exists;
    
    IF col_exists THEN
        RAISE NOTICE '✅ duration_minutes column EXISTS';
    ELSE
        RAISE NOTICE '❌ duration_minutes column MISSING';
    END IF;
    
    -- Check for start_time column (in case it's using the old schema)
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'start_time'
    ) INTO col_exists;
    
    IF col_exists THEN
        RAISE NOTICE '⚠️ start_time column EXISTS (old schema)';
    ELSE
        RAISE NOTICE '✅ start_time column does not exist (good)';
    END IF;
    
    -- Check for end_time column (in case it's using the old schema)
    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'end_time'
    ) INTO col_exists;
    
    IF col_exists THEN
        RAISE NOTICE '⚠️ end_time column EXISTS (old schema)';
    ELSE
        RAISE NOTICE '✅ end_time column does not exist (good)';
    END IF;

END $$;

-- Show all current columns in appointments table
RAISE NOTICE '=== CURRENT APPOINTMENTS TABLE COLUMNS ===';
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'appointments' 
ORDER BY ordinal_position;

-- ===================================================================
-- ADD MISSING COLUMNS TO APPOINTMENTS TABLE
-- ===================================================================

-- Add appointment_time column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'appointment_time'
    ) THEN
        ALTER TABLE public.appointments 
        ADD COLUMN appointment_time time without time zone;
        RAISE NOTICE '✅ Added appointment_time column';
        
        -- If start_time exists, copy its data to appointment_time
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'appointments' 
            AND column_name = 'start_time'
        ) THEN
            UPDATE public.appointments 
            SET appointment_time = start_time 
            WHERE appointment_time IS NULL;
            RAISE NOTICE '📋 Copied start_time data to appointment_time';
        END IF;
    ELSE
        RAISE NOTICE '✅ appointment_time column already exists';
    END IF;
END $$;

-- Add appointment_type column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'appointment_type'
    ) THEN
        ALTER TABLE public.appointments 
        ADD COLUMN appointment_type text DEFAULT 'Consultation';
        RAISE NOTICE '✅ Added appointment_type column';
        
        -- Update existing records with default value
        UPDATE public.appointments 
        SET appointment_type = 'Consultation' 
        WHERE appointment_type IS NULL;
        RAISE NOTICE '📋 Set default appointment_type for existing records';
    ELSE
        RAISE NOTICE '✅ appointment_type column already exists';
    END IF;
END $$;

-- Add duration_minutes column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'duration_minutes'
    ) THEN
        ALTER TABLE public.appointments 
        ADD COLUMN duration_minutes integer DEFAULT 30;
        RAISE NOTICE '✅ Added duration_minutes column';
        
        -- Update existing records with default value
        UPDATE public.appointments 
        SET duration_minutes = 30 
        WHERE duration_minutes IS NULL;
        RAISE NOTICE '📋 Set default duration_minutes for existing records';
    ELSE
        RAISE NOTICE '✅ duration_minutes column already exists';
    END IF;
END $$;

-- Make appointment_time and appointment_type NOT NULL if they have data
DO $$
BEGIN
    -- Only make NOT NULL if all records have values
    IF NOT EXISTS (SELECT 1 FROM public.appointments WHERE appointment_time IS NULL) THEN
        ALTER TABLE public.appointments 
        ALTER COLUMN appointment_time SET NOT NULL;
        RAISE NOTICE '✅ Set appointment_time to NOT NULL';
    ELSE
        RAISE NOTICE '⚠️ appointment_time has NULL values, not setting NOT NULL';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM public.appointments WHERE appointment_type IS NULL) THEN
        ALTER TABLE public.appointments 
        ALTER COLUMN appointment_type SET NOT NULL;
        RAISE NOTICE '✅ Set appointment_type to NOT NULL';
    ELSE
        RAISE NOTICE '⚠️ appointment_type has NULL values, not setting NOT NULL';
    END IF;
END $$;

-- Show updated schema
RAISE NOTICE '=== UPDATED APPOINTMENTS TABLE COLUMNS ===';
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'appointments' 
ORDER BY ordinal_position;
