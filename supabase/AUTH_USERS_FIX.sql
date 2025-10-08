-- =====================================================
-- AUTH.USERS FIX SCRIPT
-- إصلاح مشاكل جدول auth.users
-- =====================================================

-- 1. فحص وجود جدول auth.users
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    RAISE EXCEPTION 'auth.users table is missing! This is a critical Supabase issue.';
  ELSE
    RAISE NOTICE 'auth.users table exists - checking for other issues...';
  END IF;
END $$;

-- 2. إصلاح مشاكل في Triggers
-- حذف Triggers التالفة
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 3. إصلاح مشاكل في Functions
-- حذف Functions التالفة
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- 4. إنشاء Function جديد بسيط
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- هذا Function لا يفعل شيئاً - فقط يعيد المستخدم الجديد
  -- هذا يمنع أي أخطاء في قاعدة البيانات أثناء تسجيل المستخدم
  RETURN NEW;
END;
$$;

-- 5. إنشاء Trigger جديد
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. إصلاح مشاكل في الصلاحيات
-- منح الصلاحيات المطلوبة
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- 7. فحص وإصلاح مشاكل في جدول profiles
-- إنشاء جدول profiles إذا لم يكن موجوداً
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid NOT NULL,
  email text NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'patient',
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

-- 8. إنشاء Function لإنشاء الملف الشخصي
CREATE OR REPLACE FUNCTION public.create_user_profile_secure(
  user_id uuid,
  full_name text,
  email text,
  role text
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

-- 9. إعداد RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 10. إنشاء سياسات RLS أساسية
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

-- 11. منح الصلاحيات
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.profiles TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_user_profile_secure(uuid, text, text, text) TO anon, authenticated;

-- 12. رسالة نجاح
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'AUTH.USERS FIX COMPLETED SUCCESSFULLY!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '1. auth.users table verified';
  RAISE NOTICE '2. Triggers fixed';
  RAISE NOTICE '3. Functions recreated';
  RAISE NOTICE '4. profiles table ready';
  RAISE NOTICE '5. RLS policies configured';
  RAISE NOTICE '6. Permissions granted';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Try registering a user now!';
  RAISE NOTICE '========================================';
END $$;
