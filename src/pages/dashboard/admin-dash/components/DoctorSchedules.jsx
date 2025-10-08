import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  Calendar,
  Clock,
  Users,
  Activity,
  MapPin,
  Mail,
  X,
  Eye,
} from "lucide-react";

const DoctorSchedules = () => {
  const { user } = useAuth();
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    if (user?.id) {
      loadDoctorSchedules();
    }
  }, [user]);

  const loadDoctorSchedules = async () => {
    setLoading(true);
    try {
      const schedulesData = await dbService.getDoctorSchedules(user?.id, "admin");
      setDoctorSchedules(schedulesData || []);
    } catch (error) {
      console.error("Error loading doctor schedules:", error);
      setActionMessage("Error loading doctor schedules. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDoctorScheduleStatusUpdate = async (scheduleId, newStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      await dbService.updateDoctorSchedule(scheduleId, { status: newStatus });

      // Update local state
      setDoctorSchedules((prev) =>
        prev.map((schedule) =>
          schedule.id === scheduleId
            ? { ...schedule, status: newStatus }
            : schedule
        )
      );

      setActionMessage(`Doctor schedule status updated to ${newStatus}!`);
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      console.error("Error updating doctor schedule status:", error);
      setActionMessage(
        "Failed to update doctor schedule status. Please try again."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteDoctorSchedule = async (scheduleId) => {
    if (!confirm("Are you sure you want to delete this doctor schedule?"))
      return;

    setActionLoading(true);
    setActionMessage("");

    try {
      await dbService.deleteDoctorSchedule(scheduleId);
      setDoctorSchedules((prev) =>
        prev.filter((schedule) => schedule.id !== scheduleId)
      );
      setActionMessage("Doctor schedule deleted successfully!");
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      console.error("Error deleting doctor schedule:", error);
      setActionMessage("Failed to delete doctor schedule. Please try again.");
    } finally {
      setActionLoading(false);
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
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Doctor Schedules
        </h2>
      </div>

      {actionMessage && (
        <div
          className={`p-4 rounded-lg ${
            actionMessage.includes("Error") || actionMessage.includes("Failed")
              ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
              : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
          }`}
        >
          {actionMessage}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {doctorSchedules.map((schedule) => (
              <div
                key={schedule.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Dr. {schedule.doctor?.full_name || "Unknown Doctor"}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          schedule.status === "confirmed"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : schedule.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : schedule.status === "in_progress"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : schedule.status === "completed"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                            : schedule.status === "cancelled"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {schedule.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(schedule.schedule_date)}
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {schedule.start_time} - {schedule.end_time}
                      </div>
                      <div className="flex items-center">
                        <Activity className="h-4 w-4 mr-1" />
                        {schedule.schedule_type || "Regular"}
                      </div>
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-1" />
                        {schedule.location || "No location"}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-600 dark:text-gray-400 mt-2">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        Max: {schedule.max_appointments || 10} appointments
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        {schedule.doctor?.specialization || "General"}
                      </div>
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 mr-1" />
                        {schedule.doctor?.email || "No email"}
                      </div>
                    </div>
                    {schedule.notes && (
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                        Notes: {schedule.notes}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={schedule.status}
                      onChange={(e) =>
                        handleDoctorScheduleStatusUpdate(
                          schedule.id,
                          e.target.value
                        )
                      }
                      disabled={actionLoading}
                      className="px-3 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button
                      onClick={() => handleDeleteDoctorSchedule(schedule.id)}
                      disabled={actionLoading}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {doctorSchedules.length === 0 && (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No doctor schedules found
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorSchedules;
