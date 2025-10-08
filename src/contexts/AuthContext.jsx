import { createContext, useContext, useState, useEffect } from "react";
import { supabase, dbService } from "../lib/supabase.js";

const AuthContext = createContext();

function useAuth() {
  return useContext(AuthContext);
}

export { useAuth };

// Demo accounts configuration
const DEMO_ACCOUNTS = [
  {
    email: "admin@healthcareportal.com",
    password: "admin123",
    fullName: "Healthcare Admin",
    role: "admin",
    phone: "+1-555-0101",
    department: "Administration",
  },
  {
    email: "dr.johnson@healthcareportal.com",
    password: "doctor123",
    fullName: "Dr. Sarah Johnson",
    role: "doctor",
    phone: "+1-555-0102",
    department: "Cardiology",
    specialization: "Cardiology",
    license_number: "MD-12345",
    experience_years: 15,
  },
  {
    email: "nurse.davis@healthcareportal.com",
    password: "nurse123",
    fullName: "Emily Davis",
    role: "nurse",
    phone: "+1-555-0103",
    department: "Emergency",
    license_number: "RN-67890",
    experience_years: 8,
  },
  {
    email: "john.smith@email.com",
    password: "patient123",
    fullName: "John Smith",
    role: "patient",
    phone: "+1-555-0104",
    date_of_birth: "1985-06-15",
    address: "123 Main St, Anytown, USA",
    emergency_contact: "Jane Smith",
    emergency_phone: "+1-555-0105",
  },
];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let mounted = true;
    let authSubscription = null;

    const initializeAuth = async () => {
      try {
        // Get initial session
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.error("Error getting session:", error);
          if (mounted) {
            setLoading(false);
          }
          return;
        }

        if (mounted) {
          if (session?.user) {
            await loadUserProfile(session.user);
          } else {
            setUser(null);
            setProfile(null);
            setLoading(false);
          }
        }

        // Set up auth state listener
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (!mounted) return;

          try {
            if (session?.user) {
              await loadUserProfile(session.user);
            } else {
              setUser(null);
              setProfile(null);
            }
          } catch (error) {
            console.error("Error in auth state change:", error);
          }
        });

        authSubscription = subscription;
      } catch (error) {
        console.error("Error initializing auth:", error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      if (authSubscription) {
        authSubscription.unsubscribe();
      }
    };
  }, []); // Empty dependency array

  const loadUserProfile = async (authUser) => {
    try {
      // Try to get existing profile
      let profile = await dbService.getProfile(authUser.id);

      if (!profile) {
        // For now, just set user without profile to avoid infinite recursion
        // The profile will be created when they first access the dashboard
        setUser(authUser);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUser(authUser);
      setProfile(profile);
      setLoading(false);
    } catch (error) {
      console.error("Error loading user profile:", error);

      // If there's a database error, still set the user but without profile
      // This prevents infinite loops and allows the app to function
      setUser(authUser);
      setProfile(null);
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // Check if this is a demo account that needs to be auto-registered
        if (error.message.includes("Invalid login credentials")) {
          const demoAccount = DEMO_ACCOUNTS.find(
            (account) => account.email.toLowerCase() === email.toLowerCase()
          );

          if (demoAccount && password === demoAccount.password) {
            try {
              // Auto-register the demo account
              const { user: registeredUser, error: registerError } =
                await register(demoAccount.email, demoAccount.password, {
                  fullName: demoAccount.fullName,
                  role: demoAccount.role,
                  phone: demoAccount.phone,
                  dateOfBirth: demoAccount.date_of_birth,
                  address: demoAccount.address,
                  emergencyContact: demoAccount.emergency_contact,
                  emergencyPhone: demoAccount.emergency_phone,
                  department: demoAccount.department,
                  specialization: demoAccount.specialization,
                  licenseNumber: demoAccount.license_number,
                  experienceYears: demoAccount.experience_years,
                });

              if (registerError) {
                throw new Error(
                  `Failed to auto-register demo account: ${registerError}`
                );
              }

              if (registeredUser) {
                // Wait a moment for the registration to complete
                await new Promise((resolve) => setTimeout(resolve, 1000));

                // Retry login after successful registration
                const { data: retryData, error: retryError } =
                  await supabase.auth.signInWithPassword({
                    email,
                    password,
                  });

                if (retryError) {
                  throw new Error(
                    `Login failed after auto-registration: ${retryError.message}`
                  );
                }

                return { user: retryData.user, error: null };
              }
            } catch (autoRegisterError) {
              console.error("Auto-registration failed:", autoRegisterError);
              throw new Error(
                `Demo account setup failed: ${autoRegisterError.message}`
              );
            }
          }
        }

        // Provide more specific error messages for non-demo accounts
        let errorMessage = error.message;

        if (error.message.includes("Invalid login credentials")) {
          errorMessage =
            "Invalid email or password. Please check your credentials and try again.";
        } else if (error.message.includes("Email not confirmed")) {
          errorMessage =
            "Please check your email and click the confirmation link before signing in.";
        } else if (error.message.includes("Too many requests")) {
          errorMessage =
            "Too many login attempts. Please wait a few minutes before trying again.";
        }

        throw new Error(errorMessage);
      }

      return { user: data.user, error: null };
    } catch (error) {
      console.error("Login error:", error);
      return { user: null, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (email, password, userData) => {
    try {
      setLoading(true);

      // Basic validation
      if (!email || !email.includes("@")) {
        throw new Error("Please enter a valid email address.");
      }

      if (!userData.role) {
        throw new Error("Please select a role.");
      }

      // Clean the user data
      const cleanedUserData = {
        fullName: userData.fullName?.trim() || "",
        email: email.toLowerCase().trim(),
        role: userData.role || "patient",
        phone: userData.phone?.trim() || "",
        dateOfBirth: userData.dateOfBirth || "",
        address: userData.address?.trim() || "",
        department: userData.department || null,
        licenseNumber: userData.licenseNumber || null,
        specialization: userData.specialization || null,
        experienceYears: userData.experienceYears || null,
        emergencyContact: userData.emergencyContact || null,
        emergencyPhone: userData.emergencyPhone || null,
      };

      // Sign up the user without metadata to avoid database errors
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) {
        console.error("Auth signup error:", authError);

        // Handle specific Supabase auth errors
        if (authError.message.includes("User already registered")) {
          throw new Error(
            "An account with this email already exists. Please try logging in instead."
          );
        } else if (authError.message.includes("Password should be at least")) {
          throw new Error("Password must be at least 6 characters long.");
        } else if (authError.message.includes("Invalid email")) {
          throw new Error("Please enter a valid email address.");
        } else if (authError.message.includes("Signup is disabled")) {
          throw new Error(
            "User registration is currently disabled. Please contact support."
          );
        } else if (
          authError.message.includes("Database error saving new user")
        ) {
          throw new Error(
            "Registration temporarily unavailable. Please try again in a few minutes."
          );
        }

        throw new Error(`Registration failed: ${authError.message}`);
      }

      if (authData.user) {
        // Create profile immediately with the exact role provided
        const profileData = {
          id: authData.user.id,
          email: cleanedUserData.email,
          full_name: cleanedUserData.fullName,
          role: cleanedUserData.role, // Use the exact role from cleaned data
          phone: cleanedUserData.phone || null,
          date_of_birth: cleanedUserData.dateOfBirth || null,
          address: cleanedUserData.address || null,
          emergency_contact: cleanedUserData.emergencyContact || null,
          emergency_phone: cleanedUserData.emergencyPhone || null,
          department: cleanedUserData.department || null,
          license_number: cleanedUserData.licenseNumber || null,
          specialization: cleanedUserData.specialization || null,
          experience_years: cleanedUserData.experienceYears || null,
        };

        // Try direct Supabase call first
        let { data: createdProfile, error: profileError } = await supabase
          .from("profiles")
          .insert(profileData)
          .select()
          .single();

        // If direct insert fails, try using the database function
        if (profileError) {
          console.warn(
            "Direct profile creation failed, trying database function:",
            profileError
          );

          try {
            const { data: functionResult, error: functionError } =
              await supabase.rpc("create_user_profile_secure", {
                user_id: authData.user.id,
                full_name: cleanedUserData.fullName,
                email: cleanedUserData.email,
                role: cleanedUserData.role,
              });

            if (functionError) {
              console.error("Database function also failed:", functionError);
              throw new Error(
                "Failed to create user profile. Please try again."
              );
            }

            // Fetch the created profile
            const { data: fetchedProfile, error: fetchError } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", authData.user.id)
              .single();

            if (fetchError) {
              console.error("Failed to fetch created profile:", fetchError);
              throw new Error(
                "Profile created but could not be retrieved. Please try logging in."
              );
            }

            createdProfile = fetchedProfile;
            profileError = null;
          } catch (functionError) {
            console.error(
              "All profile creation methods failed:",
              functionError
            );
            throw new Error("Failed to create user profile. Please try again.");
          }
        }

        if (profileError) {
          console.error("Profile creation error:", profileError);

          // Handle specific profile creation errors
          if (profileError.code === "23505") {
            throw new Error(
              "An account with this email already exists in our system."
            );
          } else if (profileError.message.includes("duplicate key")) {
            throw new Error("This user account already exists.");
          }

          throw new Error("Failed to create user profile. Please try again.");
        }

        // Verify the profile was created with the correct role
        const { data: verifyProfile, error: verifyError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .single();

        if (verifyError) {
          console.error("Profile verification error:", verifyError);
        }
      }

      return { user: authData.user, error: null };
    } catch (error) {
      console.error("Registration error:", error);

      // Return user-friendly error message
      const friendlyErrorMessage =
        error.message || "Registration failed. Please try again.";

      return { user: null, error: friendlyErrorMessage };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Sign out from Supabase
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Supabase logout error:", error);
        throw error;
      }

      // Clear user state immediately
      setUser(null);
      setProfile(null);

      // Return success
      return { success: true, error: null };
    } catch (error) {
      console.error("Logout error:", error);
      // Even if logout fails, clear the local state
      setUser(null);
      setProfile(null);
      // Return error but still clear state
      return { success: false, error: error.message };
    }
  };

  const updateProfile = async (updates) => {
    try {
      if (!user) throw new Error("No user logged in");

      const updatedProfile = await dbService.updateProfile(user.id, updates);
      setProfile(updatedProfile);

      return { profile: updatedProfile, error: null };
    } catch (error) {
      console.error("Update profile error:", error);
      return { profile: null, error: error.message };
    }
  };

  const uploadProfilePhoto = async (file) => {
    try {
      if (!user) throw new Error("No user logged in");

      const result = await dbService.uploadProfilePhoto(user.id, file);

      // Update the profile state with new avatar URL
      if (result.profile) {
        setProfile(result.profile);
      }

      return { url: result.url, profile: result.profile, error: null };
    } catch (error) {
      console.error("Upload profile photo error:", error);
      return { url: null, profile: null, error: error.message };
    }
  };

  const deleteProfilePhoto = async () => {
    try {
      if (!user) throw new Error("No user logged in");

      const updatedProfile = await dbService.deleteProfilePhoto(
        user.id,
        user.avatar_url
      );

      // Update the profile state
      if (updatedProfile) {
        setProfile(updatedProfile);
      }

      return { profile: updatedProfile, error: null };
    } catch (error) {
      console.error("Delete profile photo error:", error);
      return { profile: null, error: error.message };
    }
  };

  const forgotPassword = async (email) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      return { success: true, error: null };
    } catch (error) {
      console.error("Forgot password error:", error);
      return { success: false, error: error.message };
    }
  };

  const value = {
    user: profile ? { ...user, ...profile } : user,
    profile,
    loading,
    login,
    register,
    logout,
    updateProfile,
    uploadProfilePhoto,
    deleteProfilePhoto,
    forgotPassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
