-- Create Reviews Table for Rating Doctors and Nurses
-- This migration creates a comprehensive reviews system

-- Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    
    -- Who is reviewing
    reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reviewer_role VARCHAR(20) NOT NULL CHECK (reviewer_role IN ('patient', 'doctor', 'nurse')),
    
    -- Who is being reviewed
    reviewee_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reviewee_role VARCHAR(20) NOT NULL CHECK (reviewee_role IN ('doctor', 'nurse')),
    
    -- Review details
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title VARCHAR(200),
    comment TEXT,
    
    -- Related service (optional - for context)
    related_appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    related_nurse_request_id UUID REFERENCES nurse_requests(id) ON DELETE SET NULL,
    service_type VARCHAR(50) CHECK (service_type IN ('appointment', 'nurse_request', 'general')),
    
    -- Review status
    status VARCHAR(20) DEFAULT 'published' CHECK (status IN ('draft', 'published', 'hidden', 'flagged')),
    is_anonymous BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Prevent duplicate reviews for the same service
    UNIQUE(reviewer_id, related_appointment_id),
    UNIQUE(reviewer_id, related_nurse_request_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id, reviewee_role);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON reviews(reviewer_id, reviewer_role);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_appointment ON reviews(related_appointment_id);
CREATE INDEX IF NOT EXISTS idx_reviews_nurse_request ON reviews(related_nurse_request_id);

-- Create function to update rating statistics in profiles table
CREATE OR REPLACE FUNCTION update_profile_rating_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the reviewee's profile with new rating statistics
    UPDATE profiles SET
        rating = (
            SELECT ROUND(AVG(rating)::numeric, 2)
            FROM reviews 
            WHERE reviewee_id = COALESCE(NEW.reviewee_id, OLD.reviewee_id)
            AND status = 'published'
        ),
        total_reviews = (
            SELECT COUNT(*)
            FROM reviews 
            WHERE reviewee_id = COALESCE(NEW.reviewee_id, OLD.reviewee_id)
            AND status = 'published'
        ),
        updated_at = NOW()
    WHERE id = COALESCE(NEW.reviewee_id, OLD.reviewee_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update rating stats
DROP TRIGGER IF EXISTS trigger_update_rating_stats ON reviews;
CREATE TRIGGER trigger_update_rating_stats
    AFTER INSERT OR UPDATE OR DELETE ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_profile_rating_stats();

-- Create function to get review statistics for a profile
CREATE OR REPLACE FUNCTION get_review_stats(profile_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_reviews', COUNT(*),
        'average_rating', ROUND(AVG(rating)::numeric, 2),
        'rating_distribution', json_build_object(
            '5_star', COUNT(*) FILTER (WHERE rating = 5),
            '4_star', COUNT(*) FILTER (WHERE rating = 4),
            '3_star', COUNT(*) FILTER (WHERE rating = 3),
            '2_star', COUNT(*) FILTER (WHERE rating = 2),
            '1_star', COUNT(*) FILTER (WHERE rating = 1)
        ),
        'recent_reviews', (
            SELECT json_agg(
                json_build_object(
                    'id', r.id,
                    'rating', r.rating,
                    'title', r.title,
                    'comment', r.comment,
                    'reviewer_name', CASE 
                        WHEN r.is_anonymous THEN 'Anonymous'
                        ELSE p.full_name
                    END,
                    'service_type', r.service_type,
                    'created_at', r.created_at
                )
            )
            FROM reviews r
            LEFT JOIN profiles p ON r.reviewer_id = p.id
            WHERE r.reviewee_id = profile_id 
            AND r.status = 'published'
            ORDER BY r.created_at DESC
            LIMIT 5
        )
    ) INTO result
    FROM reviews
    WHERE reviewee_id = profile_id 
    AND status = 'published';
    
    RETURN COALESCE(result, '{"total_reviews": 0, "average_rating": 0}'::json);
END;
$$ LANGUAGE plpgsql;

-- Set up Row Level Security (RLS)
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can read published reviews" ON reviews;
CREATE POLICY "Users can read published reviews" ON reviews
    FOR SELECT 
    USING (status = 'published' OR auth.uid() = reviewer_id);

DROP POLICY IF EXISTS "Users can create reviews" ON reviews;
CREATE POLICY "Users can create reviews" ON reviews
    FOR INSERT 
    WITH CHECK (auth.uid() = reviewer_id);

DROP POLICY IF EXISTS "Users can update their own reviews" ON reviews;
CREATE POLICY "Users can update their own reviews" ON reviews
    FOR UPDATE 
    USING (auth.uid() = reviewer_id)
    WITH CHECK (auth.uid() = reviewer_id);

DROP POLICY IF EXISTS "Users can delete their own reviews" ON reviews;
CREATE POLICY "Users can delete their own reviews" ON reviews
    FOR DELETE 
    USING (auth.uid() = reviewer_id);

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON reviews TO authenticated;
GRANT EXECUTE ON FUNCTION get_review_stats(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_profile_rating_stats() TO authenticated;

-- Add sample reviews for testing (optional)
DO $$
DECLARE
    sample_doctor_id UUID;
    sample_nurse_id UUID;
    sample_patient_id UUID;
BEGIN
    -- Find sample profiles for testing
    SELECT id INTO sample_doctor_id FROM profiles WHERE role = 'doctor' LIMIT 1;
    SELECT id INTO sample_nurse_id FROM profiles WHERE role = 'nurse' LIMIT 1;
    SELECT id INTO sample_patient_id FROM profiles WHERE role = 'patient' LIMIT 1;
    
    -- Insert sample reviews if profiles exist
    IF sample_doctor_id IS NOT NULL AND sample_patient_id IS NOT NULL THEN
        INSERT INTO reviews (reviewer_id, reviewer_role, reviewee_id, reviewee_role, rating, title, comment, service_type)
        VALUES 
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 5, 'Excellent Care', 'Dr. was very professional and thorough. Highly recommend!', 'appointment'),
        (sample_patient_id, 'patient', sample_doctor_id, 'doctor', 4, 'Good Experience', 'Very knowledgeable and caring doctor.', 'appointment');
    END IF;
    
    IF sample_nurse_id IS NOT NULL AND sample_patient_id IS NOT NULL THEN
        INSERT INTO reviews (reviewer_id, reviewer_role, reviewee_id, reviewee_role, rating, title, comment, service_type)
        VALUES 
        (sample_patient_id, 'patient', sample_nurse_id, 'nurse', 5, 'Amazing Nurse', 'Very caring and professional service at home.', 'nurse_request');
    END IF;
    
    RAISE NOTICE 'Sample reviews inserted successfully (if profiles existed)';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not insert sample reviews: %', SQLERRM;
END;
$$;

-- Show summary
SELECT 
    'Reviews table created successfully!' as status,
    COUNT(*) as sample_reviews_count,
    'RLS policies and triggers enabled' as security_status
FROM reviews;
