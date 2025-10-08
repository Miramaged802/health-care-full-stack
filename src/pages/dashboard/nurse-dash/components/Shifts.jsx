import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import RequestShiftForm from "../../../../components/forms/nurses/RequestShiftForm.jsx";
import {
  Clock,
  AlertCircle,
  CheckCircle,
  Calendar,
  Plus,
  Eye,
  XCircle,
  Users,
} from "lucide-react";

const Shifts = () => {
  const { user } = useAuth();
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showRequestShift, setShowRequestShift] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadShifts();
    }
  }, [user]);

  const loadShifts = async () => {
    setLoading(true);
    setError(null);

    try {
      const shiftsData = await dbService.getShiftRequests(user.id);
      setShifts(shiftsData || []);
    } catch (error) {
      setError("Failed to load shifts");
      setShifts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleShiftRequestSuccess = (shiftRequest) => {
    loadShifts();
    setShowRequestShift(false);
  };

  const handleCancelShift = async (shiftId) => {
    if (window.confirm("Are you sure you want to cancel this shift request?")) {
      try {
        await dbService.updateShiftRequest(shiftId, {
          status: "cancelled",
          updated_at: new Date().toISOString(),
        });
        loadShifts();
        setSelectedShift(null);
      } catch (error) {
        setError("Failed to cancel shift request");
      }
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
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          My Shifts
        </h2>
        <button
          onClick={() => setShowRequestShift(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Request Shift
        </button>
      </div>

      {/* Shift Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Requests
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {shifts.length}
              </p>
            </div>
            <Clock className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pending
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {shifts.filter((s) => s.status === "pending").length}
              </p>
            </div>
            <AlertCircle className="h-6 w-6 text-orange-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Approved
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {shifts.filter((s) => s.status === "approved").length}
              </p>
            </div>
            <CheckCircle className="h-6 w-6 text-green-500" />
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
                  shifts.filter((s) => {
                    const thisWeek = new Date();
                    const weekStart = new Date(
                      thisWeek.setDate(thisWeek.getDate() - thisWeek.getDay())
                    );
                    return new Date(s.shift_date) >= weekStart;
                  }).length
                }
              </p>
            </div>
            <Calendar className="h-6 w-6 text-purple-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {shifts.map((shift) => (
              <div
                key={shift.id}
                className={`border rounded-lg p-4 transition-colors ${
                  shift.status === "approved"
                    ? "border-green-200 dark:border-green-700 bg-green-50/50 dark:bg-green-900/10"
                    : shift.status === "pending"
                    ? "border-orange-200 dark:border-orange-700 bg-orange-50/50 dark:bg-orange-900/10"
                    : shift.status === "rejected"
                    ? "border-red-200 dark:border-red-700 bg-red-50/50 dark:bg-red-900/10"
                    : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {shift.shift_type} - {shift.location}
                      </h3>
                      <span className="text-sm text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                        {shift.department}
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
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(shift.shift_date)}
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        {formatTime(shift.start_time)} -{" "}
                        {formatTime(shift.end_time)}
                      </div>
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        Max {shift.max_patients} patients
                      </div>
                    </div>
                    {shift.special_requirements && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        <strong>Requirements:</strong>{" "}
                        {shift.special_requirements}
                      </p>
                    )}
                    {shift.notes && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        <strong>Notes:</strong> {shift.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        shift.status === "approved"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : shift.status === "pending"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : shift.status === "rejected"
                          ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          : shift.status === "completed"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {shift.status}
                    </span>
                    <button
                      onClick={() => setSelectedShift(shift)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Shift Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleCancelShift(shift.id)}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                      title="Cancel Shift"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {shifts.length === 0 && (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  No Shifts Requested Yet
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Request shifts to manage your nursing schedule
                </p>
                <button
                  onClick={() => setShowRequestShift(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center mx-auto"
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Request your first shift
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Request Shift Form Modal */}
      <RequestShiftForm
        isOpen={showRequestShift}
        onClose={() => setShowRequestShift(false)}
        onSuccess={handleShiftRequestSuccess}
        nurseId={user?.id}
      />

      {/* Shift Detail Modal */}
      {selectedShift && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Shift Details
              </h3>
              <button
                onClick={() => setSelectedShift(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Shift Type
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedShift.shift_type}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Location
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedShift.location}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Department
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedShift.department}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Date
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {formatDate(selectedShift.shift_date)}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Time
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {formatTime(selectedShift.start_time)} -{" "}
                  {formatTime(selectedShift.end_time)}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Priority
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedShift.priority}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Status
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedShift.status}
                </p>
              </div>
              {selectedShift.special_requirements && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    Special Requirements
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedShift.special_requirements}
                  </p>
                </div>
              )}
              {selectedShift.notes && (
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    Notes
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedShift.notes}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setSelectedShift(null)}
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

export default Shifts;
