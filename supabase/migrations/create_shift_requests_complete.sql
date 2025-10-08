-- Complete Shift Requests Table Schema
-- This script creates the shift_requests table with all constraints and indexes

-- Drop existing table if it exists (for clean setup)
DROP TABLE IF EXISTS public.shift_requests CASCADE;

-- Create the shift_requests table with exact schema
CREATE TABLE public.shift_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nurse_id uuid NOT NULL,
  shift_date date NOT NULL,
  start_time time without time zone NOT NULL,
  end_time time without time zone NOT NULL,
  shift_type character varying(50) NOT NULL,
  department character varying(100) NOT NULL,
  location character varying(200) NOT NULL,
  max_patients integer NULL DEFAULT 6,
  special_requirements text NULL,
  priority character varying(20) NULL DEFAULT 'normal'::character varying,
  notes text NULL,
  status character varying(20) NULL DEFAULT 'pending'::character varying,
  requested_at timestamp with time zone NULL DEFAULT now(),
  approved_at timestamp with time zone NULL,
  approved_by uuid NULL,
  rejected_at timestamp with time zone NULL,
  rejected_by uuid NULL,
  rejection_reason text NULL,
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT shift_requests_pkey PRIMARY KEY (id),
  CONSTRAINT shift_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES profiles (id),
  CONSTRAINT shift_requests_rejected_by_fkey FOREIGN KEY (rejected_by) REFERENCES profiles (id),
  CONSTRAINT shift_requests_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT shift_requests_shift_type_check CHECK (
    (
      (shift_type)::text = any (
        array[
          ('Day Shift'::character varying)::text,
          ('Night Shift'::character varying)::text,
          ('Evening Shift'::character varying)::text,
          ('Weekend Shift'::character varying)::text,
          ('Holiday Shift'::character varying)::text,
          ('Emergency Cover'::character varying)::text,
          ('Home Visit'::character varying)::text,
          ('On-Call'::character varying)::text
        ]
      )
    )
  ),
  CONSTRAINT check_future_shift CHECK ((shift_date >= CURRENT_DATE)),
  CONSTRAINT shift_requests_status_check CHECK (
    (
      (status)::text = any (
        array[
          ('pending'::character varying)::text,
          ('approved'::character varying)::text,
          ('rejected'::character varying)::text,
          ('cancelled'::character varying)::text,
          ('completed'::character varying)::text
        ]
      )
    )
  ),
  CONSTRAINT check_shift_times CHECK ((end_time > start_time)),
  CONSTRAINT shift_requests_max_patients_check CHECK (
    (
      (max_patients > 0)
      and (max_patients <= 20)
    )
  ),
  CONSTRAINT shift_requests_priority_check CHECK (
    (
      (priority)::text = any (
        array[
          ('low'::character varying)::text,
          ('normal'::character varying)::text,
          ('high'::character varying)::text,
          ('urgent'::character varying)::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_shift_requests_date ON public.shift_requests USING btree (shift_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_department ON public.shift_requests USING btree (department) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_nurse_id ON public.shift_requests USING btree (nurse_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_priority ON public.shift_requests USING btree (priority) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_requested_at ON public.shift_requests USING btree (requested_at) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_shift_date ON public.shift_requests USING btree (shift_date) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_shift_requests_status ON public.shift_requests USING btree (status) TABLESPACE pg_default;

-- Enable Row Level Security
ALTER TABLE public.shift_requests ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own shift requests" ON public.shift_requests
    FOR SELECT USING (auth.uid() = nurse_id);

CREATE POLICY "Users can create their own shift requests" ON public.shift_requests
    FOR INSERT WITH CHECK (auth.uid() = nurse_id);

CREATE POLICY "Users can update their own shift requests" ON public.shift_requests
    FOR UPDATE USING (auth.uid() = nurse_id);

CREATE POLICY "Users can delete their own shift requests" ON public.shift_requests
    FOR DELETE USING (auth.uid() = nurse_id);

-- Create function to update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to update updated_at column
CREATE TRIGGER update_shift_requests_updated_at 
    BEFORE UPDATE ON public.shift_requests 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create function to update stats on shift completion (placeholder)
CREATE OR REPLACE FUNCTION update_stats_on_shift_completion()
RETURNS TRIGGER AS $$
BEGIN
    -- This function can be enhanced later to update nurse statistics
    -- when shifts are completed
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for shift completion stats
CREATE TRIGGER trigger_shift_completion_stats
    AFTER UPDATE ON public.shift_requests 
    FOR EACH ROW
    EXECUTE FUNCTION update_stats_on_shift_completion();

-- Grant necessary permissions
GRANT ALL ON public.shift_requests TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Insert some sample data for testing (optional)
-- INSERT INTO public.shift_requests (
--   nurse_id,
--   shift_date,
--   start_time,
--   end_time,
--   shift_type,
--   department,
--   location,
--   max_patients,
--   priority,
--   status
-- ) VALUES (
--   '00000000-0000-0000-0000-000000000000', -- Replace with actual nurse ID
--   CURRENT_DATE + INTERVAL '1 day',
--   '08:00:00',
--   '16:00:00',
--   'Day Shift',
--   'Emergency Department',
--   'Main Hospital',
--   6,
--   'normal',
--   'pending'
-- );

COMMENT ON TABLE public.shift_requests IS 'Stores shift requests made by nurses';
COMMENT ON COLUMN public.shift_requests.nurse_id IS 'Reference to the nurse making the request';
COMMENT ON COLUMN public.shift_requests.shift_date IS 'Date of the requested shift';
COMMENT ON COLUMN public.shift_requests.start_time IS 'Start time of the shift';
COMMENT ON COLUMN public.shift_requests.end_time IS 'End time of the shift';
COMMENT ON COLUMN public.shift_requests.shift_type IS 'Type of shift (Day, Night, etc.)';
COMMENT ON COLUMN public.shift_requests.department IS 'Department where shift is requested';
COMMENT ON COLUMN public.shift_requests.location IS 'Location where shift will take place';
COMMENT ON COLUMN public.shift_requests.max_patients IS 'Maximum number of patients for this shift';
COMMENT ON COLUMN public.shift_requests.special_requirements IS 'Any special requirements for the shift';
COMMENT ON COLUMN public.shift_requests.priority IS 'Priority level of the shift request';
COMMENT ON COLUMN public.shift_requests.notes IS 'Additional notes about the shift';
COMMENT ON COLUMN public.shift_requests.status IS 'Current status of the shift request';
COMMENT ON COLUMN public.shift_requests.requested_at IS 'When the request was made';
COMMENT ON COLUMN public.shift_requests.approved_at IS 'When the request was approved';
COMMENT ON COLUMN public.shift_requests.approved_by IS 'Who approved the request';
COMMENT ON COLUMN public.shift_requests.rejected_at IS 'When the request was rejected';
COMMENT ON COLUMN public.shift_requests.rejected_by IS 'Who rejected the request';
COMMENT ON COLUMN public.shift_requests.rejection_reason IS 'Reason for rejection if applicable'; 