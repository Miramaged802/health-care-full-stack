-- =====================================================
-- FIX JAVASCRIPT CODE REFERENCES TO FULL_NAME
-- =====================================================
-- This script helps identify and fix code references

-- Step 1: Create a function to safely get profile data
CREATE OR REPLACE FUNCTION get_safe_profile(user_id UUID)
RETURNS TABLE(
    id UUID,
    full_name TEXT,
    name TEXT,
    email TEXT,
    role TEXT,
    phone TEXT,
    date_of_birth DATE,
    avatar_url TEXT,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        COALESCE(p.full_name, p.name, p.email, 'Unknown User') as full_name,
        COALESCE(p.name, p.full_name, p.email, 'Unknown User') as name,
        p.email,
        p.role,
        p.phone,
        p.date_of_birth,
        p.avatar_url,
        p.is_active,
        p.created_at,
        p.updated_at
    FROM profiles p
    WHERE p.id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Create a view for consistent profile access
CREATE OR REPLACE VIEW profiles_safe AS
SELECT 
    id,
    COALESCE(full_name, name, email, 'Unknown User') as full_name,
    COALESCE(name, full_name, email, 'Unknown User') as name,
    email,
    role,
    phone,
    date_of_birth,
    avatar_url,
    is_active,
    created_at,
    updated_at
FROM profiles;

-- Step 3: Grant permissions
GRANT SELECT ON profiles_safe TO authenticated;
GRANT SELECT ON profiles_safe TO anon;
GRANT EXECUTE ON FUNCTION get_safe_profile(UUID) TO authenticated;

-- Step 4: Create a test to verify the fix works
CREATE OR REPLACE FUNCTION test_profile_access()
RETURNS TEXT AS $$
DECLARE
    test_user_id UUID;
    test_full_name TEXT;
    test_name TEXT;
BEGIN
    -- Get a test user
    SELECT id INTO test_user_id FROM profiles LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RETURN 'No profiles found to test';
    END IF;
    
    -- Test the safe profile function
    SELECT full_name, name INTO test_full_name, test_name
    FROM get_safe_profile(test_user_id);
    
    RETURN 'Test successful! User: ' || test_full_name || ' (name: ' || test_name || ')';
END;
$$ LANGUAGE plpgsql;

-- Step 5: Create a diagnostic function
CREATE OR REPLACE FUNCTION diagnose_profile_issues()
RETURNS TABLE(
    issue_type TEXT,
    description TEXT,
    count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        'Missing full_name' as issue_type,
        'Profiles without full_name' as description,
        COUNT(*) as count
    FROM profiles 
    WHERE full_name IS NULL OR full_name = ''
    
    UNION ALL
    
    SELECT 
        'Missing name' as issue_type,
        'Profiles without name' as description,
        COUNT(*) as count
    FROM profiles 
    WHERE name IS NULL OR name = ''
    
    UNION ALL
    
    SELECT 
        'Empty profiles' as issue_type,
        'Profiles with no identifying information' as description,
        COUNT(*) as count
    FROM profiles 
    WHERE (full_name IS NULL OR full_name = '') 
    AND (name IS NULL OR name = '') 
    AND (email IS NULL OR email = '');
END;
$$ LANGUAGE plpgsql;

-- Step 6: Run diagnostics
SELECT * FROM diagnose_profile_issues();

-- Step 7: Show current profile structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;
