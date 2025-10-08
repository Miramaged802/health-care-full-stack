import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { nurseService } from "../../../../lib/nurseService.js";
import {
  Users,
  Clock,
  Activity,
  FileText,
  MessageSquare,
  Calendar,
  AlertCircle,
  Star,
  Plus,
  Eye,
  Navigation,
  CheckCircle,
  Heart,
} from "lucide-react";

const DashboardOverview = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadNurseData();
    }
  }, [user]);

  const loadNurseData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if user exists
      if (!user?.id) {
        throw new Error("User not authenticated - يرجى تسجيل الدخول");
      }

      // Use simplified service only to avoid database errors
      const dashboardData = await nurseService.getNurseDashboardData(user.id);

      // Set all data from the enhanced service
      setStats(dashboardData.stats || {});

      // Load shift requests from database
      try {
        const shiftsData = await dbService.getShiftRequests(user.id);
        setShifts(shiftsData || []);
      } catch (error) {
        setShifts([]);
      }

      // Set care requests (nurse_requests)
      setRequests(dashboardData.careRequests || []);

      // Handle patient assignments with proper fallback
      if (dashboardData.patients && dashboardData.patients.length > 0) {
        // Use Map to ensure unique patients by patient_id
        const uniquePatientsMap = new Map();
        dashboardData.patients.forEach((assignment) => {
          const patientId = assignment.patient?.id || assignment.patient_id;
          if (!uniquePatientsMap.has(patientId)) {
            uniquePatientsMap.set(patientId, {
              id: patientId, // Use patient_id as the unique key
              patient_id: patientId,
              ...assignment.patient,
              lastVisit: assignment.assigned_date,
              requestType: assignment.assignment_type,
              status: assignment.status,
              assignmentType: assignment.assignment_type,
              assignmentId: assignment.id,
            });
          }
        });
        setPatients(Array.from(uniquePatientsMap.values()));
      } else if (
        dashboardData.careRequests &&
        dashboardData.careRequests.length > 0
      ) {
        // Fallback to unique patients from care requests using Map
        const uniquePatientsMap = new Map();
        dashboardData.careRequests.forEach((request) => {
          if (request.patient && !uniquePatientsMap.has(request.patient_id)) {
            uniquePatientsMap.set(request.patient_id, {
              id: request.patient_id, // Use patient_id as the unique key
              patient_id: request.patient_id,
              ...request.patient,
              lastVisit: request.requested_date,
              requestType: request.request_type,
              status: request.status,
            });
          }
        });
        setPatients(Array.from(uniquePatientsMap.values()));
      } else {
        setPatients([]);
      }
    } catch (error) {
      setError(
        error.message || "Failed to load dashboard data - فشل في تحميل البيانات"
      );

      // Set empty fallback data
      setStats({});
      setShifts([]);
      setRequests([]);
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatTime = (timeString) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Dashboard Error / خطأ في لوحة التحكم
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadNurseData}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Try Again / إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-green-500 to-teal-600 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Good day, Nurse {user?.full_name?.split(" ")[1] || user?.full_name}!
        </h1>
        <p className="text-green-100">
          You have {stats.activeRequests || 0} active care requests today
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Active Patients
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.activePatients || 0}
              </p>
            </div>
            <Users className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pending Shifts
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.pendingShifts || 0}
              </p>
            </div>
            <Clock className="h-8 w-8 text-orange-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Reports Created
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.totalReports || 0}
              </p>
            </div>
            <FileText className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Unread Messages
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.unreadMessages || 0}
              </p>
            </div>
            <MessageSquare className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Today's Shifts
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {stats.todayShifts || 0}
              </p>
            </div>
            <Calendar className="h-6 w-6 text-green-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Reports This Week
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {stats.reportsThisWeek || 0}
              </p>
            </div>
            <Activity className="h-6 w-6 text-blue-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Urgent Messages
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {stats.urgentMessages || 0}
              </p>
            </div>
            <AlertCircle className="h-6 w-6 text-red-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Activities Today
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {stats.activitiesToday || 0}
              </p>
            </div>
            <Star className="h-6 w-6 text-yellow-500" />
          </div>
        </div>
      </div>

      {/* Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Today's Requests
          </h3>
          <div className="space-y-3">
            {requests
              .filter(
                (request) =>
                  new Date(request.requested_date).toDateString() ===
                  new Date().toDateString()
              )
              .slice(0, 4)
              .map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {request.patient?.full_name}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {formatTime(request.requested_time)} -{" "}
                      {request.request_type} ({request.duration_hours}h)
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      {request.address}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      request.status === "confirmed"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : request.status === "in_progress"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                        : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    }`}
                  >
                    {request.status.replace("_", " ")}
                  </span>
                </div>
              ))}
            {requests.filter(
              (r) =>
                new Date(r.requested_date).toDateString() ===
                new Date().toDateString()
            ).length === 0 && (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                No requests scheduled for today
              </p>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Recent Patients
          </h3>
          <div className="space-y-3">
            {patients.slice(0, 4).map((patient) => (
              <div
                key={patient.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {patient.full_name}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Last visit: {formatDate(patient.lastVisit)} -{" "}
                    {patient.requestType}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500">
                    Status: {patient.status}
                  </p>
                </div>
                <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
                  <Eye className="h-4 w-4" />
                </button>
              </div>
            ))}
            {patients.length === 0 && (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                No patients assigned yet
              </p>
            )}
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
            onClick={() => window.location.href = "/nurse-dashboard/requests"}
            className="flex flex-col items-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
          >
            <Activity className="h-8 w-8 text-green-600 dark:text-green-400 mb-2" />
            <span className="text-sm font-medium text-green-600 dark:text-green-400">
              View Requests
            </span>
          </button>

          <button
            onClick={() => window.location.href = "/nurse-dashboard/patients"}
            className="flex flex-col items-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
          >
            <Users className="h-8 w-8 text-blue-600 dark:text-blue-400 mb-2" />
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
              My Patients
            </span>
          </button>

          <button
            onClick={() => window.location.href = "/nurse-dashboard/shifts"}
            className="flex flex-col items-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
          >
            <Clock className="h-8 w-8 text-purple-600 dark:text-purple-400 mb-2" />
            <span className="text-sm font-medium text-purple-600 dark:text-purple-400">
              My Shifts
            </span>
          </button>

          <button
            onClick={() => window.location.href = "/nurse-dashboard/reports"}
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
