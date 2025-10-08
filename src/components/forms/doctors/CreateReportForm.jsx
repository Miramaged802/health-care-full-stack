import { useState, useEffect } from "react";
import { X, FileText, User, Calendar, Save } from "lucide-react";
import { dbService } from "../../../lib/supabase.js";
import { doctorService } from "../../../lib/doctorService.js";

const CreateReportForm = ({ isOpen, onClose, onSuccess, doctorId }) => {
  const [formData, setFormData] = useState({
    patientId: "",
    reportType: "",
    title: "",
    diagnosis: "",
    treatment: "",
    medications: "",
    recommendations: "",
    followUpDate: "",
    notes: "",
  });
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const reportTypes = [
    "Consultation Report",
    "Diagnostic Report",
    "Treatment Plan",
    "Follow-up Report",
    "Discharge Summary",
    "Lab Results",
    "Imaging Report",
    "Surgery Report",
  ];

  useEffect(() => {
    if (isOpen) {
      loadPatients();
    }
  }, [isOpen, doctorId]);

  const loadPatients = async () => {
    try {
      // Get patients from appointments
      const appointments = await dbService.getAppointments(doctorId, "doctor");
      const uniquePatients =
        appointments?.reduce((acc, appointment) => {
          if (
            appointment.patient &&
            !acc.find((p) => p.id === appointment.patient_id)
          ) {
            acc.push({
              id: appointment.patient_id,
              ...appointment.patient,
            });
          }
          return acc;
        }, []) || [];

      setPatients(uniquePatients);
    } catch (error) {
      console.error("Error loading patients:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Get patient info for the report
      const selectedPatient = patients.find((p) => p.id === formData.patientId);

      // Create report data
      const reportData = {
        doctor_id: doctorId,
        patient_id: formData.patientId,
        patient_name: selectedPatient?.full_name || "Unknown Patient", // Add patient name
        report_type: formData.reportType,
        title: formData.title,
        diagnosis: formData.diagnosis,
        treatment: formData.treatment,
        medications: formData.medications,
        recommendations: formData.recommendations,
        follow_up_date: formData.followUpDate || null,
        notes: formData.notes,
        status: "completed",
        created_at: new Date().toISOString(),
      };

      // Save to unified reports table via doctor service
      const result = await doctorService.createDoctorReport(
        reportData,
        doctorId
      );

      if (result) {
        onSuccess && onSuccess(result);
        onClose();
        // Reset form
        setFormData({
          patientId: "",
          reportType: "",
          title: "",
          diagnosis: "",
          treatment: "",
          medications: "",
          recommendations: "",
          followUpDate: "",
          notes: "",
        });
      }
    } catch (error) {
      console.error("Error creating report:", error);
      setError(error.message || "Failed to create report");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Create Medical Report
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-200 text-sm">
              {error}
            </div>
          )}

          {/* Patient and Report Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <User className="h-4 w-4 inline mr-1" />
                Patient *
              </label>
              <select
                value={formData.patientId}
                onChange={(e) => handleChange("patientId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select Patient</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <FileText className="h-4 w-4 inline mr-1" />
                Report Type *
              </label>
              <select
                value={formData.reportType}
                onChange={(e) => handleChange("reportType", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select Type</option>
                {reportTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Report Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleChange("title", e.target.value)}
              placeholder="Brief title for the report"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
          </div>

          {/* Diagnosis */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Diagnosis *
            </label>
            <textarea
              rows={3}
              value={formData.diagnosis}
              onChange={(e) => handleChange("diagnosis", e.target.value)}
              placeholder="Primary and secondary diagnoses..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              required
            />
          </div>

          {/* Treatment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Treatment Plan
            </label>
            <textarea
              rows={3}
              value={formData.treatment}
              onChange={(e) => handleChange("treatment", e.target.value)}
              placeholder="Treatment procedures and interventions..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
            />
          </div>

          {/* Medications */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Medications
            </label>
            <textarea
              rows={3}
              value={formData.medications}
              onChange={(e) => handleChange("medications", e.target.value)}
              placeholder="Prescribed medications with dosage and frequency..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
            />
          </div>

          {/* Recommendations */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Recommendations
            </label>
            <textarea
              rows={3}
              value={formData.recommendations}
              onChange={(e) => handleChange("recommendations", e.target.value)}
              placeholder="Lifestyle changes, follow-up instructions..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
            />
          </div>

          {/* Follow-up Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Calendar className="h-4 w-4 inline mr-1" />
              Follow-up Date
            </label>
            <input
              type="date"
              value={formData.followUpDate}
              onChange={(e) => handleChange("followUpDate", e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Additional Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Additional Notes
            </label>
            <textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              placeholder="Any additional observations or notes..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Create Report
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateReportForm;
