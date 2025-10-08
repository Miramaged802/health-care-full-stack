-- Function to update rating and total_reviews in profiles table based on reviews
CREATE OR REPLACE FUNCTION update_profile_rating_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the profile's rating and total_reviews when reviews are inserted, updated, or deleted
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
        -- Calculate new stats for the reviewee
        UPDATE profiles 
        SET 
            rating = (
                SELECT COALESCE(AVG(rating), 0.0)
                FROM reviews 
                WHERE reviewee_id = COALESCE(NEW.reviewee_id, OLD.reviewee_id)
                AND reviewee_role = COALESCE(NEW.reviewee_role, OLD.reviewee_role)
                AND status = 'published'
            ),
            total_reviews = (
                SELECT COUNT(*)
                FROM reviews 
                WHERE reviewee_id = COALESCE(NEW.reviewee_id, OLD.reviewee_id)
                AND reviewee_role = COALESCE(NEW.reviewee_role, OLD.reviewee_role)
                AND status = 'published'
            ),
            updated_at = NOW()
        WHERE id = COALESCE(NEW.reviewee_id, OLD.reviewee_id);
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update rating stats
DROP TRIGGER IF EXISTS trigger_update_rating_stats ON reviews;
CREATE TRIGGER trigger_update_rating_stats
    AFTER INSERT OR UPDATE OR DELETE ON reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_profile_rating_stats();

-- Function to manually update all profile ratings (run this once to initialize)
CREATE OR REPLACE FUNCTION update_all_profile_ratings()
RETURNS void AS $$
BEGIN
    UPDATE profiles 
    SET 
        rating = (
            SELECT COALESCE(AVG(rating), 0.0)
            FROM reviews 
            WHERE reviewee_id = profiles.id
            AND status = 'published'
        ),
        total_reviews = (
            SELECT COUNT(*)
            FROM reviews 
            WHERE reviewee_id = profiles.id
            AND status = 'published'
        ),
        updated_at = NOW()
    WHERE role IN ('doctor', 'nurse');
END;
$$ LANGUAGE plpgsql;

-- Run this to initialize all existing profiles with their current ratings
-- SELECT update_all_profile_ratings();
