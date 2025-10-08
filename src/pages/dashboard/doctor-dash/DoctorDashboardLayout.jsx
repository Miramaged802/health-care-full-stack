import { useState, useEffect } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import ThemeToggle from "../../../components/common/ThemeToggle.jsx";

import {
  Menu,
  X,
  Home,
  Calendar,
  Users,
  FileText,
  Settings,
  LogOut,
  Activity,
  Clock,
  UserCheck,
  ChevronRight,
  DoorClosed,
  MessageSquare,
  NotebookPen,
  Star,
  ClipboardPlus,
  Pill,
} from "lucide-react";

// Import dashboard components
import DashboardOverview from "./components/DashboardOverview.jsx";
import Appointments from "./components/Appointments.jsx";
import Patients from "./components/Patients.jsx";
import Schedule from "./components/Schedule.jsx";
import Reports from "./components/Reports.jsx";
import Messages from "./components/Messages.jsx";
import Reviews from "./components/Reviews.jsx";
import MedicalNotes from "./components/MedicalNotes.jsx";
import MedicalRecords from "./components/MedicalRecords.jsx";
import Prescriptions from "./components/Prescriptions.jsx";
import ProfilePage from "./components/Profile.jsx";
import SettingsPage from "./components/Settings.jsx";

const DoctorDashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return; // Prevent multiple clicks

    setIsLoggingOut(true);

    try {
      // Use AuthContext logout to properly clear user state
      if (logout && typeof logout === "function") {
        await logout();
      } else {
        console.warn("⚠️ AuthContext logout function not available");
      }

      // Clear any remaining auth data
      localStorage.removeItem("supabase.auth.token");
      localStorage.removeItem(
        "sb-" +
          import.meta.env.VITE_SUPABASE_URL?.split("//")[1]?.split(".")[0] +
          "-auth-token"
      );
      sessionStorage.clear();

      // Navigate to login page with replace to prevent back navigation
      navigate("/login", { replace: true });

      // Force page reload to ensure clean state
      setTimeout(() => {
        window.location.href = "/login";
      }, 100);
    } catch (error) {
      console.error("❌ Logout error:", error);

      // Even if logout fails, clear storage and redirect to login
      localStorage.clear();
      sessionStorage.clear();

      // Force navigation to login
      window.location.href = "/login";
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Sidebar items for doctor dashboard
  const sidebarItems = [
    { name: "Home", key: "home", icon: DoorClosed, path: "/" },
    {
      name: "Dashboard",
      key: "dashboard",
      icon: Home,
      path: "/dashboard/over-view",
    },
    {
      name: "Appointments",
      key: "appointments",
      icon: Calendar,
      path: "/dashboard/appointments",
    },
    {
      name: "Patients",
      key: "patients",
      icon: Users,
      path: "/dashboard/patients",
    },
    {
      name: "Schedule",
      key: "schedule",
      icon: Clock,
      path: "/dashboard/schedule",
    },
    {
      name: "Nurse Reports",
      key: "reports",
      icon: FileText,
      path: "/dashboard/reports",
    },
    {
      name: "Medical Notes",
      key: "medical-notes",
      icon: NotebookPen,
      path: "/dashboard/medical-notes",
    },
    {
      name: "Medical Records",
      key: "medical-records",
      icon: ClipboardPlus,
      path: "/dashboard/medical-records",
    },
    {
      name: "Prescriptions",
      key: "prescriptions",
      icon: Pill,
      path: "/dashboard/prescriptions",
    },
    {
      name: "Reviews",
      key: "reviews",
      icon: Star,
      path: "/dashboard/reviews",
    },
    {
      name: "Messages",
      key: "messages",
      icon: MessageSquare,
      path: "/dashboard/messages",
    },

    {
      name: "Profile",
      key: "profile",
      icon: UserCheck,
      path: "/dashboard/profile",
    },
    {
      name: "Settings",
      key: "settings",
      icon: Settings,
      path: "/dashboard/settings",
    },
  ];

  const isActiveRoute = (path) => {
    const currentPath = location.pathname;

    // Handle home route
    if (path === "/") {
      return currentPath === "/";
    }

    // Handle dashboard root route
    if (path === "/dashboard/over-view") {
      return (
        currentPath === "/dashboard" ||
        currentPath === "/dashboard/" ||
        currentPath === "/dashboard/over-view"
      );
    }

    // Handle specific routes
    return currentPath === path;
  };

  // Get user's display name
  const getUserDisplayName = () => {
    if (!user) return "";

    // Try to get full name first, then fall back to email
    if (user.full_name) {
      return user.full_name;
    }

    if (user.name) {
      return user.name;
    }

    // Extract name from email as last resort
    if (user.email) {
      const emailName = user.email.split("@")[0];
      return emailName.charAt(0).toUpperCase() + emailName.slice(1);
    }

    return "User";
  };

  // Get user's initials for avatar
  const getUserInitials = () => {
    const displayName = getUserDisplayName();
    const names = displayName.split(" ");

    if (names.length >= 2) {
      return (
        names[0].charAt(0).toUpperCase() + names[1].charAt(0).toUpperCase()
      );
    }

    return displayName.charAt(0).toUpperCase();
  };

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex overflow-hidden">
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 shadow-lg transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 lg:static lg:inset-0`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <Activity className="h-8 w-8 text-primary" />
            <span className="ml-2 text-lg font-bold text-gray-900 dark:text-white">
              HealthCare
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User info */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-r from-primary to-primary-dark rounded-full flex items-center justify-center shadow-sm">
              <span className="text-white font-semibold text-sm">
                {getUserInitials()}
              </span>
            </div>
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {getUserDisplayName()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Doctor</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="px-3 py-4 space-y-1 flex-1 overflow-y-auto scrollbar-thin">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const current = isActiveRoute(item.path);

            return (
              <button
                key={item.name}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`group flex items-center w-full px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  current
                    ? "bg-primary text-white shadow-md transform scale-[1.02]"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white hover:shadow-sm"
                }`}
              >
                <Icon
                  className={`mr-3 h-5 w-5 transition-all duration-200 ${
                    current
                      ? "text-white transform scale-110"
                      : "text-gray-400 group-hover:text-gray-500 dark:group-hover:text-gray-300 group-hover:scale-105"
                  }`}
                />
                <span
                  className={`transition-all duration-200 ${
                    current ? "font-semibold" : ""
                  }`}
                >
                  {item.name}
                </span>
                {current && (
                  <ChevronRight className="ml-auto h-4 w-4 animate-pulse" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout section */}
        <div className="p-3 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="group flex items-center w-full px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoggingOut ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600 mr-3"></div>
                <span>Signing Out...</span>
              </>
            ) : (
              <>
                <LogOut className="mr-3 h-5 w-5" />
                <span>Sign Out</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 lg:ml-0 flex flex-col">
        {/* Top bar */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 lg:px-8 flex-shrink-0">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <Menu className="h-6 w-6" />
              </button>
              <h1 className="ml-2 lg:ml-0 text-xl font-semibold text-gray-900 dark:text-white">
                Doctor Dashboard
              </h1>
            </div>

            {/* Desktop user menu */}
            <div className="hidden lg:flex items-center space-x-4">
              <ThemeToggle />

              <div className="text-right">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {getUserDisplayName()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Doctor
                </p>
              </div>
              <div className="w-8 h-8 bg-gradient-to-r from-primary to-primary-dark rounded-full flex items-center justify-center shadow-sm">
                <span className="text-white text-sm font-semibold">
                  {getUserInitials()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard content */}
        <main className="flex-1 overflow-y-auto dashboard-scroll p-4 sm:p-6 lg:p-8">
          <Routes>
            <Route index element={<DashboardOverview />} />
            <Route path="over-view" element={<DashboardOverview />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="patients" element={<Patients />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="reports" element={<Reports />} />
            <Route path="medical-notes" element={<MedicalNotes />} />
            <Route path="medical-records" element={<MedicalRecords />} />
            <Route path="prescriptions" element={<Prescriptions />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="messages" element={<Messages />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />

            <Route path="*" element={<DashboardOverview />} />
          </Routes>
        </main>
      </div>

      {/* Sidebar overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default DoctorDashboardLayout;
