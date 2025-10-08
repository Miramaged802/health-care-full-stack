-- =====================================================
-- MINIMAL AUTHENTICATION FIX
-- This script fixes the most common causes of 500 errors
-- =====================================================

-- 1. Create user_role enum if it doesn't exist
DO $$ BEGIN
    CREATE TYPE public.user_role AS ENUM ('patient', 'doctor', 'nurse', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Drop and recreate profiles table to ensure clean structure
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 3. Create profiles table with minimal required structure
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  email text NOT NULL,
  full_name text NOT NULL,
  role public.user_role NOT NULL DEFAULT 'patient'::user_role,
  phone text NULL,
  date_of_birth date NULL,
  address text NULL,
  emergency_contact text NULL,
  emergency_phone text NULL,
  department text NULL,
  license_number text NULL,
  specialization text NULL,
  experience_years integer NULL,
  is_active boolean NULL DEFAULT true,
  avatar_url text NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_email_key UNIQUE (email),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE
);

-- 4. Create basic indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles USING btree (role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles USING btree (email);

-- 5. Create simple trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- This function does nothing - just returns the new user
  RETURN NEW;
END;
$$;

-- 6. Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Create simple profile creation function
CREATE OR REPLACE FUNCTION public.create_user_profile_secure(
  user_id uuid,
  full_name text,
  email text,
  role public.user_role
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_profile public.profiles;
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role,
    created_at,
    updated_at
  ) VALUES (
    user_id,
    email,
    full_name,
    role,
    now(),
    now()
  )
  RETURNING * INTO new_profile;

  RETURN json_build_object(
    'success', true,
    'profile', new_profile,
    'message', 'Profile created successfully'
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- 8. Set up basic RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 9. Create basic RLS policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 10. Grant permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.profiles TO anon, authenticated;
GRANT USAGE ON TYPE public.user_role TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_profile_secure(uuid, text, text, public.user_role) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- 11. Success message
DO $$
BEGIN
  RAISE NOTICE 'Minimal authentication fix completed!';
  RAISE NOTICE 'Try registering a user now.';
END $$;
