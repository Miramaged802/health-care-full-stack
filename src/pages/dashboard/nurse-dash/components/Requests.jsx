import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { nurseService } from "../../../../lib/nurseService.js";

import {
  Activity,
  Clock,
  CheckCircle,
  Heart,
  Users,
  Filter,
  Eye,
  Trash2,
  Calendar,
  MapPin,
  User,
  Mail,
  Phone,
} from "lucide-react";

const Requests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [acceptingRequest, setAcceptingRequest] = useState(null);
  const [completingRequest, setCompletingRequest] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadNurseData();
    }
  }, [user]);

  const loadNurseData = async () => {
    setLoading(true);
    setError(null);

    try {
      const dashboardData = await nurseService.getNurseDashboardData(user.id);
      setRequests(dashboardData.careRequests || []);

      // Handle patient assignments with improved data mapping
      if (dashboardData.patients && dashboardData.patients.length > 0) {
        const uniquePatientsMap = new Map();
        dashboardData.patients.forEach((assignment) => {
          const patientId = assignment.patient?.id || assignment.patient_id;
          if (!uniquePatientsMap.has(patientId)) {
            uniquePatientsMap.set(patientId, {
              id: patientId,
              patient_id: patientId,
              ...assignment.patient,
              full_name:
                assignment.patient?.full_name ||
                assignment.patient?.name ||
                `${assignment.patient?.first_name || ""} ${
                  assignment.patient?.last_name || ""
                }`.trim(),
              lastVisit: assignment.assigned_date,
              requestType: assignment.assignment_type,
              status: assignment.status,
              assignmentType: assignment.assignment_type,
              assignmentId: assignment.id,
            });
          }
        });
        setPatients(Array.from(uniquePatientsMap.values()));
      } else {
        setPatients([]);
      }
    } catch (error) {
      setError(error.message || "Failed to load request data");
      setRequests([]);
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptRequest = async (requestId) => {
    setAcceptingRequest(requestId);
    setError(null);

    try {
      const { data, error } = await dbService.updateNurseRequest(requestId, {
        status: "accepted",
        assigned_nurse_id: user?.id,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        throw new Error(error.message || "Failed to accept request");
      }

      await loadNurseData();

      // Notification service removed

      setError(
        "✅ Request accepted successfully! The patient has been added to your patient list. You can now mark this request as completed when the care service is finished."
      );
      setTimeout(() => setError(null), 10000);
    } catch (error) {
      setError(error.message || "Failed to accept request. Please try again.");
      setTimeout(() => setError(null), 5000);
    } finally {
      setAcceptingRequest(null);
    }
  };

  const handleDeleteRequest = async (requestId) => {
    if (window.confirm("Are you sure you want to delete this request?")) {
      try {
        await dbService.deleteNurseRequest(requestId);
        loadNurseData();
      } catch (error) {
        setError("Failed to delete request");
      }
    }
  };

  const handleCompleteRequest = async (requestId) => {
    setCompletingRequest(requestId);
    setError(null);

    try {
      const { data, error } = await dbService.updateNurseRequest(requestId, {
        status: "completed",
        updated_at: new Date().toISOString(),
      });

      if (error) {
        throw new Error(error.message || "Failed to complete request");
      }

      await loadNurseData();

      // Notification service removed

      setError(
        "✅ Request completed successfully! The care service has been marked as finished."
      );
      setTimeout(() => setError(null), 10000);
    } catch (error) {
      setError(
        error.message || "Failed to complete request. Please try again."
      );
      setTimeout(() => setError(null), 5000);
    } finally {
      setCompletingRequest(null);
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

  const getFullName = (patient, patientId = null) => {
    if (!patient) {
      // Try to find patient in the patients array if we have a patientId
      if (patientId && patients.length > 0) {
        const foundPatient = patients.find(
          (p) => p.patient_id === patientId || p.id === patientId
        );
        if (foundPatient) {
          return getFullName(foundPatient);
        }
      }
      return "Unknown Patient";
    }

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
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        <p className="text-gray-600 dark:text-gray-400">
          Loading care requests...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error/Success Messages */}
      {error && (
        <div
          className={`p-4 rounded-lg border ${
            error.includes("✅")
              ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700 text-green-800 dark:text-green-200"
              : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700 text-red-800 dark:text-red-200"
          }`}
        >
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Care Requests
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Accept requests to add patients to your care list
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => (window.location.href = "/nurse-dashboard/patients")}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center text-sm"
          >
            <Users className="h-4 w-4 mr-2" />
            View My Patients ({patients.length})
          </button>
          <button className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg flex items-center">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </button>
        </div>
      </div>

      {/* Request Status Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Requests
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {requests.length}
              </p>
            </div>
            <Activity className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pending
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {requests.filter((r) => r.status === "pending").length}
              </p>
            </div>
            <Clock className="h-6 w-6 text-orange-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                My Accepted
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  requests.filter(
                    (r) =>
                      r.status === "accepted" &&
                      r.assigned_nurse_id === user?.id
                  ).length
                }
              </p>
            </div>
            <CheckCircle className="h-6 w-6 text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Completed
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  requests.filter(
                    (r) =>
                      r.status === "completed" &&
                      r.assigned_nurse_id === user?.id
                  ).length
                }
              </p>
            </div>
            <CheckCircle className="h-6 w-6 text-green-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {requests.map((request) => {
              return (
                <div
                  key={request.id}
                  className={`border rounded-lg p-4 transition-colors ${
                    request.status === "pending"
                      ? "border-orange-200 dark:border-orange-700 bg-orange-50/50 dark:bg-orange-900/10"
                      : request.assigned_nurse_id === user?.id
                      ? "border-green-200 dark:border-green-700 bg-green-50/50 dark:bg-green-900/10"
                      : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="flex items-center space-x-2">
                          <User className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {getFullName(request.patient, request.patient_id)}
                          </h3>
                        </div>
                        <span className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                          {request.request_type}
                        </span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            request.priority === "urgent"
                              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                              : request.priority === "high"
                              ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                          }`}
                        >
                          {request.priority}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {request.description}
                      </p>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {formatDate(request.requested_date)}
                        </div>
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          {formatTime(request.requested_time)} (
                          {request.duration_hours}h)
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {request.address}
                        </div>
                      </div>

                      {/* Additional Patient Information */}
                      {request.patient && (
                        <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400 mt-2">
                          {request.patient.email && (
                            <div className="flex items-center">
                              <Mail className="h-4 w-4 mr-1" />
                              {request.patient.email}
                            </div>
                          )}
                          {request.patient.phone && (
                            <div className="flex items-center">
                              <Phone className="h-4 w-4 mr-1" />
                              {request.patient.phone}
                            </div>
                          )}
                        </div>
                      )}
                      {request.services && request.services.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {request.services.map((service, index) => (
                            <span
                              key={index}
                              className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded"
                            >
                              {service}
                            </span>
                          ))}
                        </div>
                      )}

                      {request.status === "accepted" &&
                        request.assigned_nurse_id === user?.id && (
                          <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 rounded text-sm">
                            <p className="text-green-800 dark:text-green-200">
                              <span className="font-medium">
                                ✓ Patient added to your care list.
                              </span>
                            </p>
                          </div>
                        )}
                    </div>
                    <div className="flex items-center space-x-2">
                      {request.status === "completed" ? (
                        <>
                          <div className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-xs rounded-full flex items-center">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Completed
                          </div>
                          <button
                            onClick={() => handleDeleteRequest(request.id)}
                            className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                            title="Delete Request"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              request.status === "accepted"
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                : request.status === "in_progress"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                : request.status === "confirmed"
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            }`}
                          >
                            {request.status.replace("_", " ")}
                          </span>

                          {request.status === "pending" && (
                            <button
                              onClick={() => handleAcceptRequest(request.id)}
                              disabled={acceptingRequest === request.id}
                              className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-xs rounded-full flex items-center transition-colors min-w-[70px] justify-center"
                              title="Accept Request & Add to My Patients"
                            >
                              {acceptingRequest === request.id ? (
                                <>
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                                  <span>Processing...</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Accept
                                </>
                              )}
                            </button>
                          )}

                          {request.status === "accepted" &&
                            request.assigned_nurse_id === user?.id && (
                              <button
                                onClick={() =>
                                  handleCompleteRequest(request.id)
                                }
                                disabled={completingRequest === request.id}
                                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs rounded-full flex items-center transition-colors min-w-[80px] justify-center"
                                title="Mark as Completed"
                              >
                                {completingRequest === request.id ? (
                                  <>
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                                    <span>Processing...</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Complete
                                  </>
                                )}
                              </button>
                            )}

                          <button
                            onClick={() => handleDeleteRequest(request.id)}
                            className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                            title="Delete Request"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {requests.length === 0 && (
              <div className="text-center py-12">
                <Activity className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
                  No Care Requests Available
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4 max-w-md mx-auto">
                  New care requests will appear here when patients submit them.
                  You can also check back later for new opportunities.
                </p>
                <div className="text-sm text-gray-400 dark:text-gray-500">
                  <p>• Monitor this page regularly for new requests</p>
                  <p>• Accept requests to build your patient list</p>
                  <p>• Complete services to maintain your reputation</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Requests;
