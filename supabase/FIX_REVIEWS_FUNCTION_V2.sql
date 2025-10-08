-- 🚨 FIX REVIEWS FUNCTION V2 - CORRECTED VERSION 🚨
-- Run this in Supabase SQL Editor to fix review statistics

-- 1. Drop the existing function if it exists
DROP FUNCTION IF EXISTS get_review_stats(UUID);

-- 2. Create the corrected get_review_stats function
CREATE OR REPLACE FUNCTION get_review_stats(profile_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
    total_reviews_count INTEGER;
    avg_rating NUMERIC;
    rating_distribution JSON;
    recent_reviews_json JSON;
BEGIN
    -- Get total reviews count and average rating
    SELECT 
        COUNT(*),
        ROUND(AVG(rating)::numeric, 2)
    INTO 
        total_reviews_count,
        avg_rating
    FROM reviews
    WHERE reviewee_id = profile_id 
    AND status = 'published';
    
    -- Get rating distribution
    SELECT json_build_object(
        '5_star', COUNT(*) FILTER (WHERE rating = 5),
        '4_star', COUNT(*) FILTER (WHERE rating = 4),
        '3_star', COUNT(*) FILTER (WHERE rating = 3),
        '2_star', COUNT(*) FILTER (WHERE rating = 2),
        '1_star', COUNT(*) FILTER (WHERE rating = 1)
    ) INTO rating_distribution
    FROM reviews
    WHERE reviewee_id = profile_id 
    AND status = 'published';
    
    -- Get recent reviews (simplified approach to avoid GROUP BY issues)
    SELECT json_agg(
        json_build_object(
            'id', review_data.id,
            'rating', review_data.rating,
            'title', review_data.title,
            'comment', review_data.comment,
            'reviewer_name', review_data.reviewer_name,
            'service_type', review_data.service_type,
            'created_at', review_data.created_at
        )
    ) INTO recent_reviews_json
    FROM (
        SELECT 
            r.id,
            r.rating,
            r.title,
            r.comment,
            r.service_type,
            r.created_at,
            CASE 
                WHEN r.is_anonymous THEN 'Anonymous'
                ELSE p.full_name
            END as reviewer_name
        FROM reviews r
        LEFT JOIN profiles p ON r.reviewer_id = p.id
        WHERE r.reviewee_id = profile_id 
        AND r.status = 'published'
        ORDER BY r.created_at DESC
        LIMIT 5
    ) review_data;
    
    -- Build the final result
    result := json_build_object(
        'total_reviews', COALESCE(total_reviews_count, 0),
        'average_rating', COALESCE(avg_rating, 0),
        'rating_distribution', COALESCE(rating_distribution, '{}'::json),
        'recent_reviews', COALESCE(recent_reviews_json, '[]'::json)
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- 3. Grant permissions
GRANT EXECUTE ON FUNCTION get_review_stats(UUID) TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON reviews TO authenticated;

-- 4. Create indexes for performance (if they don't exist)
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id, reviewee_role);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON reviews(reviewer_id, reviewer_role);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);

-- 5. Add some test data if no reviews exist
DO $$
DECLARE
    sample_doctor_id UUID;
    sample_patient_id UUID;
    review_count INTEGER;
BEGIN
    -- Get sample profiles
    SELECT id INTO sample_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    SELECT id INTO sample_patient_id FROM profiles WHERE role = 'patient' LIMIT 1;
    
    -- Check if reviews exist
    SELECT COUNT(*) INTO review_count FROM reviews;
    
    -- Add sample reviews if none exist and we have sample profiles
    IF review_count = 0 AND sample_doctor_id IS NOT NULL AND sample_patient_id IS NOT NULL THEN
        INSERT INTO reviews (reviewer_id, reviewer_role, reviewee_id, reviewee_role, rating, title, comment, service_type)
        VALUES 
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 5, 'Excellent Care', 'Dr. was very professional and thorough. Highly recommend!', 'appointment'),
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 4, 'Good Experience', 'Very knowledgeable and caring doctor.', 'appointment'),
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 5, 'Amazing Doctor', 'Best doctor I have ever seen. Very caring and professional.', 'appointment');
        
        RAISE NOTICE '✅ Added sample reviews for testing';
    END IF;
END;
$$;

-- 6. Test the function
DO $$
DECLARE
    test_doctor_id UUID;
    test_result JSON;
BEGIN
    -- Get a doctor to test with
    SELECT id INTO test_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    
    IF test_doctor_id IS NOT NULL THEN
        SELECT get_review_stats(test_doctor_id) INTO test_result;
        RAISE NOTICE '✅ Test result for doctor %: %', test_doctor_id, test_result;
    ELSE
        RAISE NOTICE '⚠️ No doctors found for testing';
    END IF;
END;
$$;

-- 7. Show current reviews count
SELECT 
    'Current reviews in database:' as status,
    COUNT(*) as total_reviews,
    COUNT(DISTINCT reviewee_id) as doctors_with_reviews
FROM reviews 
WHERE status = 'published';
