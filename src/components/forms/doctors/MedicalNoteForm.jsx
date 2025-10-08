import React, { useState, useEffect } from "react";
import {
  X,
  Save,
  FileText,
  User,
  Calendar,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { dbService } from "../../../lib/supabase.js";

const MedicalNoteForm = ({
  isOpen,
  onClose,
  onSuccess,
  appointment = null,
  patient = null,
  doctorId = null,
}) => {
  const [formData, setFormData] = useState({
    content: "",
    is_private: false,
    nurse_id: "",
  });
  const [nurses, setNurses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setFormData({
        content: "",
        is_private: false,
        nurse_id: "",
      });
      setError("");
      loadNurses();
    }
  }, [isOpen]);

  const loadNurses = async () => {
    try {
      const nursesData = await dbService.getAllNurses();
      setNurses(nursesData || []);
    } catch (error) {
      console.error("Error loading nurses:", error);
      setNurses([]);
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
      // Validate required fields
      if (!formData.content.trim()) {
        throw new Error("Medical note content is required");
      }

      if (!appointment?.id || !patient?.id || !doctorId) {
        throw new Error("Missing appointment, patient, or doctor information");
      }

      // Prepare note data
      const noteData = {
        patient_id: patient.id,
        doctor_id: doctorId,
        nurse_id: formData.nurse_id || null,
        appointment_id: appointment.id,
        content: formData.content.trim(),
        is_private: formData.is_private,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Create medical note
      const newNote = await dbService.createMedicalNote(noteData);

      // Update appointment status to completed
      await dbService.updateAppointment(appointment.id, {
        status: "completed",
        updated_at: new Date().toISOString(),
      });

      setLoading(false);
      onSuccess(newNote);
      onClose();
    } catch (error) {
      setLoading(false);
      setError(error.message || "Failed to create medical note");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2" />
            Add Medical Note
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
          {/* Appointment Information */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
              Appointment Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center">
                <User className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-gray-600 dark:text-gray-400">
                  <strong>Patient:</strong> {patient?.full_name || "N/A"}
                </span>
              </div>
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-gray-600 dark:text-gray-400">
                  <strong>Date:</strong>{" "}
                  {appointment?.appointment_date
                    ? new Date(
                        appointment.appointment_date
                      ).toLocaleDateString()
                    : "N/A"}
                </span>
              </div>
              <div className="flex items-center">
                <FileText className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-gray-600 dark:text-gray-400">
                  <strong>Type:</strong>{" "}
                  {appointment?.appointment_type || "N/A"}
                </span>
              </div>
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

          {/* Medical Note Content */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Medical Note Content *
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => handleChange("content", e.target.value)}
              rows={8}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none transition-all duration-200"
              placeholder="Enter detailed medical notes, observations, diagnosis, treatment plan, medications prescribed, follow-up instructions, etc..."
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Include all relevant medical information, observations, and
              recommendations.
            </p>
          </div>

          {/* Nurse Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Assign to Nurse (Optional)
            </label>
            <select
              value={formData.nurse_id}
              onChange={(e) => handleChange("nurse_id", e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
            >
              <option value="">Select a nurse (optional)</option>
              {nurses.map((nurse) => (
                <option key={nurse.id} value={nurse.id}>
                  {nurse.full_name} - {nurse.specialization || "General Nurse"}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Select a nurse to assign this medical note to for follow-up or
              collaboration.
            </p>
          </div>

          {/* Privacy Setting */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_private"
              checked={formData.is_private}
              onChange={(e) => handleChange("is_private", e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label
              htmlFor="is_private"
              className="ml-2 text-sm text-gray-700 dark:text-gray-300"
            >
              Mark as private note (only visible to medical staff)
            </label>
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
              disabled={loading || !formData.content.trim()}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Medical Note
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MedicalNoteForm;
