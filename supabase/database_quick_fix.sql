-- 🚨 COMPREHENSIVE DATABASE FIX FOR NURSE DASHBOARD 🚨
-- Copy this ENTIRE script and run it in Supabase SQL Editor
-- إصلاح شامل لقاعدة بيانات لوحة تحكم الممرضة

-- 1. Fix messages table structure (handle column name mismatch)
DO $$
BEGIN
    -- Check if messages table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'messages') THEN
        -- Check if it has 'content' column but not 'message' column
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'content') 
           AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'message') THEN
            -- Rename 'content' to 'message' for consistency
            ALTER TABLE messages RENAME COLUMN content TO message;
            RAISE NOTICE 'Renamed messages.content to messages.message';
        END IF;
        
        -- Add missing columns to messages table
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sender_role') THEN
            ALTER TABLE messages ADD COLUMN sender_role VARCHAR(20) DEFAULT 'patient';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'recipient_role') THEN
            ALTER TABLE messages ADD COLUMN recipient_role VARCHAR(20) DEFAULT 'doctor';
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'sent_at') THEN
            ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'read_at') THEN
            ALTER TABLE messages ADD COLUMN read_at TIMESTAMP WITH TIME ZONE;
        END IF;
        
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'status') THEN
            ALTER TABLE messages ADD COLUMN status VARCHAR(20) DEFAULT 'sent';
        END IF;
        
        -- Update priority column if it exists but has wrong type
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'priority' AND data_type != 'character varying') THEN
            ALTER TABLE messages ALTER COLUMN priority TYPE VARCHAR(20) USING priority::text;
        END IF;
        
        -- Add priority column if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'priority') THEN
            ALTER TABLE messages ADD COLUMN priority VARCHAR(20) DEFAULT 'normal';
        END IF;
        
    ELSE
        -- Create messages table from scratch
        CREATE TABLE messages (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
            sender_role VARCHAR(20) NOT NULL DEFAULT 'patient',
            recipient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
            recipient_role VARCHAR(20) NOT NULL DEFAULT 'doctor',
            subject VARCHAR(200) NOT NULL,
            message TEXT NOT NULL,
            priority VARCHAR(20) DEFAULT 'normal',
            status VARCHAR(20) DEFAULT 'sent',
            is_read BOOLEAN DEFAULT FALSE,
            sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            read_at TIMESTAMP WITH TIME ZONE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        RAISE NOTICE 'Created messages table';
    END IF;
END $$;

-- 2. Create shift_requests table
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

-- 3. Create nurse_reports table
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

-- 4. Create nurse_patient_assignments table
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

-- 5. Create nurse_activities table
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

-- 6. Add missing columns to existing tables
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

    -- Add nurse_request_id to payments table if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'payments' AND column_name = 'nurse_request_id') THEN
        ALTER TABLE payments ADD COLUMN nurse_request_id UUID REFERENCES nurse_requests(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 7. Enable Row Level Security
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- 8. Drop existing policies if they exist and create new ones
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
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;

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

-- Enhanced message policies
CREATE POLICY "Users can view own messages" ON messages
    FOR SELECT USING (sender_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY "Users can send messages" ON messages
    FOR INSERT WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Recipients can update message read status" ON messages
    FOR UPDATE USING (recipient_id = auth.uid());

-- Patient payment creation policy for nurse requests
CREATE POLICY "Patients can create payments for nurse requests" ON payments
    FOR INSERT WITH CHECK (
        patient_id = auth.uid() AND 
        (nurse_request_id IS NULL OR 
         EXISTS (SELECT 1 FROM nurse_requests WHERE id = nurse_request_id AND patient_id = auth.uid()))
    );

-- 9. Create performance indexes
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

CREATE INDEX IF NOT EXISTS idx_payments_nurse_request_id ON payments(nurse_request_id);

-- 10. Create update triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_shift_requests_updated_at
    BEFORE UPDATE ON shift_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nurse_reports_updated_at
    BEFORE UPDATE ON nurse_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nurse_patient_assignments_updated_at
    BEFORE UPDATE ON nurse_patient_assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
    BEFORE UPDATE ON messages
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 11. Success notification
DO $$
BEGIN
    RAISE NOTICE '✅ NURSE DASHBOARD DATABASE SETUP COMPLETE!';
    RAISE NOTICE '📋 Tables created/updated: shift_requests, nurse_reports, nurse_patient_assignments, nurse_activities, messages';
    RAISE NOTICE '🔒 Row Level Security policies applied';
    RAISE NOTICE '⚡ Performance indexes created';
    RAISE NOTICE '🔄 Update triggers configured';
    RAISE NOTICE '💬 Messages table fixed (content → message column)';
    RAISE NOTICE '';
    RAISE NOTICE 'إعداد قاعدة البيانات مكتمل بنجاح! ✅';
    RAISE NOTICE 'جميع الجداول والسياسات والفهارس تم إنشاؤها بنجاح';
END $$; 