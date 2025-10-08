import { useEffect, lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext.jsx";
import { useTheme } from "./contexts/ThemeContext.jsx";

// Layouts
import MainLayout from "./layouts/MainLayout.jsx";
import AuthLayout from "./layouts/AuthLayout.jsx";

// Lazy load all pages for better performance
const Home = lazy(() => import("./pages/Home.jsx"));
const About = lazy(() => import("./pages/About.jsx"));
const Services = lazy(() => import("./pages/Services.jsx"));
const Doctors = lazy(() => import("./pages/Doctors.jsx"));
const Nurses = lazy(() => import("./pages/Nurses.jsx"));
const Contact = lazy(() => import("./pages/Contact.jsx"));
const DoctorProfile = lazy(() => import("./pages/DoctorProfile.jsx"));
const NurseProfile = lazy(() => import("./pages/NurseProfile.jsx"));

// Auth Pages
const Login = lazy(() => import("./pages/auth/Login.jsx"));
const Register = lazy(() => import("./pages/auth/Register.jsx"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword.jsx"));

// Dashboard Pages
const PatientDashboard = lazy(() =>
  import("./pages/dashboard/patient-dash/PatientDashboard.jsx")
);
const DoctorDashboard = lazy(() =>
  import("./pages/dashboard/doctor-dash/DoctorDashboard.jsx")
);
const NurseDashboard = lazy(() =>
  import("./pages/dashboard/nurse-dash/NurseDashboard.jsx")
);
const AdminDashboard = lazy(() =>
  import("./pages/dashboard/admin-dash/AdminDashboard.jsx")
);

// Loading component for route transitions
const RouteLoading = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-gray-600 dark:text-gray-400">Loading page...</p>
    </div>
  </div>
);

function App() {
  const { theme } = useTheme();
  const auth = useAuth();

  // Handle case where useAuth returns undefined (during initialization)
  const { user, profile, loading } = auth || {
    user: null,
    profile: null,
    loading: true,
  };

  useEffect(() => {
    // Update document body and html with theme class and ensure proper scrollbar styling
    if (theme === "dark") {
      document.body.className = "dark bg-gray-900";
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
    } else {
      document.body.className = "bg-gray-50";
      document.documentElement.classList.remove("dark");
      document.documentElement.style.colorScheme = "light";
    }
  }, [theme]);

  // Show loading spinner while auth is initializing
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/nurses" element={<Nurses />} />
        <Route path="/contact" element={<Contact />} />

        <Route path="/doctor/:id" element={<DoctorProfile />} />
        <Route path="/nurse/:id" element={<NurseProfile />} />

        {/* Auth Routes - redirect if already logged in */}
        <Route
          path="/login"
          element={!user ? <Login /> : <Navigate to="/dashboard" replace />}
        />
        <Route
          path="/register"
          element={!user ? <Register /> : <Navigate to="/dashboard" replace />}
        />
        <Route
          path="/forgot-password"
          element={
            !user ? <ForgotPassword /> : <Navigate to="/dashboard" replace />
          }
        />

        {/* Protected Dashboard Route */}
        <Route element={<MainLayout />}>
          <Route
            path="dashboard/*"
            element={
              !user ? (
                <Navigate to="/login" replace />
              ) : !profile ? (
                // Show loading while profile is being fetched
                <div className="flex items-center justify-center min-h-screen">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-gray-600 dark:text-gray-400">
                      Loading profile...
                    </p>
                  </div>
                </div>
              ) : profile.role === "patient" ? (
                <PatientDashboard />
              ) : profile.role === "doctor" ? (
                <DoctorDashboard />
              ) : profile.role === "nurse" ? (
                <NurseDashboard />
              ) : profile.role === "admin" ? (
                <AdminDashboard />
              ) : (
                // Default to nurse dashboard if role is unclear
                <NurseDashboard />
              )
            }
          />
        </Route>

        {/* Catch all route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
