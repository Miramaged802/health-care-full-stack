-- Create shift_requests table
-- Run this SQL in your Supabase SQL Editor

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

-- Enable RLS
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own shift requests" ON shift_requests
    FOR SELECT USING (auth.uid() = nurse_id);

CREATE POLICY "Users can create their own shift requests" ON shift_requests
    FOR INSERT WITH CHECK (auth.uid() = nurse_id);

CREATE POLICY "Users can update their own shift requests" ON shift_requests
    FOR UPDATE USING (auth.uid() = nurse_id);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON shift_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_shift_date ON shift_requests(shift_date);
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON shift_requests(status); 