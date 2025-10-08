import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  Clock,
  Users,
  Calendar,
  Activity,
  Building,
  MapPin,
  Eye,
} from "lucide-react";

const NurseShifts = () => {
  const { user } = useAuth();
  const [shiftRequests, setShiftRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadShiftRequests();
    }
  }, [user]);

  const loadShiftRequests = async () => {
    setLoading(true);
    try {
      const shiftsData = await dbService.getShiftRequests(user?.id, "admin");
      setShiftRequests(shiftsData || []);
    } catch (error) {
      console.error("Error loading shift requests:", error);
      setActionMessage("Error loading shift requests. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleShiftRequestStatusUpdate = async (shiftId, newStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      // Find the shift to check if it's in the past
      const shift = shiftRequests.find((s) => s.id === shiftId);
      if (!shift) {
        throw new Error("Shift request not found");
      }

      // Check if the shift date is in the past
      const shiftDate = new Date(shift.shift_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time to start of day for comparison

      if (shiftDate < today) {
        // For past shifts, only allow certain status changes
        const allowedPastStatuses = ["completed", "cancelled"];
        if (!allowedPastStatuses.includes(newStatus)) {
          setActionMessage(
            `Cannot change status to "${newStatus}" for past shifts. Only "completed" or "cancelled" are allowed for shifts that have already occurred.`
          );
          return;
        }
      }

      const updateData = { status: newStatus };

      // Add approval/rejection metadata based on status
      if (newStatus === "approved") {
        updateData.approved_at = new Date().toISOString();
        updateData.approved_by = user?.id;
      } else if (newStatus === "rejected") {
        updateData.rejected_at = new Date().toISOString();
        updateData.rejected_by = user?.id;
      }

      await dbService.updateShiftRequest(shiftId, updateData);

      // Update local state
      setShiftRequests((prev) =>
        prev.map((shift) =>
          shift.id === shiftId ? { ...shift, ...updateData } : shift
        )
      );

      setActionMessage(`Shift request status updated to ${newStatus}!`);
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      console.error("Error updating shift request status:", error);
      let errorMessage =
        "Failed to update shift request status. Please try again.";

      if (
        error.code === "23514" &&
        error.message.includes("check_future_shift")
      ) {
        errorMessage =
          "Cannot update shift requests for past dates. The shift date must be today or in the future.";
      } else if (error.message) {
        errorMessage = error.message;
      } else if (error.code === "PGRST116") {
        errorMessage =
          "Shift request not found or access denied. This might be due to RLS policies.";
      } else if (error.code === "PGRST204") {
        errorMessage = "Database schema error. Please contact support.";
      } else if (error.code) {
        errorMessage = `Database error (${error.code}): ${
          error.message || "Unknown error"
        }`;
      }

      setActionMessage(`Error: ${errorMessage}`);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const handleViewShift = (shift) => {
    setSelectedShift(shift);
    setShowViewModal(true);
  };

  const closeViewModal = () => {
    setShowViewModal(false);
    setSelectedShift(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Nurse Shift Requests
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          Manage nurse shift requests and approvals
        </div>
      </div>

      {actionMessage && (
        <div
          className={`p-4 rounded-lg ${
            actionMessage.includes("Error") || actionMessage.includes("Failed")
              ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
              : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
          }`}
        >
          {actionMessage}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {shiftRequests.map((shift) => (
              <div
                key={shift.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {shift.nurse?.full_name || "Unknown Nurse"}
                      </h3>
                      {new Date(shift.shift_date) <
                        new Date().setHours(0, 0, 0, 0) && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400">
                          Past Shift
                        </span>
                      )}
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          shift.status === "approved"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : shift.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : shift.status === "rejected"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : shift.status === "cancelled"
                            ? "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                            : shift.status === "completed"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {shift.status}
                      </span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          shift.priority === "urgent"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : shift.priority === "high"
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                            : shift.priority === "normal"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {shift.priority}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(shift.shift_date)}
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {shift.start_time} - {shift.end_time}
                      </div>
                      <div className="flex items-center">
                        <Activity className="h-4 w-4 mr-1" />
                        {shift.shift_type}
                      </div>
                      <div className="flex items-center">
                        <Building className="h-4 w-4 mr-1" />
                        {shift.department}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-600 dark:text-gray-400 mt-2">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-1" />
                        {shift.location}
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        Max: {shift.max_patients} patients
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        Requested: {formatDate(shift.requested_at)}
                      </div>
                    </div>
                    {shift.special_requirements && (
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                        Special Requirements: {shift.special_requirements}
                      </div>
                    )}
                    {shift.notes && (
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                        Notes: {shift.notes}
                      </div>
                    )}
                    {shift.rejection_reason && shift.status === "rejected" && (
                      <div className="mt-2 text-xs text-red-500 dark:text-red-400">
                        Rejection Reason: {shift.rejection_reason}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={shift.status}
                      onChange={(e) =>
                        handleShiftRequestStatusUpdate(shift.id, e.target.value)
                      }
                      disabled={actionLoading}
                      className="px-3 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="pending">Pending</option>
                      <option
                        value="approved"
                        disabled={
                          new Date(shift.shift_date) <
                          new Date().setHours(0, 0, 0, 0)
                        }
                      >
                        Approved
                      </option>
                      <option
                        value="rejected"
                        disabled={
                          new Date(shift.shift_date) <
                          new Date().setHours(0, 0, 0, 0)
                        }
                      >
                        Rejected
                      </option>
                      <option value="cancelled">Cancelled</option>
                      <option value="completed">Completed</option>
                    </select>
                    <button
                      onClick={() => handleViewShift(shift)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Shift Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {shiftRequests.length === 0 && (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No nurse shift requests found
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* View Shift Details Modal */}
      {showViewModal && selectedShift && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Shift Request Details
                </h3>
                <button
                  onClick={closeViewModal}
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

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Nurse Information */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    Nurse Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Name:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.nurse?.full_name || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Email:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.nurse?.email || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Phone:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.nurse?.phone || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Department:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.nurse?.department || "N/A"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Shift Information */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <Clock className="h-5 w-5 mr-2" />
                    Shift Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Shift Date:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDate(selectedShift.shift_date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Start Time:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.start_time}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        End Time:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.end_time}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Shift Type:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.shift_type}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Status:
                      </span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          selectedShift.status === "approved"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : selectedShift.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : selectedShift.status === "rejected"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : selectedShift.status === "cancelled"
                            ? "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                            : selectedShift.status === "completed"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {selectedShift.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Location & Department */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <Building className="h-5 w-5 mr-2" />
                    Location & Department
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Department:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.department}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Location:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.location}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Max Patients:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedShift.max_patients}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Priority:
                      </span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          selectedShift.priority === "urgent"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : selectedShift.priority === "high"
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                            : selectedShift.priority === "normal"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {selectedShift.priority}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Request Information */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Request Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Requested At:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDateTime(selectedShift.requested_at)}
                      </span>
                    </div>
                    {selectedShift.approved_at && (
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Approved At:
                        </span>
                        <span className="text-gray-600 dark:text-gray-400">
                          {formatDateTime(selectedShift.approved_at)}
                        </span>
                      </div>
                    )}
                    {selectedShift.rejected_at && (
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Rejected At:
                        </span>
                        <span className="text-gray-600 dark:text-gray-400">
                          {formatDateTime(selectedShift.rejected_at)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Last Updated:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDateTime(selectedShift.updated_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Special Requirements */}
              {selectedShift.special_requirements && (
                <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Special Requirements
                  </h4>
                  <p className="text-gray-700 dark:text-gray-300 text-sm">
                    {selectedShift.special_requirements}
                  </p>
                </div>
              )}

              {/* Notes */}
              {selectedShift.notes && (
                <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Notes
                  </h4>
                  <p className="text-gray-700 dark:text-gray-300 text-sm">
                    {selectedShift.notes}
                  </p>
                </div>
              )}

              {/* Rejection Reason */}
              {selectedShift.rejection_reason &&
                selectedShift.status === "rejected" && (
                  <div className="mt-6 bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Rejection Reason
                    </h4>
                    <p className="text-gray-700 dark:text-gray-300 text-sm">
                      {selectedShift.rejection_reason}
                    </p>
                  </div>
                )}

              {/* Action Buttons */}
              <div className="flex justify-end pt-6 border-t border-gray-200 dark:border-gray-700 mt-6">
                <button
                  onClick={closeViewModal}
                  className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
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

export default NurseShifts;
