import { useState, useEffect } from "react";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { dbService } from "../../../lib/supabase.js";
import PatientDashboardLayout from "./PatientDashboardLayout.jsx";

const PatientDashboard = () => {
  const auth = useAuth();
  const { user, loading: authLoading } = auth || {};

  // Check if auth is loading or user is not authenticated
  if (authLoading || !auth || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {authLoading ? "Loading..." : "Authentication Required"}
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            {authLoading
              ? "Please wait while we authenticate your session."
              : "Please log in to access the patient dashboard."}
          </p>
        </div>
      </div>
    );
  }

  // Redirect to appropriate dashboard if user is not a patient
  if (user.role && user.role !== "patient") {
    switch (user.role) {
      case "doctor":
        window.location.href = "/doctor-dashboard";
        return null;
      case "nurse":
        window.location.href = "/nurse-dashboard";
        return null;
      case "admin":
        window.location.href = "/admin-dashboard";
        return null;
      default:
        window.location.href = "/login";
        return null;
    }
  }

  return <PatientDashboardLayout />;
};

export default PatientDashboard;
