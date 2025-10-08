-- Migration: Create Nurse Dashboard Tables
-- This migration creates all necessary tables for the nurse dashboard functionality

-- 1. Create shift_requests table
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

-- 2. Create nurse_reports table (separate from medical_records for nurse-specific reports)
CREATE TABLE IF NOT EXISTS nurse_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    report_type VARCHAR(100) NOT NULL,
    title VARCHAR(200) NOT NULL,
    observations TEXT NOT NULL,
    vital_signs JSONB,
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

-- 3. Enhance messages table if it doesn't exist or add nurse-specific fields
CREATE TABLE IF NOT EXISTS messages (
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

-- 4. Create nurse_patient_assignments table for better patient management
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(nurse_id, patient_id, assigned_date)
);

-- 5. Create nurse_activities table for activity tracking
CREATE TABLE IF NOT EXISTS nurse_activities (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    activity_type VARCHAR(50) NOT NULL CHECK (activity_type IN (
        'Patient Visit', 'Report Created', 'Shift Completed', 'Message Sent', 
        'Training Completed', 'Emergency Response', 'Medication Administration'
    )),
    description TEXT NOT NULL,
    patient_id UUID REFERENCES profiles(id),
    related_id UUID, -- Can reference shift_requests, nurse_reports, etc.
    activity_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    duration_minutes INTEGER,
    location VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON shift_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_shift_date ON shift_requests(shift_date);
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON shift_requests(status);
CREATE INDEX IF NOT EXISTS idx_shift_requests_department ON shift_requests(department);

CREATE INDEX IF NOT EXISTS idx_nurse_reports_nurse_id ON nurse_reports(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_patient_id ON nurse_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_created_at ON nurse_reports(created_at);

CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at ON messages(sent_at);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);

CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_nurse_id ON nurse_patient_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_patient_id ON nurse_patient_assignments(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_patient_assignments_status ON nurse_patient_assignments(status);

CREATE INDEX IF NOT EXISTS idx_nurse_activities_nurse_id ON nurse_activities(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_activity_date ON nurse_activities(activity_date);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_patient_id ON nurse_activities(patient_id);

-- Row Level Security (RLS) Policies
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_activities ENABLE ROW LEVEL SECURITY;

-- Shift Requests Policies
CREATE POLICY "Nurses can manage their own shift requests" ON shift_requests
    FOR ALL USING (auth.uid() = nurse_id);

CREATE POLICY "Doctors can view and approve shift requests" ON shift_requests
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
    );

CREATE POLICY "Doctors can update shift request status" ON shift_requests
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
    );

-- Nurse Reports Policies
CREATE POLICY "Nurses can manage their own reports" ON nurse_reports
    FOR ALL USING (auth.uid() = nurse_id);

CREATE POLICY "Doctors can view nurse reports" ON nurse_reports
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
    );

CREATE POLICY "Patients can view their own reports" ON nurse_reports
    FOR SELECT USING (auth.uid() = patient_id);

-- Messages Policies
CREATE POLICY "Users can view their own messages" ON messages
    FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can send messages" ON messages
    FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Recipients can update message status" ON messages
    FOR UPDATE USING (auth.uid() = recipient_id);

-- Nurse Patient Assignments Policies
CREATE POLICY "Nurses can view their assignments" ON nurse_patient_assignments
    FOR SELECT USING (auth.uid() = nurse_id);

CREATE POLICY "Patients can view their assignments" ON nurse_patient_assignments
    FOR SELECT USING (auth.uid() = patient_id);

CREATE POLICY "Doctors can manage assignments" ON nurse_patient_assignments
    FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
    );

-- Nurse Activities Policies
CREATE POLICY "Nurses can manage their activities" ON nurse_activities
    FOR ALL USING (auth.uid() = nurse_id);

CREATE POLICY "Doctors can view nurse activities" ON nurse_activities
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
    );

-- Triggers for updated_at timestamps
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