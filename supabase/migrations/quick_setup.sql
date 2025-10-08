-- Quick Setup Script for Nurse Dashboard
-- Run this in your Supabase SQL Editor to get immediate functionality

-- 1. Create shift_requests table (essential for shift management)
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Add sent_at column to messages table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'sent_at') THEN
        ALTER TABLE messages ADD COLUMN sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- 3. Add priority column to messages table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'priority') THEN
        ALTER TABLE messages ADD COLUMN priority VARCHAR(20) DEFAULT 'normal';
    END IF;
END $$;

-- 4. Add is_read column to messages table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'is_read') THEN
        ALTER TABLE messages ADD COLUMN is_read BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- 5. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON shift_requests(nurse_id);
CREATE INDEX IF NOT EXISTS idx_shift_requests_shift_date ON shift_requests(shift_date);
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON shift_requests(status);

-- 6. Enable RLS on shift_requests
ALTER TABLE shift_requests ENABLE ROW LEVEL SECURITY;

-- 7. Create RLS policies for shift_requests
CREATE POLICY IF NOT EXISTS "Nurses can manage their own shift requests" ON shift_requests
    FOR ALL USING (auth.uid() = nurse_id);

CREATE POLICY IF NOT EXISTS "Doctors can view shift requests" ON shift_requests
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
    );

-- 8. Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER IF NOT EXISTS update_shift_requests_updated_at
    BEFORE UPDATE ON shift_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 9. Update messages table sent_at for existing records
UPDATE messages SET sent_at = created_at WHERE sent_at IS NULL;

-- Success message
SELECT 'Quick setup completed successfully! Your nurse dashboard should now work with shift requests and enhanced messaging.' as status; 