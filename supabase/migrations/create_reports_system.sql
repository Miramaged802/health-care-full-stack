-- Comprehensive Reports System Migration
-- Creates a dedicated reports table and all necessary functions for admin reporting

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Note: Using CHECK constraints instead of ENUMs for better compatibility

-- Create reports table
CREATE TABLE IF NOT EXISTS reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    
    -- Report metadata
    title TEXT NOT NULL,
    description TEXT,
    report_type TEXT NOT NULL CHECK (report_type IN (
        'revenue_analysis',
        'appointment_summary', 
        'user_analytics',
        'payment_status',
        'room_utilization',
        'nurse_activity',
        'doctor_performance',
        'patient_demographics',
        'system_health',
        'custom_report'
    )),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'generated', 'published', 'archived')),
    
    -- Report parameters
    date_from DATE,
    date_to DATE,
    filters JSONB DEFAULT '{}',
    parameters JSONB DEFAULT '{}',
    
    -- Report content
    data JSONB DEFAULT '{}',
    charts JSONB DEFAULT '[]',
    summary JSONB DEFAULT '{}',
    
    -- Generated files
    pdf_url TEXT,
    excel_url TEXT,
    csv_url TEXT,
    
    -- Access control
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_by_role TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    allowed_roles TEXT[] DEFAULT '{}',
    
    -- Timestamps
    generated_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created_by ON reports(created_by);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at);
CREATE INDEX IF NOT EXISTS idx_reports_date_range ON reports(date_from, date_to);

-- Create report_schedules table for automated reports
CREATE TABLE IF NOT EXISTS report_schedules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
    
    -- Schedule configuration
    schedule_type TEXT NOT NULL CHECK (schedule_type IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
    schedule_config JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Recipients
    recipients JSONB DEFAULT '[]',
    email_template TEXT,
    
    -- Last run info
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for report schedules
CREATE INDEX IF NOT EXISTS idx_report_schedules_active ON report_schedules(is_active);
CREATE INDEX IF NOT EXISTS idx_report_schedules_next_run ON report_schedules(next_run_at);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_reports_updated_at BEFORE UPDATE ON reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_report_schedules_updated_at BEFORE UPDATE ON report_schedules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate revenue analysis report
CREATE OR REPLACE FUNCTION generate_revenue_report(
    p_date_from DATE DEFAULT NULL,
    p_date_to DATE DEFAULT NULL,
    p_group_by TEXT DEFAULT 'day'
)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
    query_text TEXT;
    date_filter TEXT := '';
BEGIN
    -- Build date filter
    IF p_date_from IS NOT NULL AND p_date_to IS NOT NULL THEN
        date_filter := format('WHERE created_at::date BETWEEN %L AND %L', p_date_from, p_date_to);
    ELSIF p_date_from IS NOT NULL THEN
        date_filter := format('WHERE created_at::date >= %L', p_date_from);
    ELSIF p_date_to IS NOT NULL THEN
        date_filter := format('WHERE created_at::date <= %L', p_date_to);
    END IF;
    
    -- Build query based on group_by parameter
    CASE p_group_by
        WHEN 'day' THEN
            query_text := format('
                SELECT 
                    DATE(created_at) as period,
                    COUNT(*) as total_payments,
                    SUM(amount) as total_revenue,
                    AVG(amount) as avg_payment,
                    COUNT(CASE WHEN status = ''paid'' THEN 1 END) as paid_count,
                    SUM(CASE WHEN status = ''paid'' THEN amount ELSE 0 END) as paid_revenue,
                    COUNT(CASE WHEN status = ''pending'' THEN 1 END) as pending_count,
                    SUM(CASE WHEN status = ''pending'' THEN amount ELSE 0 END) as pending_revenue
                FROM payments 
                %s
                GROUP BY DATE(created_at)
                ORDER BY period DESC
            ', date_filter);
        WHEN 'week' THEN
            query_text := format('
                SELECT 
                    DATE_TRUNC(''week'', created_at) as period,
                    COUNT(*) as total_payments,
                    SUM(amount) as total_revenue,
                    AVG(amount) as avg_payment,
                    COUNT(CASE WHEN status = ''paid'' THEN 1 END) as paid_count,
                    SUM(CASE WHEN status = ''paid'' THEN amount ELSE 0 END) as paid_revenue,
                    COUNT(CASE WHEN status = ''pending'' THEN 1 END) as pending_count,
                    SUM(CASE WHEN status = ''pending'' THEN amount ELSE 0 END) as pending_revenue
                FROM payments 
                %s
                GROUP BY DATE_TRUNC(''week'', created_at)
                ORDER BY period DESC
            ', date_filter);
        WHEN 'month' THEN
            query_text := format('
                SELECT 
                    DATE_TRUNC(''month'', created_at) as period,
                    COUNT(*) as total_payments,
                    SUM(amount) as total_revenue,
                    AVG(amount) as avg_payment,
                    COUNT(CASE WHEN status = ''paid'' THEN 1 END) as paid_count,
                    SUM(CASE WHEN status = ''paid'' THEN amount ELSE 0 END) as paid_revenue,
                    COUNT(CASE WHEN status = ''pending'' THEN 1 END) as pending_count,
                    SUM(CASE WHEN status = ''pending'' THEN amount ELSE 0 END) as pending_revenue
                FROM payments 
                %s
                GROUP BY DATE_TRUNC(''month'', created_at)
                ORDER BY period DESC
            ', date_filter);
        ELSE
            RAISE EXCEPTION 'Invalid group_by parameter: %', p_group_by;
    END CASE;
    
    -- Execute query and return results
    EXECUTE query_text INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to generate appointment summary report
CREATE OR REPLACE FUNCTION generate_appointment_report(
    p_date_from DATE DEFAULT NULL,
    p_date_to DATE DEFAULT NULL,
    p_doctor_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
    doctor_filter TEXT := '';
    date_filter TEXT := '';
BEGIN
    -- Build filters
    IF p_doctor_id IS NOT NULL THEN
        doctor_filter := format('AND doctor_id = %L', p_doctor_id);
    END IF;
    
    IF p_date_from IS NOT NULL AND p_date_to IS NOT NULL THEN
        date_filter := format('WHERE appointment_date BETWEEN %L AND %L', p_date_from, p_date_to);
    ELSIF p_date_from IS NOT NULL THEN
        date_filter := format('WHERE appointment_date >= %L', p_date_from);
    ELSIF p_date_to IS NOT NULL THEN
        date_filter := format('WHERE appointment_date <= %L', p_date_to);
    ELSE
        date_filter := 'WHERE 1=1';
    END IF;
    
    -- Execute query
    EXECUTE format('
        SELECT jsonb_build_object(
            ''summary'', (
                SELECT jsonb_build_object(
                    ''total_appointments'', COUNT(*),
                    ''completed_appointments'', COUNT(CASE WHEN status = ''completed'' THEN 1 END),
                    ''pending_appointments'', COUNT(CASE WHEN status = ''pending'' THEN 1 END),
                    ''confirmed_appointments'', COUNT(CASE WHEN status = ''confirmed'' THEN 1 END),
                    ''cancelled_appointments'', COUNT(CASE WHEN status = ''cancelled'' THEN 1 END)
                )
                FROM appointments 
                %s %s
            ),
            ''by_doctor'', (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        ''doctor_id'', doctor_id,
                        ''doctor_name'', p.full_name,
                        ''total_appointments'', COUNT(*),
                        ''completed_appointments'', COUNT(CASE WHEN a.status = ''completed'' THEN 1 END),
                        ''pending_appointments'', COUNT(CASE WHEN a.status = ''pending'' THEN 1 END)
                    )
                )
                FROM appointments a
                JOIN profiles p ON a.doctor_id = p.id
                %s %s
                GROUP BY doctor_id, p.full_name
            ),
            ''by_date'', (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        ''date'', appointment_date,
                        ''total_appointments'', COUNT(*),
                        ''completed_appointments'', COUNT(CASE WHEN status = ''completed'' THEN 1 END),
                        ''pending_appointments'', COUNT(CASE WHEN status = ''pending'' THEN 1 END)
                    )
                )
                FROM appointments 
                %s %s
                GROUP BY appointment_date
                ORDER BY appointment_date DESC
            )
        )', date_filter, doctor_filter, date_filter, doctor_filter, date_filter, doctor_filter) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to generate user analytics report
CREATE OR REPLACE FUNCTION generate_user_analytics_report(
    p_date_from DATE DEFAULT NULL,
    p_date_to DATE DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
    date_filter TEXT := '';
BEGIN
    -- Build date filter
    IF p_date_from IS NOT NULL AND p_date_to IS NOT NULL THEN
        date_filter := format('WHERE created_at::date BETWEEN %L AND %L', p_date_from, p_date_to);
    ELSIF p_date_from IS NOT NULL THEN
        date_filter := format('WHERE created_at::date >= %L', p_date_from);
    ELSIF p_date_to IS NOT NULL THEN
        date_filter := format('WHERE created_at::date <= %L', p_date_to);
    END IF;
    
    -- Execute query
    EXECUTE format('
        SELECT jsonb_build_object(
            ''summary'', (
                SELECT jsonb_build_object(
                    ''total_users'', COUNT(*),
                    ''active_users'', COUNT(CASE WHEN is_active = true THEN 1 END),
                    ''inactive_users'', COUNT(CASE WHEN is_active = false THEN 1 END)
                )
                FROM profiles 
                %s
            ),
            ''by_role'', (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        ''role'', role,
                        ''count'', COUNT(*),
                        ''active_count'', COUNT(CASE WHEN is_active = true THEN 1 END)
                    )
                )
                FROM profiles 
                %s
                GROUP BY role
            ),
            ''by_date'', (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        ''date'', DATE(created_at),
                        ''new_users'', COUNT(*)
                    )
                )
                FROM profiles 
                %s
                GROUP BY DATE(created_at)
                ORDER BY date DESC
            )
        )', date_filter, date_filter, date_filter) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to generate room utilization report
CREATE OR REPLACE FUNCTION generate_room_utilization_report()
RETURNS JSONB AS $$
DECLARE
    result JSONB;
BEGIN
    SELECT jsonb_build_object(
        'summary', (
            SELECT jsonb_build_object(
                'total_rooms', COUNT(*),
                'available_rooms', COUNT(CASE WHEN status = 'available' THEN 1 END),
                'occupied_rooms', COUNT(CASE WHEN status = 'occupied' THEN 1 END),
                'maintenance_rooms', COUNT(CASE WHEN status = 'maintenance' THEN 1 END),
                'reserved_rooms', COUNT(CASE WHEN status = 'reserved' THEN 1 END)
            )
            FROM rooms
        ),
        'by_type', (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'room_type', room_type,
                    'total_rooms', COUNT(*),
                    'available_rooms', COUNT(CASE WHEN status = 'available' THEN 1 END),
                    'occupied_rooms', COUNT(CASE WHEN status = 'occupied' THEN 1 END),
                    'utilization_rate', ROUND(
                        (COUNT(CASE WHEN status IN ('occupied', 'reserved') THEN 1 END)::DECIMAL / COUNT(*)) * 100, 2
                    )
                )
            )
            FROM rooms
            GROUP BY room_type
        ),
        'by_floor', (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'floor', floor,
                    'total_rooms', COUNT(*),
                    'available_rooms', COUNT(CASE WHEN status = 'available' THEN 1 END),
                    'occupied_rooms', COUNT(CASE WHEN status = 'occupied' THEN 1 END)
                )
            )
            FROM rooms
            GROUP BY floor
            ORDER BY floor
        )
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to save report to database
CREATE OR REPLACE FUNCTION save_report(
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_report_type TEXT,
    p_date_from DATE DEFAULT NULL,
    p_date_to DATE DEFAULT NULL,
    p_filters JSONB DEFAULT '{}',
    p_parameters JSONB DEFAULT '{}',
    p_data JSONB DEFAULT '{}',
    p_charts JSONB DEFAULT '[]',
    p_summary JSONB DEFAULT '{}',
    p_created_by UUID DEFAULT NULL,
    p_created_by_role TEXT DEFAULT NULL,
    p_is_public BOOLEAN DEFAULT FALSE,
    p_allowed_roles TEXT[] DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
    report_id UUID;
BEGIN
    INSERT INTO reports (
        title,
        description,
        report_type,
        date_from,
        date_to,
        filters,
        parameters,
        data,
        charts,
        summary,
        created_by,
        created_by_role,
        is_public,
        allowed_roles,
        status,
        generated_at
    ) VALUES (
        p_title,
        p_description,
        p_report_type,
        p_date_from,
        p_date_to,
        p_filters,
        p_parameters,
        p_data,
        p_charts,
        p_summary,
        p_created_by,
        p_created_by_role,
        p_is_public,
        p_allowed_roles,
        'generated',
        NOW()
    ) RETURNING id INTO report_id;
    
    RETURN report_id;
END;
$$ LANGUAGE plpgsql;

-- Enable RLS on reports table
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_schedules ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for reports table
CREATE POLICY "Admins can view all reports" ON reports
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can view their own reports" ON reports
    FOR SELECT USING (
        created_by = auth.uid() OR is_public = true
    );

CREATE POLICY "Admins can insert reports" ON reports
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can insert their own reports" ON reports
    FOR INSERT WITH CHECK (
        created_by = auth.uid()
    );

CREATE POLICY "Admins can update all reports" ON reports
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can update their own reports" ON reports
    FOR UPDATE USING (
        created_by = auth.uid()
    );

CREATE POLICY "Admins can delete all reports" ON reports
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

CREATE POLICY "Users can delete their own reports" ON reports
    FOR DELETE USING (
        created_by = auth.uid()
    );

-- Create RLS policies for report_schedules table
CREATE POLICY "Admins can manage all report schedules" ON report_schedules
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON report_schedules TO authenticated;
GRANT USAGE ON SEQUENCE reports_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE report_schedules_id_seq TO authenticated;

-- Create view for easy report access
CREATE OR REPLACE VIEW reports_view AS
SELECT 
    r.*,
    p.full_name as created_by_name,
    p.role as created_by_role
FROM reports r
LEFT JOIN profiles p ON r.created_by = p.id;

-- Grant access to view
GRANT SELECT ON reports_view TO authenticated;
