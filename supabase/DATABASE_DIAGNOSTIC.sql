-- =====================================================
-- DATABASE DIAGNOSTIC SCRIPT
-- This script checks the current state and fixes common issues
-- =====================================================

-- 1. Check if profiles table exists and its structure
DO $$
DECLARE
  col RECORD;
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profiles') THEN
    RAISE NOTICE 'Profiles table exists';
    
    -- Check table structure
    RAISE NOTICE 'Table columns:';
    FOR col IN 
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'profiles'
      ORDER BY ordinal_position
    LOOP
      RAISE NOTICE '  %: % (nullable: %, default: %)', 
        col.column_name, col.data_type, col.is_nullable, col.column_default;
    END LOOP;
  ELSE
    RAISE NOTICE 'Profiles table does not exist - will create it';
  END IF;
END $$;

-- 2. Check if user_role enum exists
DO $$
DECLARE
  enum_val RECORD;
BEGIN
  IF EXISTS (SELECT FROM pg_type WHERE typname = 'user_role') THEN
    RAISE NOTICE 'user_role enum exists';
    
    -- Check enum values
    RAISE NOTICE 'Enum values:';
    FOR enum_val IN 
      SELECT unnest(enum_range(NULL::public.user_role)) as value
    LOOP
      RAISE NOTICE '  %', enum_val.value;
    END LOOP;
  ELSE
    RAISE NOTICE 'user_role enum does not exist - will create it';
  END IF;
END $$;

-- 3. Check RLS status
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profiles') THEN
    IF (SELECT relrowsecurity FROM pg_class WHERE relname = 'profiles') THEN
      RAISE NOTICE 'RLS is enabled on profiles table';
    ELSE
      RAISE NOTICE 'RLS is NOT enabled on profiles table';
    END IF;
  END IF;
END $$;

-- 4. Check permissions
DO $$
BEGIN
  RAISE NOTICE 'Checking permissions...';
  
  -- Check if anon and authenticated roles exist
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    RAISE NOTICE 'anon role exists';
  ELSE
    RAISE NOTICE 'anon role does NOT exist';
  END IF;
  
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    RAISE NOTICE 'authenticated role exists';
  ELSE
    RAISE NOTICE 'authenticated role does NOT exist';
  END IF;
  
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') THEN
    RAISE NOTICE 'service_role exists';
  ELSE
    RAISE NOTICE 'service_role does NOT exist';
  END IF;
END $$;

-- 5. Check for any broken constraints or triggers
DO $$
DECLARE
  fk RECORD;
BEGIN
  RAISE NOTICE 'Checking for broken constraints...';
  
  -- Check foreign key constraints
  FOR fk IN 
    SELECT 
      tc.constraint_name,
      tc.table_name,
      kcu.column_name,
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY' 
      AND tc.table_name = 'profiles'
  LOOP
    RAISE NOTICE 'Foreign key: % on %(%) references %(%)', 
      fk.constraint_name, fk.table_name, fk.column_name, 
      fk.foreign_table_name, fk.foreign_column_name;
  END LOOP;
END $$;

-- 6. Check for any existing data issues
DO $$
DECLARE
  row_count INTEGER;
  null_id_count INTEGER;
  duplicate_id_count INTEGER;
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profiles') THEN
    RAISE NOTICE 'Checking for data issues...';
    
    -- Count total rows
    EXECUTE 'SELECT COUNT(*) FROM public.profiles' INTO STRICT row_count;
    RAISE NOTICE 'Total rows in profiles: %', row_count;
    
    -- Check for null IDs
    EXECUTE 'SELECT COUNT(*) FROM public.profiles WHERE id IS NULL' INTO STRICT null_id_count;
    IF null_id_count > 0 THEN
      RAISE NOTICE 'WARNING: % rows have NULL id', null_id_count;
    END IF;
    
    -- Check for duplicate IDs
    EXECUTE 'SELECT COUNT(*) FROM (SELECT id, COUNT(*) FROM public.profiles GROUP BY id HAVING COUNT(*) > 1) t' INTO STRICT duplicate_id_count;
    IF duplicate_id_count > 0 THEN
      RAISE NOTICE 'WARNING: % rows have duplicate IDs', duplicate_id_count;
    END IF;
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error checking data: %', SQLERRM;
END $$;

-- 7. Summary and recommendations
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'DIAGNOSTIC SUMMARY';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'If you see any warnings above, run the QUICK_AUTH_FIX.sql script.';
  RAISE NOTICE 'If the profiles table is missing or corrupted, run AUTHENTICATION_SETUP.sql.';
  RAISE NOTICE '========================================';
END $$;
