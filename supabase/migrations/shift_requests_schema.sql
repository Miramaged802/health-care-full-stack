-- Shift Requests Table Schema
-- This table stores shift requests made by nurses

CREATE TABLE IF NOT EXISTS shift_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nurse_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    shift_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    shift_type VARCHAR(50) NOT NULL CHECK (shift_type IN (
        'Day Shift',
        'Night Shift', 
        'Evening Shift',
        'Weekend Shift',
        'Holiday Shift',
        'Emergency Cover',
        'Home Visit',
        'On-Call'
    )),
    department VARCHAR(100) NOT NULL,
    location VARCHAR(200) NOT NULL,
    max_patients INTEGER DEFAULT 6 CHECK (max_patients > 0 AND max_patients <= 20),
    special_requirements TEXT,
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    notes TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
        'pending',
        'approved',
        'rejected',
        'cancelled',
        'completed'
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

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON shift_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_shift_date ON shift_requests(shift_date);
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON shift_requests(status);
CREATE INDEX IF NOT EXISTS idx_shift_requests_department ON shift_requests(department);
CREATE INDEX IF NOT EXISTS idx_shift_requests_priority ON shift_requests(priority);
CREATE INDEX IF NOT EXISTS idx_shift_requests_requested_at ON shift_requests(requested_at);

-- Constraints
ALTER TABLE shift_requests 
ADD CONSTRAINT check_shift_times 
CHECK (end_time > start_time);

ALTER TABLE shift_requests 
ADD CONSTRAINT check_future_shift 
CHECK (shift_date >= CURRENT_DATE);

-- RLS (Row Level Security) Policies
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;

-- Policy: Nurses can view and create their own shift requests
CREATE POLICY "Nurses can manage their own shift requests" ON shift_requests
    FOR ALL USING (
        auth.uid() = nurse_id OR 
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'doctor'
        )
    );

-- Policy: Doctors can view and manage all shift requests
CREATE POLICY "Doctors can manage all shift requests" ON shift_requests
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'doctor'
        )
    );

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_shift_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_shift_requests_updated_at
    BEFORE UPDATE ON shift_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_shift_requests_updated_at();

-- Comments for documentation
COMMENT ON TABLE shift_requests IS 'Stores shift requests made by nurses';
COMMENT ON COLUMN shift_requests.nurse_id IS 'ID of the nurse making the request';
COMMENT ON COLUMN shift_requests.shift_date IS 'Date of the requested shift';
COMMENT ON COLUMN shift_requests.start_time IS 'Start time of the shift';
COMMENT ON COLUMN shift_requests.end_time IS 'End time of the shift';
COMMENT ON COLUMN shift_requests.shift_type IS 'Type of shift being requested';
COMMENT ON COLUMN shift_requests.department IS 'Department where the shift is needed';
COMMENT ON COLUMN shift_requests.location IS 'Specific location for the shift';
COMMENT ON COLUMN shift_requests.max_patients IS 'Maximum number of patients to handle';
COMMENT ON COLUMN shift_requests.special_requirements IS 'Any special skills or requirements';
COMMENT ON COLUMN shift_requests.priority IS 'Priority level of the request';
COMMENT ON COLUMN shift_requests.status IS 'Current status of the request';
COMMENT ON COLUMN shift_requests.approved_by IS 'ID of the person who approved the request';
COMMENT ON COLUMN shift_requests.rejected_by IS 'ID of the person who rejected the request';
COMMENT ON COLUMN shift_requests.rejection_reason IS 'Reason for rejection if applicable'; 