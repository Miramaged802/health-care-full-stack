import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { doctorService } from "../../../../lib/doctorService.js";
import AddAppointmentForm from "../../../../components/forms/doctors/AddAppointmentForm.jsx";
import EditAppointmentForm from "../../../../components/forms/doctors/EditAppointmentForm.jsx";
import MedicalNoteForm from "../../../../components/forms/doctors/MedicalNoteForm.jsx";
import {
  Calendar,
  Plus,
  Edit,
  Eye,
  FileText,
  CheckCircle,
  AlertCircle,
  XCircle,
  Clock,
  User,
} from "lucide-react";

const Appointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [showAddAppointment, setShowAddAppointment] = useState(false);
  const [showEditAppointment, setShowEditAppointment] = useState(false);
  const [selectedAppointmentForEdit, setSelectedAppointmentForEdit] =
    useState(null);
  const [showAppointmentDetails, setShowAppointmentDetails] = useState(false);
  const [selectedAppointmentForView, setSelectedAppointmentForView] =
    useState(null);
  const [showMedicalNoteForm, setShowMedicalNoteForm] = useState(false);
  const [selectedAppointmentForNote, setSelectedAppointmentForNote] =
    useState(null);

  useEffect(() => {
    if (user?.id) {
      loadAppointmentsData();
    }
  }, [user]);

  const loadAppointmentsData = async () => {
    setLoading(true);
    setError(null);
    try {
      const dashboardData = await doctorService.getDoctorDashboardData(user.id);
      setAppointments(dashboardData.appointments || []);
      setReports(dashboardData.reports || []);
    } catch (error) {
      console.error("Error loading appointments data:", error);
      setError("Failed to load appointments data");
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

  // Helper function to check if an appointment has a pending report
  const hasPendingReport = (appointment) => {
    return reports.find(
      (report) =>
        report.patient_id === appointment.patient_id &&
        report.status !== "completed"
    );
  };

  const handleEditAppointment = (appointment) => {
    // Check if there's a related report that needs to be read first
    const relatedReport = hasPendingReport(appointment);

    if (relatedReport) {
      // Show alert that report must be read first
      alert(
        "Please read and complete the related report before editing this appointment."
      );
      return;
    }

    setSelectedAppointmentForEdit(appointment);
    setShowEditAppointment(true);
  };

  const handleEditAppointmentSuccess = (updatedAppointment) => {
    // Refresh appointments
    loadAppointmentsData();
    setShowEditAppointment(false);
    setSelectedAppointmentForEdit(null);
  };

  const handleViewAppointment = (appointment) => {
    setSelectedAppointmentForView(appointment);
    setShowAppointmentDetails(true);
  };

  const closeAppointmentDetails = () => {
    setShowAppointmentDetails(false);
    setSelectedAppointmentForView(null);
  };

  const handleAddMedicalNote = (appointment) => {
    setSelectedAppointmentForNote(appointment);
    setShowMedicalNoteForm(true);
  };

  const handleMedicalNoteSuccess = (newNote) => {
    // Refresh medical notes and appointments
    loadAppointmentsData();
    setShowMedicalNoteForm(false);
    setSelectedAppointmentForNote(null);
  };

  const handleAppointmentSuccess = (newAppointment) => {
    setAppointments((prev) => [newAppointment, ...prev]);
    loadAppointmentsData(); // Refresh data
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
            Error Loading Appointments
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadAppointmentsData}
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
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            My Appointments
          </h2>
        </div>
        <button
          onClick={() => setShowAddAppointment(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Appointment
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {appointments.map((appointment) => (
              <div
                key={appointment.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {appointment.patient?.full_name}
                      </h3>
                      <span className="text-sm text-blue-600 dark:text-blue-400">
                        {appointment.appointment_type}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(appointment.appointment_date)}
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {formatTime(appointment.appointment_time)} (
                        {appointment.duration_minutes}min)
                      </div>
                      {appointment.nurse && (
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          Nurse: {appointment.nurse.full_name}
                        </div>
                      )}
                    </div>
                    {appointment.notes && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        Notes: {appointment.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    {/* Check if there's a pending report for this patient */}
                    {hasPendingReport(appointment) && (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                        Report Pending
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        appointment.status === "confirmed"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : appointment.status === "pending"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : appointment.status === "completed"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : appointment.status === "in_progress"
                          ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                          : appointment.status === "cancelled"
                          ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          : appointment.status === "no_show"
                          ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                          : appointment.status === "rescheduled"
                          ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {appointment.status.replace("_", " ")}
                    </span>
                    <button
                      onClick={() => handleViewAppointment(appointment)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Appointment Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleEditAppointment(appointment)}
                      className={`${
                        hasPendingReport(appointment)
                          ? "text-gray-300 cursor-not-allowed"
                          : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      }`}
                      title={
                        hasPendingReport(appointment)
                          ? "Read report first before editing appointment"
                          : "Edit Appointment"
                      }
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    {appointment.status === "completed" && (
                      <button
                        onClick={() => handleAddMedicalNote(appointment)}
                        className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                        title="Add Medical Note"
                      >
                        <FileText className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {appointments.length === 0 && (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No appointments scheduled
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Form Modals */}
      <AddAppointmentForm
        isOpen={showAddAppointment}
        onClose={() => setShowAddAppointment(false)}
        onSuccess={handleAppointmentSuccess}
        doctorId={user?.id}
      />

      <EditAppointmentForm
        isOpen={showEditAppointment}
        onClose={() => {
          setShowEditAppointment(false);
          setSelectedAppointmentForEdit(null);
        }}
        onSuccess={handleEditAppointmentSuccess}
        appointment={selectedAppointmentForEdit}
      />

      <MedicalNoteForm
        isOpen={showMedicalNoteForm}
        onClose={() => {
          setShowMedicalNoteForm(false);
          setSelectedAppointmentForNote(null);
        }}
        onSuccess={handleMedicalNoteSuccess}
        appointment={selectedAppointmentForNote}
        patient={selectedAppointmentForNote?.patient}
        doctorId={user?.id}
      />

      {/* Appointment Details Modal */}
      {showAppointmentDetails && selectedAppointmentForView && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Appointment Details
              </h3>
              <button
                onClick={closeAppointmentDetails}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-6">
              {/* Patient Information */}
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                  Patient Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center">
                    <span className="text-gray-600 dark:text-gray-400">
                      <strong>Name:</strong>{" "}
                      {selectedAppointmentForView.patient?.full_name || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-gray-600 dark:text-gray-400">
                      <strong>Email:</strong>{" "}
                      {selectedAppointmentForView.patient?.email || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-gray-600 dark:text-gray-400">
                      <strong>Phone:</strong>{" "}
                      {selectedAppointmentForView.patient?.phone || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Appointment Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Appointment Date
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {formatDate(selectedAppointmentForView.appointment_date)}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Start Time
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedAppointmentForView.start_time}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    End Time
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedAppointmentForView.end_time}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Status
                  </h4>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      selectedAppointmentForView.status === "confirmed"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : selectedAppointmentForView.status === "pending"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : selectedAppointmentForView.status === "completed"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                        : selectedAppointmentForView.status === "in_progress"
                        ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                        : selectedAppointmentForView.status === "cancelled"
                        ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        : selectedAppointmentForView.status === "no_show"
                        ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                        : selectedAppointmentForView.status === "rescheduled"
                        ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    }`}
                  >
                    {selectedAppointmentForView.status.replace("_", " ")}
                  </span>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Created Date
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {formatDate(selectedAppointmentForView.created_at)}
                  </p>
                </div>
                {selectedAppointmentForView.nurse && (
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Assigned Nurse
                    </h4>
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                      <p className="text-gray-700 dark:text-gray-300">
                        <strong>
                          {selectedAppointmentForView.nurse.full_name}
                        </strong>
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {selectedAppointmentForView.nurse.email}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Notes */}
              {selectedAppointmentForView.notes && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Notes
                  </h4>
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <p className="text-gray-700 dark:text-gray-300">
                      {selectedAppointmentForView.notes}
                    </p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => {
                    closeAppointmentDetails();
                    handleEditAppointment(selectedAppointmentForView);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Appointment
                </button>
                {(selectedAppointmentForView.status === "confirmed" ||
                  selectedAppointmentForView.status === "completed") && (
                  <button
                    onClick={() => {
                      closeAppointmentDetails();
                      handleAddMedicalNote(selectedAppointmentForView);
                    }}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Add Medical Note
                  </button>
                )}
                <button
                  onClick={closeAppointmentDetails}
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

export default Appointments;
