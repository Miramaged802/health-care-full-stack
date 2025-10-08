import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { doctorService } from "../../../../lib/doctorService.js";
import { supabase } from "../../../../lib/supabase.js";
import {
  FileText,
  Eye,
  Calendar,
  User,
  CheckCircle,
  AlertCircle,
  XCircle,
  Loader2,
} from "lucide-react";

const Reports = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Modal states
  const [showReportDetails, setShowReportDetails] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadReportsData();
    }
  }, [user]);

  const loadReportsData = async () => {
    setLoading(true);
    setError(null);
    try {
      // First, let's check all reports without filtering to see what's in the database
      const { data: allReports, error: allError } = await supabase
        .from("reports")
        .select("*");

      if (allError) {
        throw allError;
      }

      // Now fetch reports for the current doctor
      const { data, error } = await supabase
        .from("reports")
        .select(
          `
          *,
          patient:profiles!reports_patient_id_fkey(
            id, full_name, email, phone
          ),
          doctor:profiles!reports_doctor_id_fkey(
            id, full_name, email, specialization
          ),
          nurse:profiles!reports_nurse_id_fkey(
            id, full_name, email
          ),
          appointment:appointments!reports_appointment_id_fkey(
            id, appointment_date, appointment_time, appointment_type
          )
        `
        )
        .eq("doctor_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      // If no reports found for current doctor, let's check if there are any reports at all
      if (!data || data.length === 0) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("reports")
          .select(
            `
            *,
            patient:profiles!reports_patient_id_fkey(
              id, full_name, email, phone
            ),
            doctor:profiles!reports_doctor_id_fkey(
              id, full_name, email, specialization
            ),
            nurse:profiles!reports_nurse_id_fkey(
              id, full_name, email
            ),
            appointment:appointments!reports_appointment_id_fkey(
              id, appointment_date, appointment_time, appointment_type
            )
          `
          )
          .order("created_at", { ascending: false });

        if (fallbackError) {
          throw fallbackError;
        } else {
          // Show all reports if none found for current doctor
          setReports(fallbackData || []);
        }
      } else {
        setReports(data);
      }
    } catch (error) {
      setError("Failed to load reports data");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleViewReport = (report) => {
    setSelectedReport(report);
    setShowReportDetails(true);
  };

  const closeReportDetails = () => {
    setShowReportDetails(false);
    setSelectedReport(null);
  };

  const handleCompleteReport = async (report) => {
    setUpdating(true);
    setError(null); // Clear any previous errors

    try {
      // First, update the report status
      const { data: updateResult, error: updateError } = await supabase
        .from("reports")
        .update({
          status: "completed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", report.id)
        .select("id, status, updated_at"); // Select minimal data to confirm update

      if (updateError) {
        throw updateError;
      }

      // Then, fetch the updated report with all related data
      const { data: updatedReport, error: fetchError } = await supabase
        .from("reports")
        .select(
          `
          *,
          patient:profiles!reports_patient_id_fkey(
            id, full_name, email, phone
          ),
          doctor:profiles!reports_doctor_id_fkey(
            id, full_name, email, specialization
          ),
          nurse:profiles!reports_nurse_id_fkey(
            id, full_name, email
          ),
          appointment:appointments!reports_appointment_id_fkey(
            id, appointment_date, appointment_time, appointment_type
          )
        `
        )
        .eq("id", report.id)
        .single();

      if (fetchError) {
        throw fetchError;
      }

      // Update the selected report with new data
      setSelectedReport(updatedReport);

      // Update the reports list
      setReports((prevReports) =>
        prevReports.map((r) => (r.id === report.id ? updatedReport : r))
      );

      // Show success message
      setSuccessMessage("Report marked as completed successfully!");
      setTimeout(() => setSuccessMessage(""), 3000); // Hide after 3 seconds
    } catch (error) {
      setError("Failed to complete report. Please try again.");
    } finally {
      setUpdating(false);
    }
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
            Error Loading Reports
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadReportsData}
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
          Medical Reports
        </h2>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Read reports before starting appointments
          </div>
          <button
            onClick={loadReportsData}
            className="px-3 py-1 text-sm bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg transition-colors"
            title="Refresh reports data"
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
            <span className="text-green-700 dark:text-green-200">
              {successMessage}
            </span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <span className="text-red-700 dark:text-red-200">{error}</span>
          </div>
        </div>
      )}

      {/* Reports Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Reports
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reports.length}
              </p>
            </div>
            <FileText className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                This Week
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  reports.filter((r) => {
                    const thisWeek = new Date();
                    thisWeek.setDate(thisWeek.getDate() - 7);
                    return new Date(r.created_at) >= thisWeek;
                  }).length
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
                Completed
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reports.filter((r) => r.status === "completed").length}
              </p>
            </div>
            <CheckCircle className="h-6 w-6 text-emerald-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pending Review
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reports.filter((r) => r.status === "pending").length}
              </p>
            </div>
            <Calendar className="h-6 w-6 text-orange-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {reports.map((report) => (
              <div
                key={report.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                onClick={() => handleViewReport(report)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {report.title || "Medical Report"}
                      </h3>
                      <span className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                        {report.type || "General"}
                      </span>
                      {report.nurse_id && (
                        <span className="text-sm text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 px-2 py-1 rounded">
                          Nurse Report
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      Patient: {report.patient?.full_name || "N/A"}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {report.diagnosis?.substring(0, 150) ||
                        report.findings?.substring(0, 150) ||
                        report.content?.substring(0, 150) ||
                        report.observations?.substring(0, 150) ||
                        "No details available"}
                      {report.diagnosis?.length > 150 ||
                      report.findings?.length > 150 ||
                      report.content?.length > 150 ||
                      report.observations?.length > 150
                        ? "..."
                        : ""}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(report.created_at)}
                      </div>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        {report.patient?.full_name || "Unknown Patient"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        report.status === "completed"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : report.status === "pending"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {report.status}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewReport(report);
                      }}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Report Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {reports.length === 0 && (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  No Reports Available
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Reports from nurses will appear here for you to review
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Report Details Modal */}
      {showReportDetails && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Report Details
              </h3>
              <button
                onClick={closeReportDetails}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Title
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.title}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Patient
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.patient?.full_name}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Doctor
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.doctor?.full_name || "Not assigned"}
                  </p>
                </div>
                {selectedReport.nurse_id && (
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Nurse
                    </h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      {selectedReport.nurse?.full_name || "Unknown Nurse"}
                    </p>
                  </div>
                )}
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Status
                  </h4>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      selectedReport.status === "completed"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : selectedReport.status === "pending"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    }`}
                  >
                    {selectedReport.status}
                  </span>
                </div>
              </div>

              {/* Content and Findings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Content
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.content || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Findings
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.findings || "Not specified"}
                  </p>
                </div>
              </div>

              {/* Nurse Observations */}
              {selectedReport.observations && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Nurse Observations
                  </h4>
                  <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 p-4 rounded-lg">
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {selectedReport.observations}
                    </p>
                  </div>
                </div>
              )}

              {/* Clinical Assessment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Symptoms
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.symptoms || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Diagnosis
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.diagnosis || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Medications
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.medications || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Allergies
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.allergies || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Lab Results
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.lab_results || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Imaging Findings
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.imaging_findings || "Not specified"}
                  </p>
                </div>
              </div>

              {/* Vitals */}
              {selectedReport.vitals && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Vital Signs
                  </h4>
                  <div className="bg-blue-50 dark:bg-gray-800 border border-blue-200 dark:border-gray-600 p-4 rounded-lg shadow-sm">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                      {selectedReport.vitals.heartRate && (
                        <div className="bg-white dark:bg-gray-700 p-3 rounded-md border border-gray-200 dark:border-gray-600">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            Heart Rate:
                          </span>{" "}
                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                            {selectedReport.vitals.heartRate} bpm
                          </span>
                        </div>
                      )}
                      {selectedReport.vitals.bloodPressure && (
                        <div className="bg-white dark:bg-gray-700 p-3 rounded-md border border-gray-200 dark:border-gray-600">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            Blood Pressure:
                          </span>{" "}
                          <span className="text-red-600 dark:text-red-400 font-medium">
                            {selectedReport.vitals.bloodPressure}
                          </span>
                        </div>
                      )}
                      {selectedReport.vitals.temperature && (
                        <div className="bg-white dark:bg-gray-700 p-3 rounded-md border border-gray-200 dark:border-gray-600">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            Temperature:
                          </span>{" "}
                          <span className="text-orange-600 dark:text-orange-400 font-medium">
                            {selectedReport.vitals.temperature}°C
                          </span>
                        </div>
                      )}
                      {selectedReport.vitals.respirationRate && (
                        <div className="bg-white dark:bg-gray-700 p-3 rounded-md border border-gray-200 dark:border-gray-600">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            Respiration Rate:
                          </span>{" "}
                          <span className="text-green-600 dark:text-green-400 font-medium">
                            {selectedReport.vitals.respirationRate}/min
                          </span>
                        </div>
                      )}
                      {selectedReport.vitals.oxygenSaturation && (
                        <div className="bg-white dark:bg-gray-700 p-3 rounded-md border border-gray-200 dark:border-gray-600">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            Oxygen Saturation:
                          </span>{" "}
                          <span className="text-purple-600 dark:text-purple-400 font-medium">
                            {selectedReport.vitals.oxygenSaturation}%
                          </span>
                        </div>
                      )}
                      {selectedReport.vitals.bloodGlucose && (
                        <div className="bg-white dark:bg-gray-700 p-3 rounded-md border border-gray-200 dark:border-gray-600">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            Blood Glucose:
                          </span>{" "}
                          <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                            {selectedReport.vitals.bloodGlucose} mg/dL
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Assessment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Pain Scale
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.pain_scale || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Mental Status
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.mental_status || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Mobility Level
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.mobility_level || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Wound Status
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.wound_status || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Devices
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.devices || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Follow-up Date
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.follow_up_date
                      ? formatDate(selectedReport.follow_up_date)
                      : "Not specified"}
                  </p>
                </div>
              </div>

              {/* Care Planning */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Care Goals
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedReport.care_goals || "Not specified"}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Emergency Contact Name
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.emergency_contact_name || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Emergency Contact Phone
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.emergency_contact_phone || "Not specified"}
                  </p>
                </div>
              </div>

              {/* Health Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Safety Risks
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.safety_risks || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Nutrition Status
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.nutrition_status || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Hydration Status
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.hydration_status || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Elimination
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.elimination || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Sleep Pattern
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.sleep_pattern || "Not specified"}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Education Provided
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.education_provided || "Not specified"}
                  </p>
                </div>
              </div>

              {/* Recommendations */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Recommendations
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedReport.recommendations || "Not specified"}
                </p>
              </div>

              {/* Consent */}
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  Consent Obtained
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedReport.consent_obtained ? "Yes" : "No"}
                </p>
              </div>

              {/* Appointment Information */}
              {selectedReport.appointment_id && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Related Appointment
                    </h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      {selectedReport.appointment?.appointment_date
                        ? formatDate(
                            selectedReport.appointment.appointment_date
                          )
                        : "Date not specified"}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Appointment Type
                    </h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      {selectedReport.appointment?.appointment_type ||
                        "Not specified"}
                    </p>
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Created
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {formatDate(selectedReport.created_at)}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Last Updated
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.updated_at
                      ? formatDate(selectedReport.updated_at)
                      : "Not updated"}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                {selectedReport.status !== "completed" && (
                  <button
                    onClick={() => handleCompleteReport(selectedReport)}
                    disabled={updating}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors flex items-center"
                  >
                    {updating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Completing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Mark as Completed
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={closeReportDetails}
                  className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg"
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

export default Reports;
