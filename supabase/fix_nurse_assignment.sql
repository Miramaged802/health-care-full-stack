-- Fix Nurse Request Assignment Column and Status Enum
-- This script adds the missing assigned_nurse_id column and fixes the status enum issue

-- 1. Add "accepted" to the request_status enum if it doesn't exist
DO $$
BEGIN
    -- Check if "accepted" is already in the enum
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'request_status')
        AND enumlabel = 'accepted'
    ) THEN
        -- Add "accepted" to the enum
        ALTER TYPE request_status ADD VALUE 'accepted';
        RAISE NOTICE '✅ Added "accepted" to request_status enum';
    ELSE
        RAISE NOTICE 'ℹ️ "accepted" already exists in request_status enum';
    END IF;
END $$;

-- 2. Add assigned_nurse_id column to nurse_requests table
DO $$
BEGIN
    -- Check if assigned_nurse_id column exists and add it if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'nurse_requests' 
        AND column_name = 'assigned_nurse_id'
        AND table_schema = 'public'
    ) THEN
        -- Add the column
        ALTER TABLE nurse_requests 
        ADD COLUMN assigned_nurse_id uuid REFERENCES profiles(id) ON DELETE SET NULL;
        
        -- Create index for better performance
        CREATE INDEX IF NOT EXISTS idx_nurse_requests_assigned_nurse_id 
        ON nurse_requests(assigned_nurse_id);
        
        RAISE NOTICE '✅ Added assigned_nurse_id column to nurse_requests table';
    ELSE
        RAISE NOTICE 'ℹ️ assigned_nurse_id column already exists in nurse_requests table';
    END IF;
END $$;

-- 3. Update any existing nurse_requests where nurse_id is set to also set assigned_nurse_id
UPDATE nurse_requests 
SET assigned_nurse_id = nurse_id 
WHERE nurse_id IS NOT NULL 
AND assigned_nurse_id IS NULL;

-- 4. Add RLS policy for assigned nurses to view their requests
DO $$
BEGIN
    -- Check and add policy for assigned nurses
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'nurse_requests' 
        AND policyname = 'Assigned nurses can view their requests'
    ) THEN
        CREATE POLICY "Assigned nurses can view their requests" ON nurse_requests
          FOR SELECT USING (assigned_nurse_id = auth.uid());
        RAISE NOTICE '✅ Added RLS policy for assigned nurses';
    END IF;
END $$;

-- 5. Add policy for nurses to update requests they're assigned to
DO $$
BEGIN
    -- Check and add update policy for assigned nurses
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'nurse_requests' 
        AND policyname = 'Assigned nurses can update their requests'
    ) THEN
        CREATE POLICY "Assigned nurses can update their requests" ON nurse_requests
          FOR UPDATE USING (assigned_nurse_id = auth.uid());
        RAISE NOTICE '✅ Added UPDATE policy for assigned nurses';
    END IF;
END $$;

-- 6. Add policy for nurses to accept any pending requests
DO $$
BEGIN
    -- Check and add update policy for nurses to accept pending requests
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'nurse_requests' 
        AND policyname = 'Nurses can accept pending requests'
    ) THEN
        CREATE POLICY "Nurses can accept pending requests" ON nurse_requests
          FOR UPDATE USING (
              status = 'pending' AND 
              EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'nurse')
          );
        RAISE NOTICE '✅ Added policy for nurses to accept pending requests';
    END IF;
END $$;

-- 7. Create a function to automatically assign a nurse when they accept a request
CREATE OR REPLACE FUNCTION assign_nurse_to_request()
RETURNS TRIGGER AS $$
BEGIN
    -- If status is changed to 'accepted' and assigned_nurse_id is being set
    IF NEW.status = 'accepted' AND NEW.assigned_nurse_id IS NOT NULL THEN
        -- Also set the nurse_id for backward compatibility
        NEW.nurse_id = NEW.assigned_nurse_id;
        
        -- Log the assignment activity (only if nurse_activities table exists)
        BEGIN
            INSERT INTO nurse_activities (
                nurse_id,
                activity_type,
                description,
                patient_id,
                related_id
            ) VALUES (
                NEW.assigned_nurse_id,
                'Patient Assignment',
                'Accepted nurse request for ' || COALESCE((
                    SELECT full_name FROM profiles WHERE id = NEW.patient_id
                ), 'Unknown Patient'),
                NEW.patient_id,
                NEW.id
            );
        EXCEPTION WHEN OTHERS THEN
            -- Ignore errors if nurse_activities table doesn't exist
            NULL;
        END;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 8. Create trigger to automatically handle nurse assignments
DROP TRIGGER IF EXISTS trigger_assign_nurse_to_request ON nurse_requests;
CREATE TRIGGER trigger_assign_nurse_to_request
    BEFORE UPDATE ON nurse_requests
    FOR EACH ROW
    EXECUTE FUNCTION assign_nurse_to_request();

-- 9. Add comment for documentation
COMMENT ON COLUMN nurse_requests.assigned_nurse_id IS 'ID of the nurse assigned to handle this request';

-- 10. Show current enum values for verification
SELECT 'Current request_status enum values:' as info, 
       enumlabel as status_value 
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'request_status')
ORDER BY enumsortorder;

-- Success message
SELECT 'Nurse assignment functionality has been successfully added! ✅' as result; 