import React, { useState, useEffect } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { dbService } from "../../../lib/supabase.js";
import { formIntegrationService } from "../../../lib/formIntegrationService.js";
import {
  Calendar,
  Clock,
  User,
  FileText,
  X,
  Plus,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

const AppointmentBookingForm = ({
  onClose,
  onSuccess,
  preSelectedDoctor = null,
}) => {
  const { user } = useAuth();

  // Appointment types
  const appointmentTypes = [
    { value: "Consultation", label: "Consultation" },
    { value: "Follow-up", label: "Follow-up" },
    { value: "Physical Exam", label: "Physical Exam" },
    { value: "Vaccination", label: "Vaccination" },
    { value: "Emergency", label: "Emergency" },
    { value: "Specialist Visit", label: "Specialist Visit" },
  ];

  // Duration options
  const durationOptions = [
    { value: 15, label: "15 minutes" },
    { value: 30, label: "30 minutes" },
    { value: 45, label: "45 minutes" },
    { value: 60, label: "1 hour" },
    { value: 90, label: "1.5 hours" },
  ];
  const [loading, setLoading] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctors, setDoctors] = useState([]);
  const [formData, setFormData] = useState({
    doctor_id: preSelectedDoctor?.id || "",
    appointment_date: "",
    appointment_time: "",
    appointment_type: "Consultation",
    duration_minutes: 30,
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadDoctors();
  }, []);

  const loadDoctors = async () => {
    try {
      setLoadingDoctors(true);
      const doctorsData = await dbService.getAllDoctors();
      setDoctors(doctorsData || []);

      if (!doctorsData || doctorsData.length === 0) {
        setMessage("warning");
      }
    } catch (error) {
      setMessage("error_doctors");
    } finally {
      setLoadingDoctors(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.doctor_id) {
      newErrors.doctor_id = "Please select a doctor";
    }

    if (!formData.appointment_date) {
      newErrors.appointment_date = "Please select a date";
    } else {
      const selectedDate = new Date(formData.appointment_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        newErrors.appointment_date = "Date cannot be in the past";
      }
    }

    if (!formData.appointment_time) {
      newErrors.appointment_time = "Please select a time";
    }

    if (!formData.appointment_type) {
      newErrors.appointment_type = "Please select appointment type";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // Use the form integration service for better error handling and database connectivity
      const result = await formIntegrationService.submitAppointmentForm(
        formData,
        user.id
      );

      if (result.success) {
        setMessage("success");
        if (onSuccess) {
          onSuccess();
        }

        // Close after 2 seconds
        setTimeout(() => {
          if (onClose) {
            onClose();
          }
        }, 2000);
      } else {
        setMessage("error");
      }
    } catch (error) {
      setMessage("error");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const getMinTime = () => {
    const today = new Date();
    const selectedDate = new Date(formData.appointment_date);

    // If selected date is today, return current time
    if (selectedDate.toDateString() === today.toDateString()) {
      const hours = today.getHours().toString().padStart(2, "0");
      const minutes = today.getMinutes().toString().padStart(2, "0");
      return `${hours}:${minutes}`;
    }

    return "08:00";
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                <Calendar className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Book Appointment
                </h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-gray-500 dark:text-gray-400" />
            </button>
          </div>
        </div>

        {/* Success/Error/Warning Message */}
        {message && (
          <div
            className={`mx-6 mt-4 p-4 rounded-lg flex items-center ${
              message === "success"
                ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
                : message === "warning"
                ? "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-800"
                : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
            }`}
          >
            {message === "success" ? (
              <>
                <CheckCircle className="h-5 w-5 mr-2" />
                <span>Appointment booked successfully!</span>
              </>
            ) : message === "warning" ? (
              <>
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>No doctors available. Please contact administrator.</span>
              </>
            ) : message === "error_doctors" ? (
              <>
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>Error loading doctors. Please try again later.</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>Failed to book appointment. Please try again.</span>
              </>
            )}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Doctor Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Select Doctor *
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <select
                value={formData.doctor_id}
                onChange={(e) => handleChange("doctor_id", e.target.value)}
                className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200 ${
                  errors.doctor_id
                    ? "border-red-500"
                    : "border-gray-300 dark:border-gray-600"
                }`}
                required
                disabled={loadingDoctors || doctors.length === 0}
              >
                <option value="">
                  {loadingDoctors
                    ? "Loading doctors..."
                    : doctors.length === 0
                    ? "No doctors available"
                    : "Choose a doctor"}
                </option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.full_name}
                    {doctor.specialization && ` - ${doctor.specialization}`}
                    {doctor.department && ` (${doctor.department})`}
                    {doctor.experience_years &&
                      ` - ${doctor.experience_years} years exp`}
                  </option>
                ))}
              </select>
            </div>
            {errors.doctor_id && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.doctor_id}
              </p>
            )}
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Date*
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="date"
                  value={formData.appointment_date}
                  onChange={(e) =>
                    handleChange("appointment_date", e.target.value)
                  }
                  min={getMinDate()}
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200 ${
                    errors.appointment_date
                      ? "border-red-500"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                  required
                />
              </div>
              {errors.appointment_date && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.appointment_date}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Time *
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="time"
                  value={formData.appointment_time}
                  onChange={(e) =>
                    handleChange("appointment_time", e.target.value)
                  }
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200 ${
                    errors.appointment_time
                      ? "border-red-500"
                      : "border-gray-300 dark:border-gray-600"
                  }`}

                />
              </div>
              {errors.appointment_time && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.appointment_time}
                </p>
              )}
            </div>
          </div>

          {/* Appointment Type and Duration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Appointment Type *
              </label>
              <select
                value={formData.appointment_type}
                onChange={(e) =>
                  handleChange("appointment_type", e.target.value)
                }
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200 ${
                  errors.appointment_type
                    ? "border-red-500"
                    : "border-gray-300 dark:border-gray-600"
                }`}
                required
              >
                {appointmentTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              {errors.appointment_type && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.appointment_type}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Duration
              </label>
              <select
                value={formData.duration_minutes}
                onChange={(e) =>
                  handleChange("duration_minutes", parseInt(e.target.value))
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
              >
                {durationOptions.map((duration) => (
                  <option key={duration.value} value={duration.value}>
                    {duration.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <textarea
                value={formData.notes}
                onChange={(e) => handleChange("notes", e.target.value)}
                rows={3}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none transition-all duration-200"
                placeholder="Any additional information or symptoms"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700">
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
                  Booking...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Book Appointment
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AppointmentBookingForm;
