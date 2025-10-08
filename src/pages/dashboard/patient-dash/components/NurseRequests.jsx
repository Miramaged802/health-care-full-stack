import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import NurseRequestForm from "../../../../components/forms/patients/NurseRequestForm.jsx";
import {
  Heart,
  Plus,
  Eye,
  Calendar,
  Clock,
  MapPin,
  DollarSign,
} from "lucide-react";

const NurseRequests = () => {
  const { user } = useAuth();
  const [nurseRequests, setNurseRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showNurseRequestForm, setShowNurseRequestForm] = useState(false);
  const [showNurseRequestDetails, setShowNurseRequestDetails] = useState(false);
  const [selectedNurseRequest, setSelectedNurseRequest] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadNurseRequests();
    }
  }, [user]);

  const loadNurseRequests = async () => {
    setLoading(true);
    try {
      const requestsData = await dbService.getNurseRequests(user.id, "patient");
      setNurseRequests(requestsData || []);
    } catch (error) {
      console.error("Failed to load nurse requests:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSuccess = (data) => {
    console.log("Nurse request created successfully:", data);
    loadNurseRequests();
    setShowNurseRequestForm(false);
  };

  const openNurseRequestForm = () => {
    setShowNurseRequestForm(true);
  };

  const closeNurseRequestForm = () => {
    setShowNurseRequestForm(false);
  };

  const handleViewNurseRequest = (request) => {
    setSelectedNurseRequest(request);
    setShowNurseRequestDetails(true);
  };

  const closeNurseRequestDetails = () => {
    setShowNurseRequestDetails(false);
    setSelectedNurseRequest(null);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Nurse Requests
        </h2>
        <button
          onClick={openNurseRequestForm}
          className="bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Request Nurse
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {nurseRequests.map((request) => (
              <div
                key={request.id}
                className={`border rounded-lg p-4 transition-all duration-200 ${
                  request.status === "pending"
                    ? "border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/10"
                    : request.status === "confirmed"
                    ? "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/10"
                    : request.status === "in_progress"
                    ? "border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/10"
                    : request.status === "completed"
                    ? "border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/10"
                    : "border-gray-200 dark:border-gray-700"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {request.request_type}
                      </h3>
                      <span className="text-sm text-pink-600 dark:text-pink-400">
                        {request.nurse?.full_name || "Unassigned"}
                      </span>
                      {request.priority === "urgent" && (
                        <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 text-xs font-medium rounded-full">
                          Urgent
                        </span>
                      )}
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
                        {request.address?.slice(0, 50)}...
                      </div>
                      {request.estimated_cost && (
                        <div className="flex items-center">
                          <DollarSign className="h-4 w-4 mr-1" />$
                          {request.estimated_cost}
                        </div>
                      )}
                    </div>
                    {request.services && request.services.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-gray-500 dark:text-gray-500 mb-1">
                          Services:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {request.services.map((service, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs rounded-full"
                            >
                              {service}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        request.status === "pending"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : request.status === "confirmed"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : request.status === "in_progress"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : request.status === "completed"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {request.status}
                    </span>

                    <button
                      onClick={() => handleViewNurseRequest(request)}
                      className="text-pink-600 hover:text-pink-800 dark:text-pink-400 dark:hover:text-pink-300"
                      title="View Nurse Request Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {nurseRequests.length === 0 && (
              <div className="text-center py-8">
                <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No nurse requests yet
                </p>
                <button
                  onClick={openNurseRequestForm}
                  className="mt-4 bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg flex items-center mx-auto"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Request Your First Nurse
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Nurse Request Form Modal */}
      {showNurseRequestForm && (
        <NurseRequestForm
          onClose={closeNurseRequestForm}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* Nurse Request Details Modal */}
      {showNurseRequestDetails && selectedNurseRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Nurse Request Details
                </h3>
                <button
                  onClick={closeNurseRequestDetails}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    {selectedNurseRequest.request_type}
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Nurse:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {selectedNurseRequest.nurse?.full_name || "Unassigned"}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Status:
                      </span>
                      <span
                        className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                          selectedNurseRequest.status === "completed"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : selectedNurseRequest.status === "in_progress"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : selectedNurseRequest.status === "confirmed"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : selectedNurseRequest.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {selectedNurseRequest.status}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Date:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {formatDate(selectedNurseRequest.requested_date)}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Time:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {formatTime(selectedNurseRequest.requested_time)} (
                        {selectedNurseRequest.duration_hours}h)
                      </span>
                    </div>
                    {selectedNurseRequest.priority === "urgent" && (
                      <div>
                        <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 text-xs font-medium rounded-full">
                          Urgent
                        </span>
                      </div>
                    )}
                    {selectedNurseRequest.estimated_cost && (
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Cost:
                        </span>
                        <span className="ml-2 text-gray-600 dark:text-gray-400">
                          ${selectedNurseRequest.estimated_cost}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h5 className="font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description:
                  </h5>
                  <p className="text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    {selectedNurseRequest.description}
                  </p>
                </div>

                {selectedNurseRequest.address && (
                  <div>
                    <h5 className="font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Address:
                    </h5>
                    <p className="text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                      {selectedNurseRequest.address}
                    </p>
                  </div>
                )}

                {selectedNurseRequest.services &&
                  selectedNurseRequest.services.length > 0 && (
                    <div>
                      <h5 className="font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Services:
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {selectedNurseRequest.services.map((service, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs rounded-full"
                          >
                            {service}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700 mt-6">
                <button
                  onClick={closeNurseRequestDetails}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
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

export default NurseRequests;
