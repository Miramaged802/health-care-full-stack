-- ===================================================================
-- SETUP REVIEWS TABLE RLS POLICIES
-- ===================================================================
-- Run this in your Supabase SQL Editor to create RLS policies for reviews

-- Enable RLS on reviews table
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$ 
BEGIN
    -- Drop policies if they exist
    BEGIN
        DROP POLICY IF EXISTS "reviews_select_policy" ON public.reviews;
        DROP POLICY IF EXISTS "reviews_insert_policy" ON public.reviews;
        DROP POLICY IF EXISTS "reviews_update_policy" ON public.reviews;
        DROP POLICY IF EXISTS "reviews_delete_policy" ON public.reviews;
        RAISE NOTICE 'Existing review policies dropped (if any)';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE 'No existing policies to drop or error: %', SQLERRM;
    END;
END $$;

-- Create RLS policies for reviews table

-- 1. SELECT policy: Users can read published reviews, and their own reviews regardless of status
CREATE POLICY "reviews_select_policy" ON public.reviews
    FOR SELECT
    USING (
        -- Anyone can read published reviews
        status = 'published'
        OR
        -- Users can read their own reviews (as reviewer)
        (auth.uid() = reviewer_id)
        OR
        -- Users can read reviews about them (as reviewee)
        (auth.uid() = reviewee_id)
        OR
        -- Admins can read all reviews
        (
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
    );

-- 2. INSERT policy: Authenticated users can create reviews where they are the reviewer
CREATE POLICY "reviews_insert_policy" ON public.reviews
    FOR INSERT
    WITH CHECK (
        -- Must be authenticated
        auth.uid() IS NOT NULL
        AND
        -- User must be the reviewer
        auth.uid() = reviewer_id
        AND
        -- Reviewer must exist in profiles
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = reviewer_id
        )
        AND
        -- Reviewee must exist in profiles
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = reviewee_id
        )
        AND
        -- Rating must be valid (1-5)
        rating >= 1 AND rating <= 5
        AND
        -- Title must not be empty
        title IS NOT NULL AND trim(title) != ''
    );

-- 3. UPDATE policy: Users can update their own reviews
CREATE POLICY "reviews_update_policy" ON public.reviews
    FOR UPDATE
    USING (
        -- Must be authenticated
        auth.uid() IS NOT NULL
        AND
        (
            -- Users can update their own reviews
            auth.uid() = reviewer_id
            OR
            -- Admins can update any review
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
    )
    WITH CHECK (
        -- Same conditions as USING clause
        auth.uid() IS NOT NULL
        AND
        (
            auth.uid() = reviewer_id
            OR
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
        AND
        -- Ensure data integrity on update
        rating >= 1 AND rating <= 5
        AND
        title IS NOT NULL AND trim(title) != ''
    );

-- 4. DELETE policy: Users can delete their own reviews, admins can delete any
CREATE POLICY "reviews_delete_policy" ON public.reviews
    FOR DELETE
    USING (
        -- Must be authenticated
        auth.uid() IS NOT NULL
        AND
        (
            -- Users can delete their own reviews
            auth.uid() = reviewer_id
            OR
            -- Admins can delete any review
            auth.uid() IN (
                SELECT id FROM public.profiles 
                WHERE role = 'admin'
            )
        )
    );

-- Verify policies were created
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'reviews' 
        AND policyname = 'reviews_select_policy'
    ) THEN
        RAISE NOTICE '✅ reviews_select_policy created successfully!';
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'reviews' 
        AND policyname = 'reviews_insert_policy'
    ) THEN
        RAISE NOTICE '✅ reviews_insert_policy created successfully!';
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'reviews' 
        AND policyname = 'reviews_update_policy'
    ) THEN
        RAISE NOTICE '✅ reviews_update_policy created successfully!';
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'reviews' 
        AND policyname = 'reviews_delete_policy'
    ) THEN
        RAISE NOTICE '✅ reviews_delete_policy created successfully!';
    END IF;

    RAISE NOTICE '📋 Reviews RLS policies are now active!';
    RAISE NOTICE '🔒 Users can create, read, update and delete reviews according to security rules';
END $$;
