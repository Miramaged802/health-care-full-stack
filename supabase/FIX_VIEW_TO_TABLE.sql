-- =====================================================
-- FIX PROFILES VIEW TO TABLE AND ADD FULL_NAME COLUMN
-- =====================================================
-- This script handles the case where 'profiles' is a view instead of a table
-- إصلاح جدول الملفات الشخصية من عرض إلى جدول وإضافة عمود full_name
-- Run this in Supabase SQL Editor

-- Step 1: Check if profiles is a view or table
DO $$
DECLARE
    object_type TEXT;
    object_name TEXT;
BEGIN
    -- Check if profiles exists as a view
    SELECT 'view' INTO object_type
    FROM pg_views 
    WHERE viewname = 'profiles' AND schemaname = 'public';
    
    IF FOUND THEN
        RAISE NOTICE 'profiles is a VIEW, converting to TABLE...';
        object_type := 'view';
    ELSE
        -- Check if profiles exists as a table
        SELECT 'table' INTO object_type
        FROM pg_tables 
        WHERE tablename = 'profiles' AND schemaname = 'public';
        
        IF FOUND THEN
            RAISE NOTICE 'profiles is a TABLE, proceeding with column addition...';
            object_type := 'table';
        ELSE
            RAISE NOTICE 'profiles does not exist as view or table, creating new table...';
            object_type := 'none';
        END IF;
    END IF;
    
    -- Store the object type for later use
    PERFORM set_config('app.object_type', object_type, false);
END $$;

-- Step 2: If profiles is a view, convert it to a table
DO $$
DECLARE
    object_type TEXT;
    view_definition TEXT;
    create_table_sql TEXT;
BEGIN
    -- Get the stored object type
    object_type := current_setting('app.object_type', true);
    
    IF object_type = 'view' THEN
        RAISE NOTICE 'Converting profiles view to table...';
        
        -- Get the view definition
        SELECT definition INTO view_definition
        FROM pg_views 
        WHERE viewname = 'profiles' AND schemaname = 'public';
        
        RAISE NOTICE 'View definition: %', view_definition;
        
        -- Drop the view
        DROP VIEW IF EXISTS public.profiles CASCADE;
        RAISE NOTICE 'Dropped profiles view';
        
        -- Create a new table with the same structure
        -- We'll create a basic profiles table with essential columns
        CREATE TABLE public.profiles (
            id UUID PRIMARY KEY,
            email TEXT NOT NULL,
            full_name TEXT,
            name TEXT,
            role TEXT DEFAULT 'patient',
            phone TEXT,
            date_of_birth DATE,
            address TEXT,
            emergency_contact TEXT,
            emergency_phone TEXT,
            department TEXT,
            license_number TEXT,
            specialization TEXT,
            experience_years INTEGER,
            is_active BOOLEAN DEFAULT true,
            avatar_url TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            bio TEXT,
            education TEXT,
            consultation_fee NUMERIC(10, 2),
            available_for_emergency BOOLEAN DEFAULT false,
            languages_spoken TEXT[],
            certifications TEXT[],
            awards TEXT[],
            clinic_name VARCHAR(200),
            clinic_address TEXT,
            office_hours JSONB,
            professional_memberships TEXT[],
            research_interests TEXT,
            publications TEXT[],
            medical_school VARCHAR(200),
            residency_completed VARCHAR(200),
            fellowship_completed VARCHAR(200),
            board_certifications TEXT[],
            telemedicine_available BOOLEAN DEFAULT true,
            insurance_accepted TEXT[],
            rating NUMERIC(3, 2) DEFAULT 0.0,
            total_reviews INTEGER DEFAULT 0,
            status VARCHAR(20) DEFAULT 'active',
            verification_status VARCHAR(20) DEFAULT 'pending',
            last_activity_at TIMESTAMPTZ DEFAULT NOW(),
            profile_completion_percentage INTEGER DEFAULT 0,
            email_notifications BOOLEAN DEFAULT true,
            sms_notifications BOOLEAN DEFAULT false,
            appointment_reminders BOOLEAN DEFAULT true,
            medical_updates BOOLEAN DEFAULT true,
            marketing_emails BOOLEAN DEFAULT false,
            data_sharing BOOLEAN DEFAULT true,
            account_status VARCHAR(20) DEFAULT 'active',
            last_login_at TIMESTAMPTZ,
            password_changed_at TIMESTAMPTZ,
            deleted_at TIMESTAMPTZ,
            password_history JSONB DEFAULT '[]',
            failed_password_attempts INTEGER DEFAULT 0,
            last_failed_password_attempt TIMESTAMPTZ,
            password_reset_token TEXT,
            password_reset_expires_at TIMESTAMPTZ
        );
        
        RAISE NOTICE 'Created new profiles table with full_name column';
        
        -- Add foreign key constraint to auth.users if it exists
        BEGIN
            ALTER TABLE public.profiles 
            ADD CONSTRAINT profiles_id_fkey 
            FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
            RAISE NOTICE 'Added foreign key constraint to auth.users';
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not add foreign key constraint: %', SQLERRM;
        END;
        
    ELSIF object_type = 'none' THEN
        RAISE NOTICE 'Creating new profiles table...';
        
        -- Create a new table from scratch
        CREATE TABLE public.profiles (
            id UUID PRIMARY KEY,
            email TEXT NOT NULL,
            full_name TEXT NOT NULL,
            name TEXT,
            role TEXT DEFAULT 'patient',
            phone TEXT,
            date_of_birth DATE,
            address TEXT,
            emergency_contact TEXT,
            emergency_phone TEXT,
            department TEXT,
            license_number TEXT,
            specialization TEXT,
            experience_years INTEGER,
            is_active BOOLEAN DEFAULT true,
            avatar_url TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            bio TEXT,
            education TEXT,
            consultation_fee NUMERIC(10, 2),
            available_for_emergency BOOLEAN DEFAULT false,
            languages_spoken TEXT[],
            certifications TEXT[],
            awards TEXT[],
            clinic_name VARCHAR(200),
            clinic_address TEXT,
            office_hours JSONB,
            professional_memberships TEXT[],
            research_interests TEXT,
            publications TEXT[],
            medical_school VARCHAR(200),
            residency_completed VARCHAR(200),
            fellowship_completed VARCHAR(200),
            board_certifications TEXT[],
            telemedicine_available BOOLEAN DEFAULT true,
            insurance_accepted TEXT[],
            rating NUMERIC(3, 2) DEFAULT 0.0,
            total_reviews INTEGER DEFAULT 0,
            status VARCHAR(20) DEFAULT 'active',
            verification_status VARCHAR(20) DEFAULT 'pending',
            last_activity_at TIMESTAMPTZ DEFAULT NOW(),
            profile_completion_percentage INTEGER DEFAULT 0,
            email_notifications BOOLEAN DEFAULT true,
            sms_notifications BOOLEAN DEFAULT false,
            appointment_reminders BOOLEAN DEFAULT true,
            medical_updates BOOLEAN DEFAULT true,
            marketing_emails BOOLEAN DEFAULT false,
            data_sharing BOOLEAN DEFAULT true,
            account_status VARCHAR(20) DEFAULT 'active',
            last_login_at TIMESTAMPTZ,
            password_changed_at TIMESTAMPTZ,
            deleted_at TIMESTAMPTZ,
            password_history JSONB DEFAULT '[]',
            failed_password_attempts INTEGER DEFAULT 0,
            last_failed_password_attempt TIMESTAMPTZ,
            password_reset_token TEXT,
            password_reset_expires_at TIMESTAMPTZ
        );
        
        RAISE NOTICE 'Created new profiles table with full_name column';
        
        -- Add foreign key constraint to auth.users if it exists
        BEGIN
            ALTER TABLE public.profiles 
            ADD CONSTRAINT profiles_id_fkey 
            FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
            RAISE NOTICE 'Added foreign key constraint to auth.users';
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not add foreign key constraint: %', SQLERRM;
        END;
        
    ELSE
        RAISE NOTICE 'profiles is already a table, proceeding with column addition...';
    END IF;
END $$;

-- Step 3: Ensure full_name column exists (for existing tables)
DO $$
BEGIN
    -- Check if full_name column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'full_name'
        AND table_schema = 'public'
    ) THEN
        -- Add full_name column
        ALTER TABLE public.profiles ADD COLUMN full_name TEXT;
        RAISE NOTICE 'Added full_name column to profiles table';
    ELSE
        RAISE NOTICE 'full_name column already exists';
    END IF;
    
    -- Check if name column exists (for backward compatibility)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'name'
        AND table_schema = 'public'
    ) THEN
        -- Add name column
        ALTER TABLE public.profiles ADD COLUMN name TEXT;
        RAISE NOTICE 'Added name column to profiles table';
    ELSE
        RAISE NOTICE 'name column already exists';
    END IF;
END $$;

-- Step 4: Create indexes for better performance
DO $$
BEGIN
    RAISE NOTICE 'Creating performance indexes...';
    
    CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON public.profiles(full_name);
    CREATE INDEX IF NOT EXISTS idx_profiles_name ON public.profiles(name);
    CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
    CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
    CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
    
    RAISE NOTICE 'Created performance indexes';
END $$;

-- Step 5: Create RLS policies
DO $$
BEGIN
    RAISE NOTICE 'Creating RLS policies...';
    
    -- Enable RLS
    ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
    
    -- Drop existing policies if they exist
    DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_insert_authenticated" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
    DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
    
    -- Create permissive policies for authenticated users
    CREATE POLICY "profiles_select_authenticated" ON public.profiles
        FOR SELECT USING (auth.role() = 'authenticated');
    
    CREATE POLICY "profiles_insert_authenticated" ON public.profiles
        FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    
    CREATE POLICY "profiles_update_own" ON public.profiles
        FOR UPDATE USING (auth.uid() = id);
    
    CREATE POLICY "profiles_delete_own" ON public.profiles
        FOR DELETE USING (auth.uid() = id);
    
    RAISE NOTICE 'Created RLS policies for profiles table';
END $$;

-- Step 6: Final verification
DO $$
DECLARE
    total_profiles INTEGER;
    profiles_with_full_name INTEGER;
    profiles_with_name INTEGER;
BEGIN
    -- Count total profiles
    SELECT COUNT(*) INTO total_profiles FROM public.profiles;
    
    -- Count profiles with full_name
    SELECT COUNT(*) INTO profiles_with_full_name FROM public.profiles WHERE full_name IS NOT NULL AND full_name != '';
    
    -- Count profiles with name
    SELECT COUNT(*) INTO profiles_with_name FROM public.profiles WHERE name IS NOT NULL AND name != '';
    
    RAISE NOTICE '';
    RAISE NOTICE 'FINAL VERIFICATION RESULTS:';
    RAISE NOTICE '=====================================';
    RAISE NOTICE 'Total profiles: %', total_profiles;
    RAISE NOTICE 'Profiles with full_name: %', profiles_with_full_name;
    RAISE NOTICE 'Profiles with name: %', profiles_with_name;
    RAISE NOTICE '=====================================';
    
    IF profiles_with_full_name = total_profiles THEN
        RAISE NOTICE 'SUCCESS: All profiles have full_name values!';
    ELSE
        RAISE NOTICE 'WARNING: Some profiles are missing full_name values';
    END IF;
END $$;

-- Step 7: Show sample of profiles for verification
SELECT 
    'Sample Profiles' as status,
    id,
    email,
    full_name,
    name,
    role,
    is_active
FROM public.profiles
LIMIT 5;
