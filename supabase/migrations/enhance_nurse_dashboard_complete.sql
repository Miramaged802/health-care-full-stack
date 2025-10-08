/*
  Enhanced Nurse Dashboard Migration - Complete Production Setup
  Technical Lead: Full-stack implementation with comprehensive Supabase integration
  
  This migration ensures all nurse dashboard functionality is properly supported
  with enhanced database structure, relationships, and security policies.
*/

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. Ensure profiles table has all required nurse fields
DO $$
BEGIN
  -- Add nurse-specific columns if they don't exist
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
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'profiles' AND column_name = 'emergency_contact') THEN
    ALTER TABLE profiles ADD COLUMN emergency_contact JSONB;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'profiles' AND column_name = 'medical_conditions') THEN
    ALTER TABLE profiles ADD COLUMN medical_conditions TEXT[];
  END IF;
END $$;

-- 2. Create or update shift_requests table
CREATE TABLE IF NOT EXISTS shift_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    shift_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    shift_type VARCHAR(50) NOT NULL CHECK (shift_type IN (
        'Day Shift', 'Night Shift', 'Evening Shift', 'Weekend Shift',
        'Holiday Shift', 'Emergency Cover', 'Home Visit', 'On-Call'
    )),
    department VARCHAR(100) NOT NULL,
    location VARCHAR(200) NOT NULL,
    max_patients INTEGER DEFAULT 6 CHECK (max_patients > 0 AND max_patients <= 20),
    special_requirements TEXT,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    notes TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending', 'approved', 'rejected', 'cancelled', 'completed'
    )),
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID REFERENCES profiles(id),
    rejected_at TIMESTAMP WITH TIME ZONE,
    rejected_by UUID REFERENCES profiles(id),
    rejection_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_shift_time CHECK (start_time < end_time),
    CONSTRAINT future_shift_date CHECK (shift_date >= CURRENT_DATE)
);

-- 3. Create or update nurse_reports table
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
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('draft', 'completed', 'reviewed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create or update messages table with enhanced structure
DO $$
BEGIN
  -- Check if messages table exists and has the right structure
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
    CREATE TABLE messages (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('patient', 'doctor', 'nurse', 'admin')),
        recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        recipient_role VARCHAR(20) NOT NULL CHECK (recipient_role IN ('patient', 'doctor', 'nurse', 'admin')),
        subject VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
        status VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('draft', 'sent', 'delivered', 'read')),
        is_read BOOLEAN DEFAULT FALSE,
        sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        read_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  ELSE
    -- Add missing columns to existing messages table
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
  END IF;
END $$;

-- 5. Create nurse_patient_assignments table
CREATE TABLE IF NOT EXISTS nurse_patient_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    assigned_date DATE NOT NULL DEFAULT CURRENT_DATE,
    assignment_type VARCHAR(50) NOT NULL CHECK (assignment_type IN (
        'Primary Care', 'Home Visit', 'Emergency', 'Temporary', 'Specialist Care'
    )),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'transferred', 'cancelled')),
    notes TEXT,
    assigned_by UUID REFERENCES profiles(id),
    start_date DATE DEFAULT CURRENT_DATE,
    end_date DATE,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Prevent duplicate active assignments
    UNIQUE(nurse_id, patient_id, assignment_type) WHERE status = 'active'
);

-- 6. Create nurse_activities table
CREATE TABLE IF NOT EXISTS nurse_activities (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    activity_type VARCHAR(50) NOT NULL CHECK (activity_type IN (
        'Patient Visit', 'Report Created', 'Shift Completed', 'Message Sent', 
        'Training Completed', 'Emergency Response', 'Medication Administration',
        'Shift Requested', 'Patient Assignment', 'Document Review'
    )),
    description TEXT NOT NULL,
    patient_id UUID REFERENCES profiles(id),
    related_id UUID, -- Can reference shift_requests, nurse_reports, messages, etc.
    activity_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    duration_minutes INTEGER CHECK (duration_minutes > 0 AND duration_minutes <= 1440),
    location VARCHAR(200),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Create comprehensive indexes for performance
-- Shift requests indexes
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON shift_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_date_status ON shift_requests(shift_date, status);
CREATE INDEX IF NOT EXISTS idx_shift_requests_department ON shift_requests(department);
CREATE INDEX IF NOT EXISTS idx_shift_requests_priority ON shift_requests(priority);
CREATE INDEX IF NOT EXISTS idx_shift_requests_requested_at ON shift_requests(requested_at);

-- Nurse reports indexes
CREATE INDEX IF NOT EXISTS idx_nurse_reports_nurse_id ON nurse_reports(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_patient_id ON nurse_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_created_at ON nurse_reports(created_at);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_status ON nurse_reports(status);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_type ON nurse_reports(report_type);

-- Messages indexes
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON messages(sent_at);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
CREATE INDEX IF NOT EXISTS idx_messages_priority ON messages(priority);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_unread ON messages(recipient_id, is_read) WHERE is_read = FALSE;

-- Patient assignments indexes
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_nurse_id ON nurse_patient_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_patient_id ON nurse_patient_assignments(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_status ON nurse_patient_assignments(status);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_assigned_date ON nurse_patient_assignments(assigned_date);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_type ON nurse_patient_assignments(assignment_type);

-- Activities indexes
CREATE INDEX IF NOT EXISTS idx_nurse_activities_nurse_id ON nurse_activities(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_activity_date ON nurse_activities(activity_date);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_patient_id ON nurse_activities(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_type ON nurse_activities(activity_type);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_related_id ON nurse_activities(related_id);

-- Profile indexes for nurse-specific queries
CREATE INDEX IF NOT EXISTS idx_profiles_role_active ON profiles(role, is_active) WHERE role IN ('nurse', 'doctor', 'patient');
CREATE INDEX IF NOT EXISTS idx_profiles_department ON profiles(department) WHERE role = 'nurse';
CREATE INDEX IF NOT EXISTS idx_profiles_specialization ON profiles(specialization) WHERE role IN ('nurse', 'doctor');

-- Full-text search indexes
CREATE INDEX IF NOT EXISTS idx_nurse_reports_observations_fts ON nurse_reports USING gin(to_tsvector('english', observations));
CREATE INDEX IF NOT EXISTS idx_messages_content_fts ON messages USING gin(to_tsvector('english', subject || ' ' || message));

-- 8. Enable Row Level Security (RLS)
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_activities ENABLE ROW LEVEL SECURITY;

-- 9. Create comprehensive RLS policies

-- Shift Requests Policies
DROP POLICY IF EXISTS "Nurses can manage their own shift requests" ON shift_requests;
CREATE POLICY "Nurses can manage their own shift requests" ON shift_requests
    FOR ALL USING (auth.uid() = nurse_id);

DROP POLICY IF EXISTS "Doctors and admins can view and manage shift requests" ON shift_requests;
CREATE POLICY "Doctors and admins can view and manage shift requests" ON shift_requests
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND role IN ('doctor', 'admin') 
                AND is_active = true)
    );

-- Nurse Reports Policies
DROP POLICY IF EXISTS "Nurses can manage their own reports" ON nurse_reports;
CREATE POLICY "Nurses can manage their own reports" ON nurse_reports
    FOR ALL USING (auth.uid() = nurse_id);

DROP POLICY IF EXISTS "Doctors can view and manage nurse reports" ON nurse_reports;
CREATE POLICY "Doctors can view and manage nurse reports" ON nurse_reports
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND role = 'doctor' 
                AND is_active = true)
    );

DROP POLICY IF EXISTS "Patients can view their own reports" ON nurse_reports;
CREATE POLICY "Patients can view their own reports" ON nurse_reports
    FOR SELECT USING (auth.uid() = patient_id);

-- Messages Policies
DROP POLICY IF EXISTS "Users can view their own messages" ON messages;
CREATE POLICY "Users can view their own messages" ON messages
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

DROP POLICY IF EXISTS "Users can send messages" ON messages;
CREATE POLICY "Users can send messages" ON messages
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Recipients can update message status" ON messages;
CREATE POLICY "Recipients can update message status" ON messages
    FOR UPDATE USING (auth.uid() = recipient_id);

-- Patient Assignments Policies
DROP POLICY IF EXISTS "Nurses can view their assignments" ON nurse_patient_assignments;
CREATE POLICY "Nurses can view their assignments" ON nurse_patient_assignments
    FOR SELECT USING (auth.uid() = nurse_id);

DROP POLICY IF EXISTS "Patients can view their assignments" ON nurse_patient_assignments;
CREATE POLICY "Patients can view their assignments" ON nurse_patient_assignments
    FOR SELECT USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Doctors and admins can manage assignments" ON nurse_patient_assignments;
CREATE POLICY "Doctors and admins can manage assignments" ON nurse_patient_assignments
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND role IN ('doctor', 'admin') 
                AND is_active = true)
    );

-- Activities Policies
DROP POLICY IF EXISTS "Nurses can manage their activities" ON nurse_activities;
CREATE POLICY "Nurses can manage their activities" ON nurse_activities
    FOR ALL USING (auth.uid() = nurse_id);

DROP POLICY IF EXISTS "Doctors and admins can view nurse activities" ON nurse_activities;
CREATE POLICY "Doctors and admins can view nurse activities" ON nurse_activities
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles 
                WHERE id = auth.uid() 
                AND role IN ('doctor', 'admin') 
                AND is_active = true)
    );

-- 10. Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_shift_requests_updated_at ON shift_requests;
DROP TRIGGER IF EXISTS update_nurse_reports_updated_at ON nurse_reports;
DROP TRIGGER IF EXISTS update_messages_updated_at ON messages;
DROP TRIGGER IF EXISTS update_nurse_patient_assignments_updated_at ON nurse_patient_assignments;

-- Create triggers
CREATE TRIGGER update_shift_requests_updated_at
    BEFORE UPDATE ON shift_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nurse_reports_updated_at
    BEFORE UPDATE ON nurse_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
    BEFORE UPDATE ON messages
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nurse_patient_assignments_updated_at
    BEFORE UPDATE ON nurse_patient_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 11. Create helpful database functions and views

-- Function to get nurse dashboard statistics
CREATE OR REPLACE FUNCTION get_nurse_dashboard_stats(nurse_id_param UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'totalShiftRequests', (SELECT COUNT(*) FROM shift_requests WHERE nurse_id = nurse_id_param),
        'pendingShifts', (SELECT COUNT(*) FROM shift_requests WHERE nurse_id = nurse_id_param AND status = 'pending'),
        'approvedShifts', (SELECT COUNT(*) FROM shift_requests WHERE nurse_id = nurse_id_param AND status = 'approved'),
        'totalReports', (SELECT COUNT(*) FROM nurse_reports WHERE nurse_id = nurse_id_param),
        'reportsThisWeek', (SELECT COUNT(*) FROM nurse_reports WHERE nurse_id = nurse_id_param AND created_at >= NOW() - INTERVAL '7 days'),
        'activePatients', (SELECT COUNT(*) FROM nurse_patient_assignments WHERE nurse_id = nurse_id_param AND status = 'active'),
        'unreadMessages', (SELECT COUNT(*) FROM messages WHERE recipient_id = nurse_id_param AND is_read = false),
        'totalActivities', (SELECT COUNT(*) FROM nurse_activities WHERE nurse_id = nurse_id_param),
        'activitiesToday', (SELECT COUNT(*) FROM nurse_activities WHERE nurse_id = nurse_id_param AND DATE(activity_date) = CURRENT_DATE)
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- View for nurse performance metrics
CREATE OR REPLACE VIEW nurse_performance_view AS
SELECT 
    p.id as nurse_id,
    p.full_name,
    p.department,
    p.experience_years,
    COUNT(DISTINCT sr.id) as total_shifts,
    COUNT(DISTINCT CASE WHEN sr.status = 'completed' THEN sr.id END) as completed_shifts,
    COUNT(DISTINCT nr.id) as total_reports,
    COUNT(DISTINCT npa.id) as active_patients,
    COUNT(DISTINCT na.id) as total_activities,
    AVG(CASE WHEN sr.status = 'completed' THEN 
        EXTRACT(EPOCH FROM (sr.end_time - sr.start_time))/3600 
    END) as avg_shift_hours
FROM profiles p
LEFT JOIN shift_requests sr ON p.id = sr.nurse_id
LEFT JOIN nurse_reports nr ON p.id = nr.nurse_id
LEFT JOIN nurse_patient_assignments npa ON p.id = npa.nurse_id AND npa.status = 'active'
LEFT JOIN nurse_activities na ON p.id = na.nurse_id
WHERE p.role = 'nurse' AND p.is_active = true
GROUP BY p.id, p.full_name, p.department, p.experience_years;

-- 12. Create sample data for testing (only if tables are empty)
DO $$
DECLARE
    sample_nurse_id UUID;
    sample_patient_id UUID;
    sample_doctor_id UUID;
BEGIN
    -- Only create sample data if tables are empty
    IF (SELECT COUNT(*) FROM shift_requests) = 0 THEN
        -- Get a sample nurse
        SELECT id INTO sample_nurse_id FROM profiles WHERE role = 'nurse' AND is_active = true LIMIT 1;
        
        -- Get a sample patient
        SELECT id INTO sample_patient_id FROM profiles WHERE role = 'patient' AND is_active = true LIMIT 1;
        
        -- Get a sample doctor
        SELECT id INTO sample_doctor_id FROM profiles WHERE role = 'doctor' AND is_active = true LIMIT 1;
        
        IF sample_nurse_id IS NOT NULL THEN
            -- Create sample shift request
            INSERT INTO shift_requests (nurse_id, shift_date, start_time, end_time, shift_type, department, location, priority)
            VALUES (sample_nurse_id, CURRENT_DATE + 1, '08:00', '16:00', 'Day Shift', 'General Medicine', 'Hospital Floor 3', 'normal');
            
            IF sample_patient_id IS NOT NULL THEN
                -- Create sample nurse report
                INSERT INTO nurse_reports (nurse_id, patient_id, report_type, title, observations, patient_condition)
                VALUES (sample_nurse_id, sample_patient_id, 'Daily Care Report', 'Patient Assessment', 'Patient is responding well to treatment.', 'Stable');
                
                -- Create sample patient assignment
                INSERT INTO nurse_patient_assignments (nurse_id, patient_id, assignment_type, assigned_by)
                VALUES (sample_nurse_id, sample_patient_id, 'Primary Care', sample_doctor_id);
                
                -- Create sample activity
                INSERT INTO nurse_activities (nurse_id, activity_type, description, patient_id, duration_minutes)
                VALUES (sample_nurse_id, 'Patient Visit', 'Routine check-up and medication administration', sample_patient_id, 30);
            END IF;
        END IF;
    END IF;
END $$;

-- 13. Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Migration completed successfully
COMMENT ON SCHEMA public IS 'Enhanced Nurse Dashboard - Production Ready Database Schema';

-- Migration completed successfully
COMMENT ON SCHEMA public IS 'Enhanced Nurse Dashboard - Production Ready Database Schema'; 