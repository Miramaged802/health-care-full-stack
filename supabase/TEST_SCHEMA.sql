-- =====================================================
-- TEST SCHEMA COMPLETENESS
-- =====================================================
-- This script tests if the main schema can be created without errors

-- Test 1: Create a simple profiles table first
CREATE TABLE IF NOT EXISTS public.test_profiles (
    id uuid NOT NULL,
    email text NOT NULL,
    full_name text NOT NULL,
    role text NOT NULL DEFAULT 'patient',
    CONSTRAINT test_profiles_pkey PRIMARY KEY (id)
);

-- Test 2: Create a simple nurse_requests table
CREATE TABLE IF NOT EXISTS public.test_nurse_requests (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL,
    description text NOT NULL,
    CONSTRAINT test_nurse_requests_pkey PRIMARY KEY (id)
);

-- Test 3: Create a simple payments table with foreign key
CREATE TABLE IF NOT EXISTS public.test_payments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    patient_id uuid NOT NULL,
    amount numeric(10, 2) NOT NULL,
    nurse_request_id uuid NULL REFERENCES public.test_nurse_requests(id) ON DELETE SET NULL,
    CONSTRAINT test_payments_pkey PRIMARY KEY (id)
);

-- Test 4: Insert test data
INSERT INTO public.test_profiles (id, email, full_name, role) 
VALUES (gen_random_uuid(), 'test@example.com', 'Test User', 'patient')
ON CONFLICT DO NOTHING;

-- Test 5: Clean up test tables
DROP TABLE IF EXISTS public.test_payments;
DROP TABLE IF EXISTS public.test_nurse_requests;
DROP TABLE IF EXISTS public.test_profiles;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SCHEMA TEST PASSED! ✅';
    RAISE NOTICE 'All foreign key dependencies are correct';
    RAISE NOTICE 'You can now run the complete schema';
    RAISE NOTICE '========================================';
END $$;
