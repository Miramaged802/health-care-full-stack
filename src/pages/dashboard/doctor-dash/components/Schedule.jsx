import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { doctorService } from "../../../../lib/doctorService.js";
import AddScheduleForm from "../../../../components/forms/doctors/AddScheduleForm.jsx";
import {
  Clock,
  Plus,
  Eye,
  Calendar,
  Users,
  CheckCircle,
  TrendingUp,
  AlertCircle,
  XCircle,
} from "lucide-react";

const Schedule = () => {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [showScheduleDetails, setShowScheduleDetails] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadScheduleData();
    }
  }, [user]);

  const loadScheduleData = async () => {
    setLoading(true);
    setError(null);
    try {
      const dashboardData = await doctorService.getDoctorDashboardData(user.id);
      setSchedule(dashboardData.schedules || []);
    } catch (error) {
      console.error("Error loading schedule data:", error);
      setError("Failed to load schedule data");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleViewSchedule = (scheduleItem) => {
    setSelectedSchedule(scheduleItem);
    setShowScheduleDetails(true);
  };

  const closeScheduleDetails = () => {
    setShowScheduleDetails(false);
    setSelectedSchedule(null);
  };

  const handleScheduleSuccess = (newSchedule) => {
    setSchedule((prev) => [...prev, newSchedule]);
    loadScheduleData(); // Refresh data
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
            Error Loading Schedule
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadScheduleData}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          My Schedule
        </h2>
        <button
          onClick={() => setShowAddSchedule(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Schedule
        </button>
      </div>

      {/* Schedule Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Schedules
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {schedule.length}
              </p>
            </div>
            <Clock className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Today's Schedule
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  schedule.filter(
                    (s) =>
                      new Date(s.schedule_date).toDateString() ===
                      new Date().toDateString()
                  ).length
                }
              </p>
            </div>
            <Calendar className="h-6 w-6 text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Upcoming
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  schedule.filter((s) => new Date(s.schedule_date) > new Date())
                    .length
                }
              </p>
            </div>
            <TrendingUp className="h-6 w-6 text-orange-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Completed
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {schedule.filter((s) => s.status === "completed").length}
              </p>
            </div>
            <CheckCircle className="h-6 w-6 text-emerald-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {schedule.map((scheduleItem) => (
              <div
                key={scheduleItem.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {scheduleItem.location || "Clinic"}
                      </h3>
                      <span className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                        {scheduleItem.schedule_type || "Regular"}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(scheduleItem.schedule_date)}
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {scheduleItem.start_time} - {scheduleItem.end_time}
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        {scheduleItem.max_appointments || 0} max appointments
                      </div>
                    </div>
                    {scheduleItem.notes && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        Notes: {scheduleItem.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        scheduleItem.status === "completed"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : scheduleItem.status === "scheduled"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : scheduleItem.status === "cancelled"
                          ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      }`}
                    >
                      {scheduleItem.status}
                    </span>
                    <button
                      onClick={() => handleViewSchedule(scheduleItem)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Schedule Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {schedule.length === 0 && (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  No Schedule Available
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Create your first schedule to manage your availability
                </p>
                <button
                  onClick={() => setShowAddSchedule(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center mx-auto"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Schedule
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Form Modals */}
      <AddScheduleForm
        isOpen={showAddSchedule}
        onClose={() => setShowAddSchedule(false)}
        onSuccess={handleScheduleSuccess}
        doctorId={user?.id}
      />

      {/* Schedule Details Modal */}
      {showScheduleDetails && selectedSchedule && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 rounded-t-xl">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                    <Clock className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      Schedule Details
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Schedule information and details
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeScheduleDetails}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Location
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {selectedSchedule.location || "Clinic"}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Schedule Type
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {selectedSchedule.schedule_type || "Regular"}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Schedule Date
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {formatDate(selectedSchedule.schedule_date)}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Time
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {selectedSchedule.start_time} - {selectedSchedule.end_time}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Max Appointments
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {selectedSchedule.max_appointments || 0}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Status
                  </h4>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                      selectedSchedule.status === "completed"
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200 border border-green-200 dark:border-green-800"
                        : selectedSchedule.status === "scheduled"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200 border border-blue-200 dark:border-blue-800"
                        : selectedSchedule.status === "cancelled"
                        ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200 border border-red-200 dark:border-red-800"
                        : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-800"
                    }`}
                  >
                    <div
                      className={`w-2 h-2 rounded-full mr-2 ${
                        selectedSchedule.status === "completed"
                          ? "bg-green-500"
                          : selectedSchedule.status === "scheduled"
                          ? "bg-blue-500"
                          : selectedSchedule.status === "cancelled"
                          ? "bg-red-500"
                          : "bg-yellow-500"
                      }`}
                    ></div>
                    {selectedSchedule.status}
                  </span>
                </div>
              </div>

              {/* Notes */}
              {selectedSchedule.notes && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                  <div className="bg-gray-50 dark:bg-gray-700/50 px-6 py-4 border-b border-gray-200 dark:border-gray-600">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                      <Calendar className="h-5 w-5 mr-2 text-purple-600 dark:text-purple-400" />
                      Notes
                    </h4>
                  </div>
                  <div className="p-6">
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                      {selectedSchedule.notes}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-6 rounded-b-xl">
              <div className="flex justify-end space-x-3">
                <button
                  onClick={closeScheduleDetails}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors duration-200 flex items-center"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Schedule;
