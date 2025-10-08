-- COMPLETE ADMIN FEATURES FIX
-- Run this ENTIRE script in Supabase SQL Editor to set up all admin features

-- 1. Create room_status enum if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'room_status') THEN
        CREATE TYPE public.room_status AS ENUM ('available', 'occupied', 'maintenance', 'reserved');
    END IF;
END $$;

-- 2. Create rooms table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.rooms (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    room_number text NOT NULL,
    room_type text NOT NULL,
    floor integer NOT NULL,
    capacity integer NULL DEFAULT 1,
    daily_rate numeric(10, 2) NOT NULL,
    equipment text[] NULL DEFAULT '{}'::text[],
    status public.room_status NULL DEFAULT 'available'::room_status,
    description text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT rooms_pkey PRIMARY KEY (id),
    CONSTRAINT rooms_room_number_key UNIQUE (room_number)
);

-- 3. Create shift_requests table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.shift_requests (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    nurse_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    shift_date date NOT NULL,
    shift_type text NOT NULL CHECK (shift_type IN ('morning', 'afternoon', 'night', 'full_day')),
    start_time time NOT NULL,
    end_time time NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
    reason text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT shift_requests_pkey PRIMARY KEY (id)
);

-- 4. Create doctor_schedules table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.doctor_schedules (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    doctor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    schedule_date date NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'available', 'busy', 'cancelled')),
    appointment_slots integer NULL DEFAULT 10,
    notes text NULL,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    CONSTRAINT doctor_schedules_pkey PRIMARY KEY (id)
);

-- 5. Create update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 6. Create triggers for updated_at columns
DROP TRIGGER IF EXISTS update_rooms_updated_at ON public.rooms;
CREATE TRIGGER update_rooms_updated_at
    BEFORE UPDATE ON public.rooms
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_shift_requests_updated_at ON public.shift_requests;
CREATE TRIGGER update_shift_requests_updated_at
    BEFORE UPDATE ON public.shift_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_doctor_schedules_updated_at ON public.doctor_schedules;
CREATE TRIGGER update_doctor_schedules_updated_at
    BEFORE UPDATE ON public.doctor_schedules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 7. Enable RLS on all tables
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_schedules ENABLE ROW LEVEL SECURITY;

-- 8. Drop existing policies to start fresh
DROP POLICY IF EXISTS "Admins can view all rooms" ON public.rooms;
DROP POLICY IF EXISTS "Admins can update all rooms" ON public.rooms;
DROP POLICY IF EXISTS "Admins can insert rooms" ON public.rooms;
DROP POLICY IF EXISTS "Admins can delete rooms" ON public.rooms;
DROP POLICY IF EXISTS "Users can view available rooms" ON public.rooms;

DROP POLICY IF EXISTS "Admins can view all shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Admins can update all shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Admins can insert shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Admins can delete shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Nurses can view own shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Nurses can create own shift requests" ON public.shift_requests;
DROP POLICY IF EXISTS "Nurses can update own shift requests" ON public.shift_requests;

DROP POLICY IF EXISTS "Admins can view all doctor schedules" ON public.doctor_schedules;
DROP POLICY IF EXISTS "Admins can update all doctor schedules" ON public.doctor_schedules;
DROP POLICY IF EXISTS "Admins can insert doctor schedules" ON public.doctor_schedules;
DROP POLICY IF EXISTS "Admins can delete doctor schedules" ON public.doctor_schedules;
DROP POLICY IF EXISTS "Doctors can view own schedules" ON public.doctor_schedules;
DROP POLICY IF EXISTS "Doctors can create own schedules" ON public.doctor_schedules;
DROP POLICY IF EXISTS "Doctors can update own schedules" ON public.doctor_schedules;

-- 9. Create RLS policies for rooms
CREATE POLICY "Admins can view all rooms" ON public.rooms
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can update all rooms" ON public.rooms
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can insert rooms" ON public.rooms
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can delete rooms" ON public.rooms
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view available rooms" ON public.rooms
    FOR SELECT USING (status = 'available');

-- 10. Create RLS policies for shift_requests
CREATE POLICY "Admins can view all shift requests" ON public.shift_requests
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can update all shift requests" ON public.shift_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can insert shift requests" ON public.shift_requests
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can delete shift requests" ON public.shift_requests
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Nurses can view own shift requests" ON public.shift_requests
    FOR SELECT USING (nurse_id = auth.uid());

CREATE POLICY "Nurses can create own shift requests" ON public.shift_requests
    FOR INSERT WITH CHECK (nurse_id = auth.uid());

CREATE POLICY "Nurses can update own shift requests" ON public.shift_requests
    FOR UPDATE USING (nurse_id = auth.uid());

-- 11. Create RLS policies for doctor_schedules
CREATE POLICY "Admins can view all doctor schedules" ON public.doctor_schedules
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can update all doctor schedules" ON public.doctor_schedules
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can insert doctor schedules" ON public.doctor_schedules
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Admins can delete doctor schedules" ON public.doctor_schedules
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Doctors can view own schedules" ON public.doctor_schedules
    FOR SELECT USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can create own schedules" ON public.doctor_schedules
    FOR INSERT WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own schedules" ON public.doctor_schedules
    FOR UPDATE USING (doctor_id = auth.uid());

-- 12. Insert some sample data
INSERT INTO public.rooms (room_number, room_type, floor, capacity, daily_rate, equipment, description) VALUES
('101', 'Standard', 1, 2, 150.00, ARRAY['TV', 'WiFi', 'Private Bathroom'], 'Comfortable standard room with basic amenities'),
('102', 'Standard', 1, 2, 150.00, ARRAY['TV', 'WiFi', 'Private Bathroom'], 'Comfortable standard room with basic amenities'),
('201', 'Deluxe', 2, 3, 250.00, ARRAY['TV', 'WiFi', 'Private Bathroom', 'Mini Fridge', 'Balcony'], 'Spacious deluxe room with premium amenities'),
('202', 'Deluxe', 2, 3, 250.00, ARRAY['TV', 'WiFi', 'Private Bathroom', 'Mini Fridge', 'Balcony'], 'Spacious deluxe room with premium amenities'),
('301', 'Suite', 3, 4, 400.00, ARRAY['TV', 'WiFi', 'Private Bathroom', 'Mini Fridge', 'Balcony', 'Kitchen', 'Living Room'], 'Luxury suite with full amenities')
ON CONFLICT (room_number) DO NOTHING;

-- 13. Verify the tables and policies
SELECT 'Rooms table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'rooms'
ORDER BY ordinal_position;

SELECT 'Shift requests table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'shift_requests'
ORDER BY ordinal_position;

SELECT 'Doctor schedules table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'doctor_schedules'
ORDER BY ordinal_position;

SELECT 'RLS Policies:' as info;
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies 
WHERE tablename IN ('rooms', 'shift_requests', 'doctor_schedules')
ORDER BY tablename, policyname;
