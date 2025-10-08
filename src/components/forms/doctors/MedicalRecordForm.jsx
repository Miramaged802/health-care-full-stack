import React, { useState, useEffect } from "react";
import {
  X,
  Save,
  FileText,
  User,
  Calendar,
  AlertCircle,
  TestTube,
  Stethoscope,
  Activity,
  Heart,
  Brain,
  Eye,
  Bone,
  Pill,
  Edit,
} from "lucide-react";
import { dbService } from "../../../lib/supabase.js";

const MedicalRecordForm = ({
  isOpen,
  onClose,
  onSuccess,
  patient = null,
  doctorId = null,
  appointment = null,
  patients = [],
  recordToEdit = null,
}) => {
  const [formData, setFormData] = useState({
    record_type: "",
    title: "",
    description: "",
    test_results: {},
    attachments: [],
    record_date: "",
    is_critical: false,
    selected_patient_id: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (recordToEdit) {
        // Edit mode - populate form with existing data
        setFormData({
          record_type: recordToEdit.record_type || "",
          title: recordToEdit.title || "",
          description: recordToEdit.description || "",
          test_results: recordToEdit.test_results || {},
          attachments: recordToEdit.attachments || [],
          record_date:
            recordToEdit.record_date || new Date().toISOString().split("T")[0],
          is_critical: recordToEdit.is_critical || false,
          selected_patient_id: recordToEdit.patient_id || patient?.id || "",
        });
      } else {
        // Create mode - empty form
        setFormData({
          record_type: "",
          title: "",
          description: "",
          test_results: {},
          attachments: [],
          record_date: new Date().toISOString().split("T")[0],
          is_critical: false,
          selected_patient_id: patient?.id || "",
        });
      }
      setError("");
    }
  }, [isOpen, patient, recordToEdit]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTestResultChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      test_results: {
        ...prev.test_results,
        [key]: value,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validate required fields
      if (!formData.record_type.trim()) {
        throw new Error("Record type is required");
      }
      if (!formData.title.trim()) {
        throw new Error("Record title is required");
      }
      if (!formData.record_date) {
        throw new Error("Record date is required");
      }
      if (!formData.selected_patient_id || !doctorId) {
        throw new Error("Missing patient or doctor information");
      }

      // Prepare record data
      const recordData = {
        patient_id: formData.selected_patient_id,
        doctor_id: doctorId,
        record_type: formData.record_type.trim(),
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        test_results:
          Object.keys(formData.test_results).length > 0
            ? formData.test_results
            : null,
        attachments:
          formData.attachments.length > 0 ? formData.attachments : null,
        record_date: formData.record_date,
        is_critical: formData.is_critical,
      };

      let result;
      if (recordToEdit) {


        try {
          result = await dbService.updateMedicalRecord(
            recordToEdit.id,
            recordData
          );
        } catch (error) {
          console.log(
            "Update failed, attempting to create new record instead:",
            error.message
          );

          // If update fails because record doesn't exist, create a new one
          if (error.message.includes("not found")) {
            console.log("Creating new record as fallback");
            recordData.created_at = new Date().toISOString();
            result = await dbService.createMedicalRecord(recordData);
          } else {
            throw error; // Re-throw if it's a different error
          }
        }
      } else {
        // Create new record
        recordData.created_at = new Date().toISOString();
        result = await dbService.createMedicalRecord(recordData);
      }

      setLoading(false);
      onSuccess(result);
      onClose();
    } catch (error) {
      setLoading(false);
      setError(
        error.message ||
          `Failed to ${recordToEdit ? "update" : "create"} medical record`
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
            <FileText className="h-5 w-5 mr-2" />
            {recordToEdit ? "Edit Medical Record" : "Create Medical Record"}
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
            {patient ? (
              <div className="flex items-center">
                <User className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-gray-600 dark:text-gray-400">
                  <strong>Patient:</strong> {patient.full_name}
                </span>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Select Patient *
                </label>
                <select
                  value={formData.selected_patient_id}
                  onChange={(e) =>
                    handleChange("selected_patient_id", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                >
                  <option value="">Select a patient</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {appointment && (
              <div className="flex items-center mt-2">
                <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                <span className="text-gray-600 dark:text-gray-400">
                  <strong>Appointment:</strong> {appointment.appointment_type} -{" "}
                  {new Date(appointment.appointment_date).toLocaleDateString()}
                </span>
              </div>
            )}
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

          {/* Record Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Record Type *
              </label>
              <select
                value={formData.record_type}
                onChange={(e) => handleChange("record_type", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select record type</option>
                <option value="Diagnosis">Diagnosis</option>
                <option value="Treatment">Treatment</option>
                <option value="Lab Test">Lab Test</option>
                <option value="Imaging">Imaging</option>
                <option value="Surgery">Surgery</option>
                <option value="Medication">Medication</option>
                <option value="Vaccination">Vaccination</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Emergency">Emergency</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Record Date *
              </label>
              <input
                type="date"
                value={formData.record_date}
                onChange={(e) => handleChange("record_date", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Record Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleChange("title", e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Enter a descriptive title for this medical record"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              placeholder="Detailed description of the medical record, findings, procedures, etc..."
            />
          </div>

          {/* Test Results Section */}
          <div className="space-y-4">
            <h4 className="text-md font-semibold text-gray-900 dark:text-white flex items-center">
              <TestTube className="h-5 w-5 mr-2" />
              Test Results (Optional)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Blood Pressure
                </label>
                <input
                  type="text"
                  value={formData.test_results.blood_pressure || ""}
                  onChange={(e) =>
                    handleTestResultChange("blood_pressure", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., 120/80 mmHg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Heart Rate
                </label>
                <input
                  type="text"
                  value={formData.test_results.heart_rate || ""}
                  onChange={(e) =>
                    handleTestResultChange("heart_rate", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., 72 bpm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Temperature
                </label>
                <input
                  type="text"
                  value={formData.test_results.temperature || ""}
                  onChange={(e) =>
                    handleTestResultChange("temperature", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., 98.6°F"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Weight
                </label>
                <input
                  type="text"
                  value={formData.test_results.weight || ""}
                  onChange={(e) =>
                    handleTestResultChange("weight", e.target.value)
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., 70 kg"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Additional Test Results
              </label>
              <textarea
                value={formData.test_results.additional || ""}
                onChange={(e) =>
                  handleTestResultChange("additional", e.target.value)
                }
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                placeholder="Any additional test results, lab values, or measurements..."
              />
            </div>
          </div>

          {/* Critical Record Toggle */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_critical"
              checked={formData.is_critical}
              onChange={(e) => handleChange("is_critical", e.target.checked)}
              className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
            />
            <label
              htmlFor="is_critical"
              className="ml-2 text-sm text-gray-700 dark:text-gray-300"
            >
              Mark as critical record (requires immediate attention)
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
              disabled={
                loading ||
                !formData.record_type.trim() ||
                !formData.title.trim()
              }
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {recordToEdit ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {recordToEdit
                    ? "Update Medical Record"
                    : "Create Medical Record"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MedicalRecordForm;
