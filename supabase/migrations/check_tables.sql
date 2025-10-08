-- Check and create missing tables to eliminate console errors
-- Run this in Supabase SQL Editor

-- 1. Check if messages table has sent_at column, if not add it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'messages' AND column_name = 'sent_at'
    ) THEN
        ALTER TABLE messages ADD COLUMN sent_at TIMESTAMPTZ DEFAULT NOW();
        UPDATE messages SET sent_at = created_at WHERE sent_at IS NULL;
    END IF;
END $$;

-- 2. Create nurse_reports table if it doesn't exist
CREATE TABLE IF NOT EXISTS nurse_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    report_type VARCHAR(100) NOT NULL,
    title VARCHAR(255),
    observations TEXT NOT NULL,
    vital_signs TEXT,
    medications_administered TEXT,
    procedures_performed TEXT,
    patient_condition VARCHAR(100),
    recommendations TEXT,
    follow_up_date DATE,
    notes TEXT,
    status VARCHAR(50) DEFAULT 'completed',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create nurse_activities table if it doesn't exist
CREATE TABLE IF NOT EXISTS nurse_activities (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    activity_type VARCHAR(100) NOT NULL,
    description TEXT,
    activity_date TIMESTAMPTZ DEFAULT NOW(),
    duration_minutes INTEGER,
    related_id UUID,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create nurse_patient_assignments table if it doesn't exist
CREATE TABLE IF NOT EXISTS nurse_patient_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES profiles(id),
    assignment_type VARCHAR(100) DEFAULT 'General Care',
    status VARCHAR(50) DEFAULT 'active',
    assigned_date TIMESTAMPTZ DEFAULT NOW(),
    end_date TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Enable RLS on new tables
ALTER TABLE nurse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurse_patient_assignments ENABLE ROW LEVEL SECURITY;

-- 6. Create RLS policies for nurse_reports
CREATE POLICY "Nurses can view their own reports" ON nurse_reports
    FOR SELECT USING (nurse_id = auth.uid());

CREATE POLICY "Nurses can create their own reports" ON nurse_reports
    FOR INSERT WITH CHECK (nurse_id = auth.uid());

CREATE POLICY "Nurses can update their own reports" ON nurse_reports
    FOR UPDATE USING (nurse_id = auth.uid());

-- 7. Create RLS policies for nurse_activities
CREATE POLICY "Nurses can view their own activities" ON nurse_activities
    FOR SELECT USING (nurse_id = auth.uid());

CREATE POLICY "Nurses can create their own activities" ON nurse_activities
    FOR INSERT WITH CHECK (nurse_id = auth.uid());

-- 8. Create RLS policies for nurse_patient_assignments
CREATE POLICY "Nurses can view their assignments" ON nurse_patient_assignments
    FOR SELECT USING (nurse_id = auth.uid());

CREATE POLICY "Admins can manage assignments" ON nurse_patient_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role IN ('admin', 'doctor')
        )
    );

-- 9. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_nurse_reports_nurse_id ON nurse_reports(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_patient_id ON nurse_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_reports_created_at ON nurse_reports(created_at);

CREATE INDEX IF NOT EXISTS idx_nurse_activities_nurse_id ON nurse_activities(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_patient_id ON nurse_activities(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_activities_date ON nurse_activities(activity_date);

CREATE INDEX IF NOT EXISTS idx_nurse_assignments_nurse_id ON nurse_patient_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_assignments_patient_id ON nurse_patient_assignments(patient_id);
CREATE INDEX IF NOT EXISTS idx_nurse_assignments_status ON nurse_patient_assignments(status);

-- 10. Add triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_nurse_reports_updated_at 
    BEFORE UPDATE ON nurse_reports 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nurse_assignments_updated_at 
    BEFORE UPDATE ON nurse_patient_assignments 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Success message
SELECT 'All missing tables and columns have been created successfully!' as result; 