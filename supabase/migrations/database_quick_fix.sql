-- 🚨 URGENT NURSE DASHBOARD DATABASE FIX 🚨
-- Copy this ENTIRE script and run it in Supabase SQL Editor
-- إصلاح عاجل لقاعدة بيانات لوحة تحكم الممرضة

-- 1. Create shift_requests table
CREATE TABLE IF NOT EXISTS shift_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    shift_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    shift_type VARCHAR(50) NOT NULL,
    department VARCHAR(100) NOT NULL,
    location VARCHAR(200) NOT NULL,
    max_patients INTEGER DEFAULT 6,
    special_requirements TEXT,
    priority VARCHAR(20) DEFAULT 'normal',
    notes TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID REFERENCES profiles(id),
    rejected_at TIMESTAMP WITH TIME ZONE,
    rejected_by UUID REFERENCES profiles(id),
    rejection_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create nurse_reports table
CREATE TABLE IF NOT EXISTS nurse_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    report_type VARCHAR(100) NOT NULL,
    title VARCHAR(200) NOT NULL,
    observations TEXT NOT NULL,
    vital_signs JSONB DEFAULT '{}',
    medications_administered TEXT,
    procedures_performed TEXT,
    patient_condition VARCHAR(50),
    recommendations TEXT,
    follow_up_date DATE,
    notes TEXT,
    status VARCHAR(20) DEFAULT 'completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create nurse_patient_assignments table
CREATE TABLE IF NOT EXISTS nurse_patient_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    assigned_date DATE NOT NULL DEFAULT CURRENT_DATE,
    assignment_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    notes TEXT,
    assigned_by UUID REFERENCES profiles(id),
    start_date DATE DEFAULT CURRENT_DATE,
    end_date DATE,
    priority VARCHAR(20) DEFAULT 'normal',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create nurse_activities table
CREATE TABLE IF NOT EXISTS nurse_activities (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    activity_type VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    patient_id UUID REFERENCES profiles(id),
    related_id UUID,
    activity_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    duration_minutes INTEGER,
    location VARCHAR(200),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Add missing columns to existing tables
DO $$
BEGIN
    -- Add nurse-specific columns to profiles
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'license_number') THEN
        ALTER TABLE profiles ADD COLUMN license_number VARCHAR(50);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'experience_years') THEN
        ALTER TABLE profiles ADD COLUMN experience_years INTEGER;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'department') THEN
        ALTER TABLE profiles ADD COLUMN department VARCHAR(100);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'specialization') THEN
        ALTER TABLE profiles ADD COLUMN specialization VARCHAR(200);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' AND column_name = 'bio') THEN
        ALTER TABLE profiles ADD COLUMN bio TEXT;
    END IF;

    -- Add missing columns to messages table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'sender_role') THEN
        ALTER TABLE messages ADD COLUMN sender_role VARCHAR(20) DEFAULT 'patient';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'recipient_role') THEN
        ALTER TABLE messages ADD COLUMN recipient_role VARCHAR(20) DEFAULT 'doctor';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'priority') THEN
        ALTER TABLE messages ADD COLUMN priority VARCHAR(20) DEFAULT 'normal';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'sent_at') THEN
        ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'read_at') THEN
        ALTER TABLE messages ADD COLUMN read_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'status') THEN
        ALTER TABLE messages ADD COLUMN status VARCHAR(20) DEFAULT 'sent';
    END IF;
END $$;

-- 6. Enable Row Level Security
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_activities ENABLE ROW LEVEL SECURITY;

-- 7. Drop existing policies if they exist and create new ones
DROP POLICY IF EXISTS "Nurses can manage their own shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Nurses can manage their own reports" ON nurse_reports;
DROP POLICY IF EXISTS "Nurses can view their assignments" ON nurse_patient_assignments;
DROP POLICY IF EXISTS "Nurses can manage their activities" ON nurse_activities;
DROP POLICY IF EXISTS "Doctors can view and manage shift requests" ON shift_requests;
DROP POLICY IF EXISTS "Doctors can view nurse reports" ON nurse_reports;
DROP POLICY IF EXISTS "Patients can view their own reports" ON nurse_reports;
DROP POLICY IF EXISTS "Patients can view their assignments" ON nurse_patient_assignments;
DROP POLICY IF EXISTS "Doctors can manage patient assignments" ON nurse_patient_assignments;
DROP POLICY IF EXISTS "Doctors can view nurse activities" ON nurse_activities;

-- Create comprehensive RLS policies
CREATE POLICY "Nurses can manage their own shift requests" ON shift_requests
    FOR ALL USING (auth.uid() = nurse_id);

CREATE POLICY "Doctors can view and manage shift requests" ON shift_requests
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('doctor', 'admin')
        )
    );

CREATE POLICY "Nurses can manage their own reports" ON nurse_reports
    FOR ALL USING (auth.uid() = nurse_id);

CREATE POLICY "Doctors can view nurse reports" ON nurse_reports
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('doctor', 'admin')
        )
    );

CREATE POLICY "Patients can view their own reports" ON nurse_reports
    FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Nurses can view their assignments" ON nurse_patient_assignments
    FOR SELECT USING (auth.uid() = nurse_id);

CREATE POLICY "Patients can view their assignments" ON nurse_patient_assignments
    FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Doctors can manage patient assignments" ON nurse_patient_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('doctor', 'admin')
        )
    );

CREATE POLICY "Nurses can manage their activities" ON nurse_activities
    FOR ALL USING (auth.uid() = nurse_id);

CREATE POLICY "Doctors can view nurse activities" ON nurse_activities
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('doctor', 'admin')
        )
    );

-- 8. Create performance indexes
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON shift_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_date ON shift_requests(shift_date);
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON shift_requests(status);
CREATE INDEX IF NOT EXISTS idx_shift_requests_priority ON shift_requests(priority);

CREATE INDEX IF NOT EXISTS idx_nurse_reports_nurse_id ON nurse_reports(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_patient_id ON nurse_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_created_at ON nurse_reports(created_at);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_status ON nurse_reports(status);

CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_nurse_id ON nurse_patient_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_patient_id ON nurse_patient_assignments(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_status ON nurse_patient_assignments(status);

CREATE INDEX IF NOT EXISTS idx_nurse_activities_nurse_id ON nurse_activities(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_patient_id ON nurse_activities(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_date ON nurse_activities(activity_date);

CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON messages(sent_at);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
CREATE INDEX IF NOT EXISTS idx_messages_priority ON messages(priority);

-- 9. Create helpful database functions
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 10. Create triggers for automatic timestamp updates
DROP TRIGGER IF EXISTS update_shift_requests_updated_at ON shift_requests;
CREATE TRIGGER update_shift_requests_updated_at
    BEFORE UPDATE ON shift_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_nurse_reports_updated_at ON nurse_reports;
CREATE TRIGGER update_nurse_reports_updated_at
    BEFORE UPDATE ON nurse_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_nurse_patient_assignments_updated_at ON nurse_patient_assignments;
CREATE TRIGGER update_nurse_patient_assignments_updated_at
    BEFORE UPDATE ON nurse_patient_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 11. Insert sample data for testing (Optional - Remove in production)
-- INSERT INTO shift_requests (nurse_id, shift_date, start_time, end_time, shift_type, department, location, priority)
-- SELECT id, CURRENT_DATE + INTERVAL '1 day', '08:00', '16:00', 'Day Shift', 'General Medicine', 'Hospital Ward A', 'normal'
-- FROM profiles WHERE role = 'nurse' LIMIT 1;

-- 12. Grant necessary permissions (if needed)
-- GRANT ALL ON shift_requests TO authenticated;
-- GRANT ALL ON nurse_reports TO authenticated;
-- GRANT ALL ON nurse_patient_assignments TO authenticated;
-- GRANT ALL ON nurse_activities TO authenticated;

-- 13. Success message
DO $$
BEGIN
    RAISE NOTICE '✅ Nurse Dashboard Database Setup Complete!';
    RAISE NOTICE 'Tables created: shift_requests, nurse_reports, nurse_patient_assignments, nurse_activities';
    RAISE NOTICE 'Enhanced messages table with new columns';
    RAISE NOTICE 'RLS policies configured for security';
    RAISE NOTICE 'Performance indexes created';
    RAISE NOTICE 'Automatic timestamp triggers configured';
    RAISE NOTICE '';
    RAISE NOTICE '🎯 Your nurse dashboard is now fully functional!';
    RAISE NOTICE 'Features available:';
    RAISE NOTICE '- 📋 Complete Reports Management';
    RAISE NOTICE '- 🕐 Shift Requests & Scheduling';
    RAISE NOTICE '- 💬 Real-time Messaging System';
    RAISE NOTICE '- 👥 Patient Assignment Management';
    RAISE NOTICE '- 📊 Comprehensive Dashboard Statistics';
END $$; 