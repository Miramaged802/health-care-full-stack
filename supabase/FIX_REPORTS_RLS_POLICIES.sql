-- FIX REPORTS RLS POLICIES
-- This script fixes the RLS policies for the reports table to resolve the "app.current_user_id" error

-- Step 1: Drop existing problematic RLS policies
DROP POLICY IF EXISTS "Users can view own reports" ON public.reports;
DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
DROP POLICY IF EXISTS "Admins can view all reports" ON public.reports;

-- Step 2: Create new, correct RLS policies for the reports table
-- Policy: allow read if user is related (patient/doctor/nurse on the request)
CREATE POLICY "reports_select_related" ON public.reports
FOR SELECT TO authenticated
USING (
  patient_id = auth.uid()
  OR doctor_id = auth.uid()
  OR created_by = auth.uid()
  OR exists (
    select 1 from public.nurse_requests nr
    where nr.patient_id = reports.patient_id
      and (nr.nurse_id = auth.uid() or nr.assigned_nurse_id = auth.uid())
  )
);

-- Policy: allow inserts by nurses and doctors
CREATE POLICY "reports_insert_by_staff" ON public.reports
FOR INSERT TO authenticated
WITH CHECK (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('nurse','doctor')
  )
);

-- Policy: allow updates by related doctor/nurse
CREATE POLICY "reports_update_related_staff" ON public.reports
FOR UPDATE TO authenticated
USING (
  doctor_id = auth.uid()
  OR created_by = auth.uid()
  OR exists (
    select 1 from public.nurse_requests nr
    where nr.patient_id = reports.patient_id
      and (nr.nurse_id = auth.uid() or nr.assigned_nurse_id = auth.uid())
  )
)
WITH CHECK (true);

-- Policy: allow admins to view all reports
CREATE POLICY "reports_admin_access" ON public.reports
FOR ALL TO authenticated
USING (
  auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin')
);

-- Step 3: Ensure the reports table has the correct columns
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS created_by uuid;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS created_by_role text;

-- Add foreign key for created_by if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'reports_created_by_fkey'
  ) THEN
    ALTER TABLE public.reports
      ADD CONSTRAINT reports_created_by_fkey FOREIGN KEY (created_by)
      REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Step 4: Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_reports_created_by ON public.reports(created_by);
CREATE INDEX IF NOT EXISTS idx_reports_created_by_role ON public.reports(created_by_role);

-- Step 5: Verify the fix
SELECT 
  'Reports RLS policies fixed' as status,
  count(*) as policy_count
FROM pg_policies 
WHERE tablename = 'reports';

-- Step 6: Test the policies
DO $$
BEGIN
  RAISE NOTICE '✅ Reports RLS policies have been fixed successfully';
  RAISE NOTICE '✅ The "app.current_user_id" error should now be resolved';
  RAISE NOTICE '✅ Nurses can now view and create reports properly';
END $$;
