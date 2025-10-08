// Authentication Test Utility
// This helps diagnose Supabase authentication issues

import { supabase } from "../lib/supabase.js";

export const testAuthConfiguration = async () => {
  console.log("🔍 Testing Supabase Authentication Configuration...");

  // Test 1: Check environment variables
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  console.log("Environment Variables:");
  console.log("- VITE_SUPABASE_URL:", supabaseUrl ? "✅ Set" : "❌ Missing");
  console.log(
    "- VITE_SUPABASE_ANON_KEY:",
    supabaseKey ? "✅ Set" : "❌ Missing"
  );

  if (!supabaseUrl || !supabaseKey) {
    console.error("❌ Missing Supabase environment variables!");
    return false;
  }

  // Test 2: Check Supabase client
  try {
    console.log("Testing Supabase client...");
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.error("❌ Supabase client error:", error);
      return false;
    }

    console.log("✅ Supabase client working");

    // Test 3: Check if we can access the auth schema
    const { data: authTest, error: authError } = await supabase
      .from("profiles")
      .select("count", { count: "exact", head: true });

    if (authError) {
      console.error("❌ Cannot access profiles table:", authError);
      return false;
    }

    console.log("✅ Can access profiles table");

    // Test 4: Check authentication settings
    console.log("📋 Authentication Settings to Verify:");
    console.log("1. Go to Supabase Dashboard → Authentication → Settings");
    console.log("2. Verify these settings:");
    console.log("   ✅ Site URL: http://localhost:5173");
    console.log("   ✅ Redirect URLs: http://localhost:5173/**");
    console.log("   ✅ Enable email signups: ON");
    console.log("   ✅ Enable email signins: ON");
    console.log("   ❌ Enable email confirmations: OFF");
    console.log("   ✅ Mailer autoconfirm: ON");
    console.log("");
    console.log("3. Go to Authentication → Providers → Email");
    console.log("4. Verify these settings:");
    console.log("   ✅ Enable signup: ON");
    console.log("   ✅ Enable signin: ON");
    console.log("   ❌ Enable confirmations: OFF");
    console.log("   ✅ Mailer autoconfirm: ON");

    return true;
  } catch (error) {
    console.error("❌ Authentication test failed:", error);
    return false;
  }
};

export const testLoginFlow = async (email, password) => {
  console.log("🧪 Testing login flow...");

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error("❌ Login test failed:", error);
      console.log("Error details:", {
        message: error.message,
        status: error.status,
        name: error.name,
      });

      // Provide specific troubleshooting based on error
      if (error.message.includes("Email logins are disabled")) {
        console.log("🔧 SOLUTION: Configure Supabase Dashboard settings");
        console.log("1. Go to Authentication → Settings");
        console.log('2. Enable "Enable email signins"');
        console.log('3. Disable "Enable email confirmations"');
        console.log('4. Enable "Mailer autoconfirm"');
      } else if (error.message.includes("Invalid login credentials")) {
        console.log("🔧 SOLUTION: Check email and password");
      } else if (error.message.includes("Email not confirmed")) {
        console.log("🔧 SOLUTION: Disable email confirmations in Dashboard");
      }

      return { success: false, error };
    }

    console.log("✅ Login test successful:", data.user?.email);
    return { success: true, data };
  } catch (error) {
    console.error("❌ Login test exception:", error);
    return { success: false, error };
  }
};

export const testRegistrationFlow = async (email, password) => {
  console.log("🧪 Testing registration flow...");

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      console.error("❌ Registration test failed:", error);
      return { success: false, error };
    }

    console.log("✅ Registration test successful:", data.user?.email);
    return { success: true, data };
  } catch (error) {
    console.error("❌ Registration test exception:", error);
    return { success: false, error };
  }
};

// Export for use in browser console
if (typeof window !== "undefined") {
  window.testAuthConfig = testAuthConfiguration;
  window.testLogin = testLoginFlow;
  window.testRegistration = testRegistrationFlow;
}
