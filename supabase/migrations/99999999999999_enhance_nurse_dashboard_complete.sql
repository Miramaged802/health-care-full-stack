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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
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

-- 7. Enable Row Level Security (RLS)
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_activities ENABLE ROW LEVEL SECURITY;

-- 8. Create RLS policies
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

DROP POLICY IF EXISTS "Doctors can view nurse reports" ON nurse_reports;
CREATE POLICY "Doctors can view nurse reports" ON nurse_reports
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

-- 9. Create comprehensive indexes
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON shift_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_date_status ON shift_requests(shift_date, status);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_nurse_id ON nurse_reports(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_patient_id ON nurse_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_unread ON messages(recipient_id, is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_nurse_id ON nurse_patient_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_nurse_id ON nurse_activities(nurse_id);

-- 10. Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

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

COMMENT ON SCHEMA public IS 'Enhanced Nurse Dashboard - Production Ready Database Schema'; 