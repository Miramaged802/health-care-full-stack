-- 🧪 FRONTEND INTEGRATION TEST FUNCTION 🧪
-- دالة اختبار تكامل الواجهة الأمامية
-- This function can be called from your frontend to test the integration

-- ========================================
-- CREATE TEST FUNCTION
-- ========================================

-- Function to test appearance settings integration
CREATE OR REPLACE FUNCTION test_appearance_integration()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
    v_test_result JSONB;
    v_settings JSONB;
BEGIN
    -- Get current user ID
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User not authenticated',
            'message', 'Please log in to test appearance settings'
        );
    END IF;

    -- Test 1: Get current settings
    BEGIN
        v_settings := get_user_settings();
        RAISE NOTICE '✅ Test 1 PASSED: get_user_settings() works';
    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'get_user_settings failed',
            'details', SQLERRM
        );
    END;

    -- Test 2: Update theme mode
    BEGIN
        v_settings := update_user_settings(p_theme_mode := 'dark');
        RAISE NOTICE '✅ Test 2 PASSED: update_user_settings() works for theme';
    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'update_user_settings failed for theme',
            'details', SQLERRM
        );
    END;

    -- Test 3: Update sound settings
    BEGIN
        v_settings := update_user_settings(
            p_sound_effects := true,
            p_sound_volume := 0.8
        );
        RAISE NOTICE '✅ Test 3 PASSED: update_user_settings() works for sound';
    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'update_user_settings failed for sound',
            'details', SQLERRM
        );
    END;

    -- Test 4: Reset to defaults
    BEGIN
        v_settings := reset_appearance_settings();
        RAISE NOTICE '✅ Test 4 PASSED: reset_appearance_settings() works';
    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'reset_appearance_settings failed',
            'details', SQLERRM
        );
    END;

    -- Test 5: Verify final state
    BEGIN
        v_settings := get_user_settings();
        IF v_settings->>'theme_mode' = 'system' AND 
           (v_settings->>'sound_effects')::boolean = true AND
           (v_settings->>'sound_volume')::numeric = 0.5 THEN
            RAISE NOTICE '✅ Test 5 PASSED: Final state is correct';
        ELSE
            RETURN jsonb_build_object(
                'success', false,
                'error', 'Final state verification failed',
                'expected', jsonb_build_object('theme_mode', 'system', 'sound_effects', true, 'sound_volume', 0.5),
                'actual', v_settings
            );
        END IF;
    EXCEPTION WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Final state verification failed',
            'details', SQLERRM
        );
    END;

    -- All tests passed
    RETURN jsonb_build_object(
        'success', true,
        'message', 'All appearance settings tests passed!',
        'user_id', v_user_id,
        'final_settings', v_settings,
        'tests_passed', 5
    );

END;
$$;

-- ========================================
-- HOW TO TEST FROM FRONTEND
-- ========================================

-- Add this function to your frontend test:

/*
// Add this to your Settings component or create a test button
const testAppearanceIntegration = async () => {
  try {
    const { data, error } = await supabase.rpc('test_appearance_integration');
    
    if (error) {
      console.error('Integration test failed:', error);
      return;
    }
    
    if (data.success) {
      console.log('✅ All tests passed:', data);
      alert('Appearance settings integration is working perfectly!');
    } else {
      console.error('❌ Test failed:', data);
      alert('Test failed: ' + data.error);
    }
  } catch (error) {
    console.error('Test error:', error);
    alert('Test error: ' + error.message);
  }
};

// Call this function to test
testAppearanceIntegration();
*/

-- ========================================
-- MANUAL TEST QUERIES (for authenticated users)
-- ========================================

-- These queries will work if you're authenticated in the SQL Editor:

-- 1. Test getting settings
-- SELECT get_user_settings();

-- 2. Test updating theme
-- SELECT update_user_settings(p_theme_mode := 'dark');

-- 3. Test updating sound
-- SELECT update_user_settings(p_sound_effects := true, p_sound_volume := 0.7);

-- 4. Test reset
-- SELECT reset_appearance_settings();

-- 5. Run the full integration test
-- SELECT test_appearance_integration();

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '🧪 Frontend integration test function created!';
    RAISE NOTICE '✅ Call test_appearance_integration() from your frontend to test';
    RAISE NOTICE '📊 This will verify all appearance settings functions work correctly';
    RAISE NOTICE '🚀 Ready for frontend integration testing!';
END $$;
