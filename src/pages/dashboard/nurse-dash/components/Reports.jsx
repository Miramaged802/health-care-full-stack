import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { nurseService } from "../../../../lib/nurseService.js";

import CreateNurseReportForm from "../../../../components/forms/nurses/CreateNurseReportForm.jsx";
import EditNurseReportForm from "../../../../components/forms/nurses/EditNurseReportForm.jsx";
import {
  FileText,
  Calendar,
  CheckCircle,
  Clock,
  Plus,
  Eye,
  Edit,
  Trash2,
  User,
  X,
} from "lucide-react";

const Reports = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCreateReport, setShowCreateReport] = useState(false);
  const [showEditReport, setShowEditReport] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadReports();
    }
  }, [user]);

  const loadReports = async () => {
    setLoading(true);
    setError(null);

    try {
      const reportsData = await nurseService.getNurseReports(user.id);
      setReports(reportsData || []);
    } catch (error) {
      setError("Failed to load reports");
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const handleReportSuccess = async (report) => {
    await loadReports();
    setShowCreateReport(false);
  };

  const handleEditReportClick = (report) => {
    setSelectedReport(report);
    setShowEditReport(true);
  };

  const handleEditReport = async (reportId, updates) => {
    try {
      await dbService.updateNurseReport(reportId, updates);
      loadReports();
      setSelectedReport(null);
      setShowEditReport(false);
    } catch (error) {
      setError("Failed to update report");
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (window.confirm("Are you sure you want to delete this report?")) {
      try {
        await dbService.deleteNurseReport(reportId, user.id);
        loadReports();
        setSelectedReport(null);
      } catch (error) {
        setError("Failed to delete report");
      }
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getFullName = (patient) => {
    if (!patient) return "Unknown Patient";

    // Check for full_name first (most reliable)
    if (patient.full_name && patient.full_name.trim())
      return patient.full_name.trim();

    // Fallback to name if full_name doesn't exist
    if (patient.name && patient.name.trim()) return patient.name.trim();

    // Fallback to first_name + last_name combination
    if (patient.first_name && patient.last_name) {
      const fullName = `${patient.first_name} ${patient.last_name}`.trim();
      if (fullName) return fullName;
    }

    // Check for individual name fields
    if (patient.first_name && patient.first_name.trim())
      return patient.first_name.trim();
    if (patient.last_name && patient.last_name.trim())
      return patient.last_name.trim();

    return "Unknown Patient";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            My Reports
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Create and manage nursing reports for your patients
          </p>
        </div>
        <button
          onClick={() => setShowCreateReport(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Report
        </button>
      </div>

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
                Follow-ups Due
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  reports.filter(
                    (r) =>
                      r.follow_up_date &&
                      new Date(r.follow_up_date) <= new Date()
                  ).length
                }
              </p>
            </div>
            <Clock className="h-6 w-6 text-orange-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {reports.map((report) => (
              <div
                key={report.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {report.title}
                      </h3>
                      <span className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                        {report.type || "General"}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      Patient: {getFullName(report.patient)}
                    </p>
                    {report.appointment && (
                      <p className="text-sm text-blue-600 dark:text-blue-400 mb-2">
                        📅 Appointment:{" "}
                        {new Date(
                          report.appointment.appointment_date
                        ).toLocaleDateString()}{" "}
                        at {report.appointment.appointment_time} (
                        {report.appointment.appointment_type})
                      </p>
                    )}
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {(report.content || "").substring(0, 150)}
                      {(report.content || "").length > 150 ? "..." : ""}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(report.created_at)}
                      </div>
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        Condition: {report.findings || "Not specified"}
                      </div>
                      {report.follow_up_date && (
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          Follow-up: {formatDate(report.follow_up_date)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        report.status === "completed"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : report.status === "reviewed"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      }`}
                    >
                      {report.status}
                    </span>
                    <button
                      onClick={() => setSelectedReport(report)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Report Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleEditReportClick(report)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      title="Edit Report"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteReport(report.id)}
                      className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                      title="Delete Report"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {reports.length === 0 && (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  No Reports Created Yet
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Create detailed nursing reports for your patients
                </p>
                <button
                  onClick={() => setShowCreateReport(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center mx-auto"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Create your first report
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Form Modals */}
      <CreateNurseReportForm
        isOpen={showCreateReport}
        onClose={() => setShowCreateReport(false)}
        onSuccess={handleReportSuccess}
        nurseId={user?.id}
      />

      <EditNurseReportForm
        isOpen={showEditReport}
        onClose={() => {
          setShowEditReport(false);
        }}
        onSuccess={(updatedReport) => {
          handleReportSuccess(updatedReport);
          setShowEditReport(false);
          setSelectedReport(updatedReport);
        }}
        report={selectedReport}
        nurseId={user?.id}
      />

      {/* Report Detail Modal */}
      {selectedReport && !showEditReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Report Details
              </h3>
              <button
                onClick={() => setSelectedReport(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="h-6 w-6" />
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
                    {getFullName(selectedReport.patient)}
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
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Status
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.status}
                  </p>
                </div>
                {selectedReport.appointment && (
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Related Appointment
                    </h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      {new Date(
                        selectedReport.appointment.appointment_date
                      ).toLocaleDateString()}{" "}
                      at {selectedReport.appointment.appointment_time} (
                      {selectedReport.appointment.appointment_type})
                    </p>
                  </div>
                )}
              </div>

              {/* Content and Findings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Content
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedReport.content}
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

              {/* Additional Information */}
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
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowEditReport(true);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
              >
                Edit Report
              </button>
              <button
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
