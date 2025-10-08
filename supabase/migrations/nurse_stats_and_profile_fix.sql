-- 🚨 NURSE STATS AND PROFILE ENHANCEMENT 🚨
-- This migration creates nurse_stats table and ensures all profile functionality works
-- إنشاء جدول إحصائيات الممرضات وضمان عمل جميع وظائف الملف الشخصي

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CREATE NURSE_STATS TABLE
-- This table stores comprehensive nurse statistics and performance metrics
CREATE TABLE IF NOT EXISTS nurse_stats (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    
    -- Performance Metrics
    total_patients_served INTEGER DEFAULT 0,
    active_patients INTEGER DEFAULT 0,
    completed_assignments INTEGER DEFAULT 0,
    total_reports_created INTEGER DEFAULT 0,
    total_shifts_worked INTEGER DEFAULT 0,
    total_hours_worked DECIMAL(10,2) DEFAULT 0.00,
    
    -- Quality Metrics
    patient_satisfaction_score DECIMAL(3,2) DEFAULT 0.00, -- 0.00 to 5.00
    report_accuracy_score DECIMAL(3,2) DEFAULT 0.00, -- 0.00 to 5.00
    punctuality_score DECIMAL(3,2) DEFAULT 0.00, -- 0.00 to 5.00
    
    -- Activity Metrics
    total_messages_sent INTEGER DEFAULT 0,
    total_messages_received INTEGER DEFAULT 0,
    emergency_responses INTEGER DEFAULT 0,
    training_sessions_completed INTEGER DEFAULT 0,
    
    -- Time-based Metrics
    avg_response_time_minutes INTEGER DEFAULT 0,
    avg_visit_duration_minutes INTEGER DEFAULT 0,
    total_overtime_hours DECIMAL(10,2) DEFAULT 0.00,
    
    -- Specialization Stats
    primary_specialization VARCHAR(100),
    secondary_specializations TEXT[],
    certifications_count INTEGER DEFAULT 0,
    
    -- Monthly/Yearly Breakdowns
    stats_month INTEGER DEFAULT EXTRACT(MONTH FROM CURRENT_DATE),
    stats_year INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
    
    -- Rating and Recognition
    peer_rating DECIMAL(3,2) DEFAULT 0.00,
    supervisor_rating DECIMAL(3,2) DEFAULT 0.00,
    patient_feedback_count INTEGER DEFAULT 0,
    commendations_received INTEGER DEFAULT 0,
    
    -- Timestamps
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    UNIQUE(nurse_id, stats_month, stats_year),
    CHECK (patient_satisfaction_score >= 0 AND patient_satisfaction_score <= 5),
    CHECK (report_accuracy_score >= 0 AND report_accuracy_score <= 5),
    CHECK (punctuality_score >= 0 AND punctuality_score <= 5),
    CHECK (peer_rating >= 0 AND peer_rating <= 5),
    CHECK (supervisor_rating >= 0 AND supervisor_rating <= 5)
);

-- 2. ENSURE ALL REQUIRED PROFILE COLUMNS EXIST
DO $$
BEGIN
    -- Add nurse-specific columns to profiles if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'license_number') THEN
        ALTER TABLE profiles ADD COLUMN license_number VARCHAR(50);
        RAISE NOTICE '✅ Added license_number column to profiles';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'experience_years') THEN
        ALTER TABLE profiles ADD COLUMN experience_years INTEGER;
        RAISE NOTICE '✅ Added experience_years column to profiles';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'department') THEN
        ALTER TABLE profiles ADD COLUMN department VARCHAR(100);
        RAISE NOTICE '✅ Added department column to profiles';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'specialization') THEN
        ALTER TABLE profiles ADD COLUMN specialization VARCHAR(200);
        RAISE NOTICE '✅ Added specialization column to profiles';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'bio') THEN
        ALTER TABLE profiles ADD COLUMN bio TEXT;
        RAISE NOTICE '✅ Added bio column to profiles';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'avatar_url') THEN
        ALTER TABLE profiles ADD COLUMN avatar_url TEXT;
        RAISE NOTICE '✅ Added avatar_url column to profiles';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'is_active') THEN
        ALTER TABLE profiles ADD COLUMN is_active BOOLEAN DEFAULT true;
        RAISE NOTICE '✅ Added is_active column to profiles';
    END IF;
END $$;

-- 3. CREATE STORAGE BUCKET FOR PROFILE PHOTOS
-- This ensures profile photos can be uploaded and stored
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars',
    'avatars',
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- 4. ENABLE ROW LEVEL SECURITY
ALTER TABLE nurse_stats ENABLE ROW LEVEL SECURITY;

-- 5. CREATE RLS POLICIES FOR NURSE_STATS
CREATE POLICY "Nurses can view their own stats" ON nurse_stats
    FOR SELECT USING (nurse_id = auth.uid());

CREATE POLICY "Nurses can update their own stats" ON nurse_stats
    FOR UPDATE USING (nurse_id = auth.uid());

CREATE POLICY "System can insert nurse stats" ON nurse_stats
    FOR INSERT WITH CHECK (nurse_id = auth.uid());

CREATE POLICY "Admins can view all nurse stats" ON nurse_stats
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- 6. CREATE STORAGE POLICIES FOR AVATARS
CREATE POLICY "Avatar images are publicly accessible" ON storage.objects
    FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'avatars' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can update their own avatar" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'avatars' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can delete their own avatar" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'avatars' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- 7. CREATE INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_nurse_stats_nurse_id ON nurse_stats(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_stats_month_year ON nurse_stats(stats_month, stats_year);
CREATE INDEX IF NOT EXISTS idx_nurse_stats_created_at ON nurse_stats(created_at);
CREATE INDEX IF NOT EXISTS idx_nurse_stats_last_updated ON nurse_stats(last_updated);

-- 8. CREATE TRIGGERS FOR AUTOMATIC STATS UPDATES
CREATE OR REPLACE FUNCTION update_nurse_stats_trigger()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_nurse_stats_last_updated
    BEFORE UPDATE ON nurse_stats
    FOR EACH ROW EXECUTE FUNCTION update_nurse_stats_trigger();

-- 9. CREATE FUNCTIONS FOR NURSE STATS MANAGEMENT

-- Function to initialize nurse stats for a new nurse
CREATE OR REPLACE FUNCTION initialize_nurse_stats(nurse_id_param UUID)
RETURNS nurse_stats AS $$
DECLARE
    result nurse_stats;
    nurse_profile profiles;
BEGIN
    -- Get nurse profile information
    SELECT * INTO nurse_profile FROM profiles WHERE id = nurse_id_param;
    
    -- Insert initial stats record
    INSERT INTO nurse_stats (
        nurse_id,
        primary_specialization,
        stats_month,
        stats_year
    ) VALUES (
        nurse_id_param,
        nurse_profile.specialization,
        EXTRACT(MONTH FROM CURRENT_DATE),
        EXTRACT(YEAR FROM CURRENT_DATE)
    )
    ON CONFLICT (nurse_id, stats_month, stats_year) 
    DO UPDATE SET last_updated = NOW()
    RETURNING * INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update nurse stats when activities happen
CREATE OR REPLACE FUNCTION update_nurse_activity_stats(
    nurse_id_param UUID,
    activity_type_param VARCHAR(50),
    additional_data JSONB DEFAULT '{}'::jsonb
)
RETURNS BOOLEAN AS $$
DECLARE
    current_month INTEGER := EXTRACT(MONTH FROM CURRENT_DATE);
    current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE);
BEGIN
    -- Ensure stats record exists for current month
    INSERT INTO nurse_stats (nurse_id, stats_month, stats_year)
    VALUES (nurse_id_param, current_month, current_year)
    ON CONFLICT (nurse_id, stats_month, stats_year) DO NOTHING;
    
    -- Update relevant stats based on activity type
    CASE activity_type_param
        WHEN 'Patient Visit' THEN
            UPDATE nurse_stats 
            SET total_patients_served = total_patients_served + 1,
                last_updated = NOW()
            WHERE nurse_id = nurse_id_param 
            AND stats_month = current_month 
            AND stats_year = current_year;
            
        WHEN 'Report Created' THEN
            UPDATE nurse_stats 
            SET total_reports_created = total_reports_created + 1,
                last_updated = NOW()
            WHERE nurse_id = nurse_id_param 
            AND stats_month = current_month 
            AND stats_year = current_year;
            
        WHEN 'Shift Completed' THEN
            UPDATE nurse_stats 
            SET total_shifts_worked = total_shifts_worked + 1,
                total_hours_worked = total_hours_worked + COALESCE((additional_data->>'hours')::DECIMAL, 8.0),
                last_updated = NOW()
            WHERE nurse_id = nurse_id_param 
            AND stats_month = current_month 
            AND stats_year = current_year;
            
        WHEN 'Message Sent' THEN
            UPDATE nurse_stats 
            SET total_messages_sent = total_messages_sent + 1,
                last_updated = NOW()
            WHERE nurse_id = nurse_id_param 
            AND stats_month = current_month 
            AND stats_year = current_year;
            
        WHEN 'Emergency Response' THEN
            UPDATE nurse_stats 
            SET emergency_responses = emergency_responses + 1,
                last_updated = NOW()
            WHERE nurse_id = nurse_id_param 
            AND stats_month = current_month 
            AND stats_year = current_year;
    END CASE;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get comprehensive nurse stats
CREATE OR REPLACE FUNCTION get_nurse_comprehensive_stats(nurse_id_param UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
    current_month INTEGER := EXTRACT(MONTH FROM CURRENT_DATE);
    current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE);
BEGIN
    SELECT json_build_object(
        'current_month_stats', (
            SELECT row_to_json(ns) FROM nurse_stats ns 
            WHERE ns.nurse_id = nurse_id_param 
            AND ns.stats_month = current_month 
            AND ns.stats_year = current_year
        ),
        'total_lifetime_stats', (
            SELECT json_build_object(
                'total_patients_served', COALESCE(SUM(total_patients_served), 0),
                'total_reports_created', COALESCE(SUM(total_reports_created), 0),
                'total_shifts_worked', COALESCE(SUM(total_shifts_worked), 0),
                'total_hours_worked', COALESCE(SUM(total_hours_worked), 0),
                'avg_patient_satisfaction', COALESCE(AVG(patient_satisfaction_score), 0),
                'avg_report_accuracy', COALESCE(AVG(report_accuracy_score), 0),
                'avg_punctuality', COALESCE(AVG(punctuality_score), 0),
                'total_emergency_responses', COALESCE(SUM(emergency_responses), 0),
                'total_commendations', COALESCE(SUM(commendations_received), 0)
            )
            FROM nurse_stats 
            WHERE nurse_id = nurse_id_param
        ),
        'last_6_months_trend', (
            SELECT json_agg(
                json_build_object(
                    'month', stats_month,
                    'year', stats_year,
                    'patients_served', total_patients_served,
                    'reports_created', total_reports_created,
                    'shifts_worked', total_shifts_worked,
                    'satisfaction_score', patient_satisfaction_score
                )
            )
            FROM nurse_stats 
            WHERE nurse_id = nurse_id_param
            AND (
                (stats_year = current_year AND stats_month <= current_month) OR
                (stats_year = current_year - 1 AND stats_month > current_month - 6)
            )
            ORDER BY stats_year DESC, stats_month DESC
            LIMIT 6
        )
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. CREATE AUTOMATIC TRIGGERS FOR STATS UPDATES
-- These triggers automatically update nurse stats when related activities occur

-- Trigger for shift requests completion
CREATE OR REPLACE FUNCTION update_stats_on_shift_completion()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        PERFORM update_nurse_activity_stats(
            NEW.nurse_id, 
            'Shift Completed',
            json_build_object(
                'hours', EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time))/3600
            )::jsonb
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Only create trigger if shift_requests table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'shift_requests') THEN
        DROP TRIGGER IF EXISTS trigger_shift_completion_stats ON shift_requests;
        CREATE TRIGGER trigger_shift_completion_stats
            AFTER UPDATE ON shift_requests
            FOR EACH ROW EXECUTE FUNCTION update_stats_on_shift_completion();
        RAISE NOTICE '✅ Created shift completion stats trigger';
    END IF;
END $$;

-- Trigger for nurse reports creation
CREATE OR REPLACE FUNCTION update_stats_on_report_creation()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM update_nurse_activity_stats(NEW.nurse_id, 'Report Created');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Only create trigger if nurse_reports table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'nurse_reports') THEN
        DROP TRIGGER IF EXISTS trigger_report_creation_stats ON nurse_reports;
        CREATE TRIGGER trigger_report_creation_stats
            AFTER INSERT ON nurse_reports
            FOR EACH ROW EXECUTE FUNCTION update_stats_on_report_creation();
        RAISE NOTICE '✅ Created report creation stats trigger';
    END IF;
END $$;

-- Trigger for messages sent
CREATE OR REPLACE FUNCTION update_stats_on_message_sent()
RETURNS TRIGGER AS $$
BEGIN
    -- Update stats for sender
    IF EXISTS (SELECT 1 FROM profiles WHERE id = NEW.sender_id AND role = 'nurse') THEN
        PERFORM update_nurse_activity_stats(NEW.sender_id, 'Message Sent');
    END IF;
    
    -- Update received count for recipient
    IF EXISTS (SELECT 1 FROM profiles WHERE id = NEW.recipient_id AND role = 'nurse') THEN
        UPDATE nurse_stats 
        SET total_messages_received = total_messages_received + 1,
            last_updated = NOW()
        WHERE nurse_id = NEW.recipient_id 
        AND stats_month = EXTRACT(MONTH FROM CURRENT_DATE)
        AND stats_year = EXTRACT(YEAR FROM CURRENT_DATE);
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Only create trigger if messages table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        DROP TRIGGER IF EXISTS trigger_message_stats ON messages;
        CREATE TRIGGER trigger_message_stats
            AFTER INSERT ON messages
            FOR EACH ROW EXECUTE FUNCTION update_stats_on_message_sent();
        RAISE NOTICE '✅ Created message stats trigger';
    END IF;
END $$;

-- 11. CREATE SAMPLE NURSE STATS DATA
-- This creates initial stats for existing nurses
DO $$
DECLARE
    nurse_record RECORD;
BEGIN
    FOR nurse_record IN SELECT id FROM profiles WHERE role = 'nurse' LOOP
        PERFORM initialize_nurse_stats(nurse_record.id);
    END LOOP;
    RAISE NOTICE '✅ Initialized nurse stats for all existing nurses';
END $$;

-- 12. SUCCESS MESSAGE
SELECT 
    '🎉 NURSE STATS AND PROFILE SYSTEM SUCCESSFULLY CREATED!' as status,
    'Features created:' as description,
    ARRAY[
        '✅ nurse_stats table with comprehensive metrics',
        '✅ Profile columns (license_number, experience_years, department, specialization, bio, avatar_url)',
        '✅ Storage bucket for profile photos',
        '✅ RLS policies for security',
        '✅ Automatic stats tracking triggers',
        '✅ Helper functions for stats management',
        '✅ Sample data initialization'
    ] as features_added; 