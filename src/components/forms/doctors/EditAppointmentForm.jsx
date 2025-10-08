import React, { useState, useEffect } from "react";
import {
  X,
  Save,
  Calendar,
  Clock,
  User,
  AlertCircle,
  FileText,
  UserCheck,
} from "lucide-react";
import { dbService, supabase } from "../../../lib/supabase.js";

const EditAppointmentForm = ({
  isOpen,
  onClose,
  onSuccess,
  appointment = null,
}) => {
  const [formData, setFormData] = useState({
    appointment_date: "",
    appointment_time: "",
    appointment_type: "",
    duration_minutes: "",
    status: "",
    notes: "",
    nurse_id: "", // Add nurse_id field
  });
  const [nurses, setNurses] = useState([]); // Add nurses state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nursesLoading, setNursesLoading] = useState(false); // Add nurses loading state

  useEffect(() => {
    if (isOpen && appointment) {
      setFormData({
        appointment_date: appointment.appointment_date || "",
        appointment_time: appointment.appointment_time || "",
        appointment_type: appointment.appointment_type || "",
        duration_minutes: appointment.duration_minutes || "",
        status: appointment.status || "pending",
        notes: appointment.notes || "",
        nurse_id: appointment.nurse_id || "", // Set nurse_id from appointment
      });
      setError("");
    }
  }, [isOpen, appointment]);

  // Load nurses when form opens
  useEffect(() => {
    if (isOpen) {
      loadNurses();
    }
  }, [isOpen]);

  const loadNurses = async () => {
    setNursesLoading(true);
    try {
      // Get all users with nurse role
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .eq("role", "nurse")
        .order("full_name", { ascending: true });

      if (error) throw error;
      setNurses(data || []);
    } catch (error) {
      console.error("Error loading nurses:", error);
      setNurses([]);
    } finally {
      setNursesLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validate appointment exists
      if (!appointment || !appointment.id) {
        throw new Error("Invalid appointment data");
      }

      // Validate required fields
      if (!formData.appointment_date) {
        throw new Error("Appointment date is required");
      }
      if (!formData.appointment_time) {
        throw new Error("Appointment time is required");
      }
      if (!formData.appointment_type) {
        throw new Error("Appointment type is required");
      }
      if (!formData.duration_minutes) {
        throw new Error("Duration is required");
      }
      if (!formData.status) {
        throw new Error("Status is required");
      }

      // Validate appointment date is not in the past (unless status is completed)
      if (formData.status !== "completed") {
        const appointmentDate = new Date(formData.appointment_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (appointmentDate < today) {
          throw new Error("Cannot schedule appointments in the past");
        }
      }

      // Create a completely clean update object with ONLY appointment table fields
      // This ensures no patient or other nested data can accidentally be included
      const cleanUpdateData = {};

      // Explicitly set only the allowed appointment table fields
      cleanUpdateData.appointment_date = formData.appointment_date;
      cleanUpdateData.appointment_time = formData.appointment_time;
      cleanUpdateData.appointment_type = formData.appointment_type;
      cleanUpdateData.duration_minutes = parseInt(formData.duration_minutes);
      cleanUpdateData.status = formData.status;
      cleanUpdateData.notes = formData.notes;
      cleanUpdateData.nurse_id = formData.nurse_id || null; // Add nurse_id
      cleanUpdateData.updated_at = new Date().toISOString();

      // Update appointment
      const updatedAppointment = await dbService.updateAppointment(
        appointment.id,
        cleanUpdateData
      );

      setLoading(false);
      onSuccess(updatedAppointment);
      onClose();
    } catch (error) {
      setLoading(false);
      setError(error.message || "Failed to update appointment");
    }
  };

  if (!isOpen || !appointment) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Edit Appointment
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Patient Information */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
              Patient Information
            </h3>
            <div className="flex items-center">
              <User className="h-4 w-4 mr-2 text-gray-500" />
              <span className="text-gray-600 dark:text-gray-400">
                <strong>Patient:</strong>{" "}
                {appointment.patient?.full_name || "N/A"}
              </span>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
                <span className="text-red-700 dark:text-red-200">{error}</span>
              </div>
            </div>
          )}

          {/* Appointment Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Appointment Date *
              </label>
              <input
                type="date"
                value={formData.appointment_date}
                onChange={(e) =>
                  handleChange("appointment_date", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Appointment Time *
              </label>
              <input
                type="time"
                value={formData.appointment_time}
                onChange={(e) =>
                  handleChange("appointment_time", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Appointment Type *
              </label>
              <select
                value={formData.appointment_type}
                onChange={(e) =>
                  handleChange("appointment_type", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select appointment type</option>
                <option value="Consultation">Consultation</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Emergency">Emergency</option>
                <option value="Check-up">Check-up</option>
                <option value="Surgery">Surgery</option>
                <option value="Therapy">Therapy</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Duration (minutes) *
              </label>
              <select
                value={formData.duration_minutes}
                onChange={(e) =>
                  handleChange("duration_minutes", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select duration</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">1 hour</option>
                <option value="90">1.5 hours</option>
                <option value="120">2 hours</option>
              </select>
            </div>
          </div>

          {/* Status - Most Important Field */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Appointment Status *
            </label>
            <select
              value={formData.status}
              onChange={(e) => handleChange("status", e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            >
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No Show</option>
              <option value="rescheduled">Rescheduled</option>
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Changing status to "Completed" will allow you to add medical notes
            </p>
          </div>

          {/* Nurse Assignment */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              <UserCheck className="h-4 w-4 inline mr-2" />
              Assign Nurse (Optional)
            </label>
            <select
              value={formData.nurse_id}
              onChange={(e) => handleChange("nurse_id", e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              disabled={nursesLoading}
            >
              <option value="">Select a nurse (optional)</option>
              {nurses.map((nurse) => (
                <option key={nurse.id} value={nurse.id}>
                  {nurse.full_name} ({nurse.email})
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Assign a nurse to assist with this appointment
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              placeholder="Additional notes about the appointment..."
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Appointment
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditAppointmentForm;
