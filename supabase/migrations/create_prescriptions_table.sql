-- Create Prescriptions Table Schema
-- This table stores medical prescriptions created by doctors for patients

-- Create prescription_status enum if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'prescription_status') THEN
        CREATE TYPE prescription_status AS ENUM ('active', 'completed', 'expired', 'cancelled');
    END IF;
END $$;

-- Create prescriptions table
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  patient_id uuid NULL,
  doctor_id uuid NULL,
  appointment_id uuid NULL,
  medication_name text NOT NULL,
  dosage text NOT NULL,
  frequency text NOT NULL,
  duration text NOT NULL,
  instructions text NULL,
  status prescription_status NULL DEFAULT 'active'::prescription_status,
  start_date date NOT NULL,
  end_date date NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT prescriptions_pkey PRIMARY KEY (id),
  CONSTRAINT prescriptions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE SET NULL,
  CONSTRAINT prescriptions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT prescriptions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES profiles (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor ON public.prescriptions USING btree (doctor_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON public.prescriptions USING btree (patient_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_prescriptions_appointment ON public.prescriptions USING btree (appointment_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON public.prescriptions USING btree (status) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_prescriptions_start_date ON public.prescriptions USING btree (start_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_prescriptions_end_date ON public.prescriptions USING btree (end_date) TABLESPACE pg_default;

-- Enable Row Level Security (RLS)
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Doctors can view and manage prescriptions they created
CREATE POLICY "Doctors can view their own prescriptions" ON public.prescriptions
    FOR SELECT USING (auth.uid() = doctor_id);

CREATE POLICY "Doctors can insert prescriptions" ON public.prescriptions
    FOR INSERT WITH CHECK (auth.uid() = doctor_id);

CREATE POLICY "Doctors can update their own prescriptions" ON public.prescriptions
    FOR UPDATE USING (auth.uid() = doctor_id);

-- Patients can view their own prescriptions
CREATE POLICY "Patients can view their own prescriptions" ON public.prescriptions
    FOR SELECT USING (auth.uid() = patient_id);

-- Admins can view all prescriptions
CREATE POLICY "Admins can view all prescriptions" ON public.prescriptions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_prescriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_prescriptions_updated_at
    BEFORE UPDATE ON public.prescriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_prescriptions_updated_at();

-- Create trigger to automatically set end_date based on duration
CREATE OR REPLACE FUNCTION calculate_prescription_end_date()
RETURNS TRIGGER AS $$
BEGIN
    -- If end_date is not provided, calculate it based on start_date and duration
    IF NEW.end_date IS NULL AND NEW.start_date IS NOT NULL AND NEW.duration IS NOT NULL THEN
        -- Parse duration (e.g., "7 days", "2 weeks", "1 month")
        IF NEW.duration ~ '^\d+\s*days?$' THEN
            NEW.end_date := NEW.start_date + (regexp_replace(NEW.duration, '\D', '', 'g')::integer || ' days')::interval;
        ELSIF NEW.duration ~ '^\d+\s*weeks?$' THEN
            NEW.end_date := NEW.start_date + (regexp_replace(NEW.duration, '\D', '', 'g')::integer || ' weeks')::interval;
        ELSIF NEW.duration ~ '^\d+\s*months?$' THEN
            NEW.end_date := NEW.start_date + (regexp_replace(NEW.duration, '\D', '', 'g')::integer || ' months')::interval;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_calculate_prescription_end_date
    BEFORE INSERT OR UPDATE ON public.prescriptions
    FOR EACH ROW
    EXECUTE FUNCTION calculate_prescription_end_date();

-- Create function to automatically update prescription status
CREATE OR REPLACE FUNCTION update_prescription_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Update status to expired if end_date has passed
    IF NEW.end_date < CURRENT_DATE AND NEW.status = 'active' THEN
        NEW.status := 'expired';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_prescription_status
    BEFORE UPDATE ON public.prescriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_prescription_status();
