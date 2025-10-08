import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { nurseService } from "../../../../lib/nurseService.js";
import {
  Users,
  Activity,
  CheckCircle,
  Clock,
  Plus,
  Search,
  Eye,
  Navigation,
  Trash2,
  Mail,
  Phone,
  Calendar,
  MapPin,
} from "lucide-react";

const Patients = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadNurseData();
    }
  }, [user]);

  const loadNurseData = async () => {
    setLoading(true);
    setError(null);

    try {
      if (!user?.id) {
        throw new Error("User not authenticated");
      }

      const dashboardData = await nurseService.getNurseDashboardData(user.id);

      // Set care requests (nurse_requests)
      setRequests(dashboardData.careRequests || []);

      // Handle patient assignments with proper fallback
      if (dashboardData.patients && dashboardData.patients.length > 0) {
        const uniquePatientsMap = new Map();
        dashboardData.patients.forEach((assignment) => {
          const patientId = assignment.patient?.id || assignment.patient_id;
          if (!uniquePatientsMap.has(patientId)) {
            uniquePatientsMap.set(patientId, {
              id: patientId,
              patient_id: patientId,
              ...assignment.patient,
              lastVisit: assignment.assigned_date,
              requestType: assignment.assignment_type,
              status: assignment.status,
              assignmentType: assignment.assignment_type,
              assignmentId: assignment.id,
            });
          }
        });
        setPatients(Array.from(uniquePatientsMap.values()));
      } else if (
        dashboardData.careRequests &&
        dashboardData.careRequests.length > 0
      ) {
        const uniquePatientsMap = new Map();
        dashboardData.careRequests.forEach((request) => {
          if (request.patient && !uniquePatientsMap.has(request.patient_id)) {
            uniquePatientsMap.set(request.patient_id, {
              id: request.patient_id,
              patient_id: request.patient_id,
              ...request.patient,
              lastVisit: request.requested_date,
              requestType: request.request_type,
              status: request.status,
            });
          }
        });
        setPatients(Array.from(uniquePatientsMap.values()));
      } else {
        setPatients([]);
      }
    } catch (error) {
      setError(error.message || "Failed to load patient data");
      setPatients([]);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePatient = async (patientId) => {
    if (
      window.confirm(
        "Are you sure you want to remove this patient from your care list?"
      )
    ) {
      try {
        const request = requests.find(
          (r) => r.patient_id === patientId && r.assigned_nurse_id === user?.id
        );
        if (request) {
          await dbService.updateNurseRequest(request.id, {
            status: "pending",
            assigned_nurse_id: null,
            updated_at: new Date().toISOString(),
          });
          loadNurseData();
        }
      } catch (error) {
        setError("Failed to remove patient");
      }
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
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
            My Patients
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Patients assigned to you from accepted care requests
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => (window.location.href = "/nurse-dashboard/requests")}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center text-sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Accept New Requests
          </button>
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search patients..."
              className="pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Patients
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {patients.length}
              </p>
            </div>
            <Users className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Active Care
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  patients.filter(
                    (p) => p.status === "in_progress" || p.status === "accepted"
                  ).length
                }
              </p>
            </div>
            <Activity className="h-6 w-6 text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Completed
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {patients.filter((p) => p.status === "completed").length}
              </p>
            </div>
            <CheckCircle className="h-6 w-6 text-emerald-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pending Requests
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {requests.filter((r) => r.status === "pending").length}
              </p>
            </div>
            <Clock className="h-6 w-6 text-orange-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {patients.map((patient) => (
              <div
                key={patient.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {patient.full_name}
                      </h3>
                      <span className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                        {patient.requestType}
                      </span>
                      {patient.assignmentId && (
                        <span className="text-xs text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded">
                          Assigned to you
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 mr-1" />
                        {patient.email}
                      </div>
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-1" />
                        {patient.phone}
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400 mt-1">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        Assigned: {formatDate(patient.lastVisit)}
                      </div>
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-1" />
                        Home care
                      </div>
                    </div>
                    {requests.find(
                      (r) =>
                        r.patient_id === patient.id &&
                        r.assigned_nurse_id === user?.id
                    ) && (
                      <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-sm">
                        <p className="text-blue-800 dark:text-blue-200">
                          <span className="font-medium">Current Request:</span>{" "}
                          {
                            requests.find(
                              (r) =>
                                r.patient_id === patient.id &&
                                r.assigned_nurse_id === user?.id
                            )?.description
                          }
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        patient.status === "completed"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : patient.status === "in_progress"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : patient.status === "accepted"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      }`}
                    >
                      {patient.status.replace("_", " ")}
                    </span>
                    <button
                      onClick={() => handleDeletePatient(patient.id)}
                      className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                      title="Remove Patient"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {patients.length === 0 && (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  No Patients Assigned Yet
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Accept care requests to start building your patient list
                </p>
                <button
                  onClick={() =>
                    (window.location.href = "/nurse-dashboard/requests")
                  }
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center mx-auto"
                >
                  <Activity className="h-4 w-4 mr-2" />
                  View Care Requests
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Patients;
