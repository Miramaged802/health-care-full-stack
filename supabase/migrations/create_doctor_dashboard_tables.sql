-- Doctor Dashboard Tables Setup
-- This script creates all necessary tables for the doctor dashboard functionality

-- 1. Doctor Schedules Table
CREATE TABLE IF NOT EXISTS public.doctor_schedules (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL,
  schedule_date date NOT NULL,
  start_time time without time zone NOT NULL,
  end_time time without time zone NOT NULL,
  schedule_type character varying(50) NOT NULL DEFAULT 'Regular',
  location character varying(200) NOT NULL,
  max_appointments integer NULL DEFAULT 10,
  notes text NULL,
  status character varying(20) NULL DEFAULT 'scheduled',
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT doctor_schedules_pkey PRIMARY KEY (id),
  CONSTRAINT doctor_schedules_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT doctor_schedules_schedule_type_check CHECK (
    (schedule_type)::text = any (
      array[
        ('Regular'::character varying)::text,
        ('Emergency'::character varying)::text,
        ('Consultation'::character varying)::text,
        ('Surgery'::character varying)::text,
        ('Follow-up'::character varying)::text,
        ('Home Visit'::character varying)::text
      ]
    )
  ),
  CONSTRAINT doctor_schedules_status_check CHECK (
    (status)::text = any (
      array[
        ('scheduled'::character varying)::text,
        ('in_progress'::character varying)::text,
        ('completed'::character varying)::text,
        ('cancelled'::character varying)::text
      ]
    )
  ),
  CONSTRAINT check_schedule_times CHECK ((end_time > start_time)),
  CONSTRAINT check_future_schedule CHECK ((schedule_date >= CURRENT_DATE)),
  CONSTRAINT doctor_schedules_max_appointments_check CHECK (
    (max_appointments > 0) AND (max_appointments <= 50)
  )
);

-- 2. Doctor Reports Table
CREATE TABLE IF NOT EXISTS public.doctor_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  title character varying(200) NOT NULL,
  report_type character varying(50) NOT NULL DEFAULT 'General',
  diagnosis text NULL,
  treatment_plan text NULL,
  medications text NULL,
  notes text NULL,
  status character varying(20) NULL DEFAULT 'pending',
  priority character varying(20) NULL DEFAULT 'normal',
  created_at timestamp with time zone NULL DEFAULT now(),
  updated_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT doctor_reports_pkey PRIMARY KEY (id),
  CONSTRAINT doctor_reports_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT doctor_reports_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT doctor_reports_report_type_check CHECK (
    (report_type)::text = any (
      array[
        ('General'::character varying)::text,
        ('Emergency'::character varying)::text,
        ('Surgery'::character varying)::text,
        ('Follow-up'::character varying)::text,
        ('Consultation'::character varying)::text,
        ('Lab Results'::character varying)::text,
        ('Imaging'::character varying)::text
      ]
    )
  ),
  CONSTRAINT doctor_reports_status_check CHECK (
    (status)::text = any (
      array[
        ('pending'::character varying)::text,
        ('in_progress'::character varying)::text,
        ('completed'::character varying)::text,
        ('cancelled'::character varying)::text
      ]
    )
  ),
  CONSTRAINT doctor_reports_priority_check CHECK (
    (priority)::text = any (
      array[
        ('low'::character varying)::text,
        ('normal'::character varying)::text,
        ('high'::character varying)::text,
        ('urgent'::character varying)::text
      ]
    )
  )
);

-- 3. Doctor Activities Table
CREATE TABLE IF NOT EXISTS public.doctor_activities (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL,
  activity_type character varying(100) NOT NULL,
  description text NOT NULL,
  related_id uuid NULL,
  related_table character varying(50) NULL,
  duration_minutes integer NULL DEFAULT 0,
  created_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT doctor_activities_pkey PRIMARY KEY (id),
  CONSTRAINT doctor_activities_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES profiles (id) ON DELETE CASCADE,
  CONSTRAINT doctor_activities_type_check CHECK (
    (activity_type)::text = any (
      array[
        ('Appointment Created'::character varying)::text,
        ('Appointment Updated'::character varying)::text,
        ('Schedule Created'::character varying)::text,
        ('Report Created'::character varying)::text,
        ('Message Sent'::character varying)::text,
        ('Patient Viewed'::character varying)::text,
        ('Profile Updated'::character varying)::text
      ]
    )
  )
);

-- 4. Create Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_doctor_schedules_doctor_id ON doctor_schedules (doctor_id);
CREATE INDEX IF NOT EXISTS idx_doctor_schedules_date ON doctor_schedules (schedule_date);
CREATE INDEX IF NOT EXISTS idx_doctor_schedules_status ON doctor_schedules (status);

CREATE INDEX IF NOT EXISTS idx_doctor_reports_doctor_id ON doctor_reports (doctor_id);
CREATE INDEX IF NOT EXISTS idx_doctor_reports_patient_id ON doctor_reports (patient_id);
CREATE INDEX IF NOT EXISTS idx_doctor_reports_status ON doctor_reports (status);
CREATE INDEX IF NOT EXISTS idx_doctor_reports_created_at ON doctor_reports (created_at);

CREATE INDEX IF NOT EXISTS idx_doctor_activities_doctor_id ON doctor_activities (doctor_id);
CREATE INDEX IF NOT EXISTS idx_doctor_activities_created_at ON doctor_activities (created_at);
CREATE INDEX IF NOT EXISTS idx_doctor_activities_type ON doctor_activities (activity_type);

-- 5. Enable Row Level Security
ALTER TABLE doctor_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctor_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctor_activities ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies for Doctor Schedules
CREATE POLICY "Doctors can view own schedules" ON doctor_schedules
  FOR SELECT TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own schedules" ON doctor_schedules
  FOR INSERT TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own schedules" ON doctor_schedules
  FOR UPDATE TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own schedules" ON doctor_schedules
  FOR DELETE TO authenticated
  USING (doctor_id = auth.uid());

-- Allow patients to view doctor schedules (for booking)
CREATE POLICY "Patients can view doctor schedules" ON doctor_schedules
  FOR SELECT TO authenticated
  USING (true);

-- Service role has full access
CREATE POLICY "Service role full access schedules" ON doctor_schedules
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- 7. RLS Policies for Doctor Reports
CREATE POLICY "Doctors can view own reports" ON doctor_reports
  FOR SELECT TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own reports" ON doctor_reports
  FOR INSERT TO authenticated
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can update own reports" ON doctor_reports
  FOR UPDATE TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Doctors can delete own reports" ON doctor_reports
  FOR DELETE TO authenticated
  USING (doctor_id = auth.uid());

-- Patients can view their own reports
CREATE POLICY "Patients can view own reports" ON doctor_reports
  FOR SELECT TO authenticated
  USING (patient_id = auth.uid());

-- Service role has full access
CREATE POLICY "Service role full access reports" ON doctor_reports
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- 8. RLS Policies for Doctor Activities
CREATE POLICY "Doctors can view own activities" ON doctor_activities
  FOR SELECT TO authenticated
  USING (doctor_id = auth.uid());

CREATE POLICY "Doctors can insert own activities" ON doctor_activities
  FOR INSERT TO authenticated
  WITH CHECK (doctor_id = auth.uid());

-- Service role has full access
CREATE POLICY "Service role full access activities" ON doctor_activities
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- 9. Create Functions for Enhanced Operations

-- Function to get doctor dashboard statistics
CREATE OR REPLACE FUNCTION get_doctor_dashboard_stats(doctor_uuid uuid)
RETURNS json AS $$
DECLARE
  result json;
BEGIN
  SELECT json_build_object(
    'totalAppointments', (
      SELECT COUNT(*) FROM appointments WHERE doctor_id = doctor_uuid
    ),
    'todayAppointments', (
      SELECT COUNT(*) FROM appointments 
      WHERE doctor_id = doctor_uuid 
      AND appointment_date::date = CURRENT_DATE
    ),
    'pendingAppointments', (
      SELECT COUNT(*) FROM appointments 
      WHERE doctor_id = doctor_uuid AND status = 'pending'
    ),
    'totalSchedules', (
      SELECT COUNT(*) FROM doctor_schedules WHERE doctor_id = doctor_uuid
    ),
    'todaySchedules', (
      SELECT COUNT(*) FROM doctor_schedules 
      WHERE doctor_id = doctor_uuid 
      AND schedule_date = CURRENT_DATE
    ),
    'totalReports', (
      SELECT COUNT(*) FROM doctor_reports WHERE doctor_id = doctor_uuid
    ),
    'reportsThisWeek', (
      SELECT COUNT(*) FROM doctor_reports 
      WHERE doctor_id = doctor_uuid 
      AND created_at >= CURRENT_DATE - INTERVAL '7 days'
    ),
    'uniquePatients', (
      SELECT COUNT(DISTINCT patient_id) FROM appointments WHERE doctor_id = doctor_uuid
    ),
    'totalMessages', (
      SELECT COUNT(*) FROM messages 
      WHERE sender_id = doctor_uuid OR recipient_id = doctor_uuid
    ),
    'unreadMessages', (
      SELECT COUNT(*) FROM messages 
      WHERE recipient_id = doctor_uuid AND is_read = false
    )
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create doctor activity log
CREATE OR REPLACE FUNCTION log_doctor_activity(
  doctor_uuid uuid,
  activity_type text,
  activity_description text,
  related_id uuid DEFAULT NULL,
  related_table text DEFAULT NULL,
  duration_mins integer DEFAULT 0
)
RETURNS void AS $$
BEGIN
  INSERT INTO doctor_activities (
    doctor_id,
    activity_type,
    description,
    related_id,
    related_table,
    duration_minutes
  ) VALUES (
    doctor_uuid,
    activity_type,
    activity_description,
    related_id,
    related_table,
    duration_mins
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Grant Permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON doctor_schedules TO authenticated;
GRANT ALL ON doctor_reports TO authenticated;
GRANT ALL ON doctor_activities TO authenticated;

GRANT EXECUTE ON FUNCTION get_doctor_dashboard_stats TO authenticated;
GRANT EXECUTE ON FUNCTION log_doctor_activity TO authenticated;

-- 11. Create Triggers for Automatic Updates
CREATE OR REPLACE FUNCTION update_doctor_schedules_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_doctor_schedules_updated_at
  BEFORE UPDATE ON doctor_schedules
  FOR EACH ROW
  EXECUTE FUNCTION update_doctor_schedules_updated_at();

CREATE OR REPLACE FUNCTION update_doctor_reports_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_doctor_reports_updated_at
  BEFORE UPDATE ON doctor_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_doctor_reports_updated_at();

-- 12. Verification Queries
DO $$
BEGIN
  RAISE NOTICE 'Doctor dashboard tables created successfully!';
  RAISE NOTICE 'Tables created: doctor_schedules, doctor_reports, doctor_activities';
  RAISE NOTICE 'RLS policies configured for security';
  RAISE NOTICE 'Functions created: get_doctor_dashboard_stats, log_doctor_activity';
  RAISE NOTICE 'Ready for doctor dashboard functionality!';
END $$; 