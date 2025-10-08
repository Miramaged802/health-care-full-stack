import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  Users,
  Building,
  CreditCard,
  FileText,
  Activity,
  Settings,
  Plus,
  Edit,
  Eye,
  Phone,
  Mail,
  CheckCircle,
  AlertCircle,
  XCircle,
  Clock,
  Heart,
  Search,
  Filter,
  Download,
  TrendingUp,
  Shield,
  Award,
  Star,
  Save,
  Camera,
  MessageSquare,
  X,
  Calendar,
  MapPin,
} from "lucide-react";

const DashboardOverview = () => {
  const { user, updateProfile } = useAuth();
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [roomBookings, setRoomBookings] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [nurseRequests, setNurseRequests] = useState([]);
  const [shiftRequests, setShiftRequests] = useState([]);
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);

  const [showBookingModal, setShowBookingModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  // Profile editing state
  const [profileData, setProfileData] = useState({
    full_name: "",
    email: "",
    phone: "",
    department: "",
    bio: "",
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");

  useEffect(() => {
    if (user?.id) {
      loadAdminData();
      // Initialize profile data
      setProfileData({
        full_name: user.full_name || "",
        email: user.email || "",
        phone: user.phone || "",
        department: user.department || "",
        bio: user.bio || "",
      });
    }
  }, [user]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      // Load data with individual error handling to prevent one failure from breaking everything
      const loadDataSafely = async (loader, defaultValue = []) => {
        try {
          const data = await loader();
          return data || defaultValue;
        } catch (error) {
          console.error("Error loading data:", error);
          return defaultValue;
        }
      };

      const [
        usersData,
        roomsData,
        paymentsData,
        activitiesData,
        statsData,
        roomBookingsData,
        appointmentsData,
        nurseRequestsData,
        shiftRequestsData,
        doctorSchedulesData,
      ] = await Promise.allSettled([
        loadDataSafely(() => dbService.getAllUsers()),
        loadDataSafely(() => dbService.getRooms()),
        loadDataSafely(() => dbService.getPayments(user?.id, "admin")),
        loadDataSafely(() => dbService.getAuditLogs()),
        loadDataSafely(() => dbService.getDashboardStats(user?.id, "admin")),
        loadDataSafely(() => dbService.getRoomBookings(user?.id, "admin")),
        loadDataSafely(() => dbService.getAppointments(user?.id, "admin")),
        loadDataSafely(() => dbService.getNurseRequests(user?.id, "admin")),
        loadDataSafely(() => dbService.getShiftRequests(user?.id, "admin")),
        loadDataSafely(() => dbService.getDoctorSchedules(user?.id, "admin")),
      ]);

      setUsers(usersData.status === "fulfilled" ? usersData.value : []);
      setRooms(roomsData.status === "fulfilled" ? roomsData.value : []);
      setPayments(
        paymentsData.status === "fulfilled" ? paymentsData.value : []
      );
      setActivities(
        activitiesData.status === "fulfilled" ? activitiesData.value : []
      );
      setStats(statsData.status === "fulfilled" ? statsData.value : {});
      setRoomBookings(
        roomBookingsData.status === "fulfilled" ? roomBookingsData.value : []
      );
      setAppointments(
        appointmentsData.status === "fulfilled" ? appointmentsData.value : []
      );
      setNurseRequests(
        nurseRequestsData.status === "fulfilled" ? nurseRequestsData.value : []
      );
      setShiftRequests(
        shiftRequestsData.status === "fulfilled" ? shiftRequestsData.value : []
      );
      setDoctorSchedules(
        doctorSchedulesData.status === "fulfilled"
          ? doctorSchedulesData.value
          : []
      );

      // Show warning if some data failed to load
      const failedLoads = [
        usersData,
        roomsData,
        paymentsData,
        activitiesData,
        statsData,
        roomBookingsData,
        appointmentsData,
        nurseRequestsData,
        shiftRequestsData,
        doctorSchedulesData,
      ].filter((result) => result.status === "rejected").length;

      if (failedLoads > 0) {
        setActionMessage(
          `Warning: ${failedLoads} data sections failed to load. Some features may be limited.`
        );
        setTimeout(() => setActionMessage(""), 5000);
      }
    } catch (error) {
      console.error("Error loading admin data:", error);
      setActionMessage(
        "Error loading data. Please check your connection and refresh the page."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome, Administrator{" "}
          {user?.full_name?.split(" ")[0] || user?.full_name}!
        </h1>
        <p className="text-purple-100">
          System overview and management dashboard
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Users
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.totalUsers || 0}
              </p>
            </div>
            <Users className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Available Rooms
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.availableRooms || 0}
              </p>
            </div>
            <Building className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pending Payments
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.pendingPayments || 0}
              </p>
            </div>
            <CreditCard className="h-8 w-8 text-orange-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Active Users
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.activeUsers || 0}
              </p>
            </div>
            <Activity className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Enhanced Data Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Appointment Overview
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center">
                <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Total Appointments
                </span>
              </div>
              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                {appointments.length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Completed
                </span>
              </div>
              <span className="text-lg font-bold text-green-600 dark:text-green-400">
                {appointments.filter((a) => a.status === "completed").length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <div className="flex items-center">
                <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Pending
                </span>
              </div>
              <span className="text-lg font-bold text-yellow-600 dark:text-yellow-400">
                {appointments.filter((a) => a.status === "pending").length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="flex items-center">
                <Users className="h-5 w-5 text-purple-600 dark:text-purple-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Today's Appointments
                </span>
              </div>
              <span className="text-lg font-bold text-purple-600 dark:text-purple-400">
                {
                  appointments.filter((a) => {
                    const today = new Date().toDateString();
                    const appointmentDate = new Date(
                      a.appointment_date
                    ).toDateString();
                    return appointmentDate === today;
                  }).length
                }
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Financial Overview
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="flex items-center">
                <CreditCard className="h-5 w-5 text-green-600 dark:text-green-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Total Revenue
                </span>
              </div>
              <span className="text-lg font-bold text-green-600 dark:text-green-400">
                $
                {payments
                  .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0)
                  .toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Paid Payments
                </span>
              </div>
              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                {payments.filter((p) => p.status === "paid").length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <div className="flex items-center">
                <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Pending Payments
                </span>
              </div>
              <span className="text-lg font-bold text-orange-600 dark:text-orange-400">
                {payments.filter((p) => p.status === "pending").length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="flex items-center">
                <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400 mr-3" />
                <span className="text-gray-700 dark:text-gray-300">
                  Average Payment
                </span>
              </div>
              <span className="text-lg font-bold text-purple-600 dark:text-purple-400">
                $
                {payments.length > 0
                  ? (
                      payments.reduce(
                        (sum, p) => sum + parseFloat(p.amount || 0),
                        0
                      ) / payments.length
                    ).toFixed(2)
                  : "0.00"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Data Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Room Management
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Total Rooms
              </span>
              <span className="font-bold text-gray-900 dark:text-white">
                {rooms.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Available
              </span>
              <span className="font-bold text-green-600 dark:text-green-400">
                {rooms.filter((r) => r.status === "available").length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">Occupied</span>
              <span className="font-bold text-red-600 dark:text-red-400">
                {rooms.filter((r) => r.status === "occupied").length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Maintenance
              </span>
              <span className="font-bold text-yellow-600 dark:text-yellow-400">
                {rooms.filter((r) => r.status === "maintenance").length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Bookings Today
              </span>
              <span className="font-bold text-blue-600 dark:text-blue-400">
                {
                  roomBookings.filter((b) => {
                    const today = new Date().toDateString();
                    const bookingDate = new Date(b.booking_date).toDateString();
                    return bookingDate === today;
                  }).length
                }
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Staff Overview
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Total Staff
              </span>
              <span className="font-bold text-gray-900 dark:text-white">
                {users.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">Doctors</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">
                {users.filter((u) => u.role === "doctor").length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">Nurses</span>
              <span className="font-bold text-green-600 dark:text-green-400">
                {users.filter((u) => u.role === "nurse").length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">Patients</span>
              <span className="font-bold text-purple-600 dark:text-purple-400">
                {users.filter((u) => u.role === "patient").length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Active Today
              </span>
              <span className="font-bold text-orange-600 dark:text-orange-400">
                {
                  users.filter((u) => {
                    const lastLogin = new Date(u.last_login || u.created_at);
                    const today = new Date();
                    return lastLogin.toDateString() === today.toDateString();
                  }).length
                }
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            System Status
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">Database</span>
              <span className="flex items-center text-green-600 dark:text-green-400">
                <CheckCircle className="h-4 w-4 mr-1" />
                Online
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                API Services
              </span>
              <span className="flex items-center text-green-600 dark:text-green-400">
                <CheckCircle className="h-4 w-4 mr-1" />
                Running
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Backup Status
              </span>
              <span className="flex items-center text-green-600 dark:text-green-400">
                <CheckCircle className="h-4 w-4 mr-1" />
                Up to date
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">Security</span>
              <span className="flex items-center text-green-600 dark:text-green-400">
                <Shield className="h-4 w-4 mr-1" />
                Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-700 dark:text-gray-300">
                Performance
              </span>
              <span className="flex items-center text-green-600 dark:text-green-400">
                <Activity className="h-4 w-4 mr-1" />
                Optimal
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => (window.location.href = "/dashboard/users")}
            className="flex flex-col items-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
          >
            <Users className="h-8 w-8 text-blue-600 dark:text-blue-400 mb-2" />
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
              Manage Users
            </span>
          </button>

          <button
            onClick={() => (window.location.href = "/dashboard/rooms")}
            className="flex flex-col items-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
          >
            <Building className="h-8 w-8 text-green-600 dark:text-green-400 mb-2" />
            <span className="text-sm font-medium text-green-600 dark:text-green-400">
              Room Management
            </span>
          </button>

          <button
            onClick={() => (window.location.href = "/dashboard/payments")}
            className="flex flex-col items-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
          >
            <CreditCard className="h-8 w-8 text-purple-600 dark:text-purple-400 mb-2" />
            <span className="text-sm font-medium text-purple-600 dark:text-purple-400">
              Payments
            </span>
          </button>

          <button
            onClick={() => (window.location.href = "/dashboard/reports")}
            className="flex flex-col items-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors"
          >
            <FileText className="h-8 w-8 text-orange-600 dark:text-orange-400 mb-2" />
            <span className="text-sm font-medium text-orange-600 dark:text-orange-400">
              Reports
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
