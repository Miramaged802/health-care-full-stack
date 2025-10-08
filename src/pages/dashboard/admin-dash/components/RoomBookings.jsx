import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { Building, Plus, Eye, Users, Calendar, CreditCard } from "lucide-react";

const RoomBookings = () => {
  const { user } = useAuth();
  const [roomBookings, setRoomBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadRoomBookings();
    }
  }, [user]);

  const loadRoomBookings = async () => {
    setLoading(true);
    try {
      const bookingsData = await dbService.getRoomBookings(user?.id, "admin");
      setRoomBookings(bookingsData || []);
    } catch (error) {
      console.error("Error loading room bookings:", error);
      setActionMessage("Error loading room bookings. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBookingStatusUpdate = async (bookingId, newStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      // Validate the status value
      const validStatuses = ["pending", "confirmed", "cancelled", "completed"];
      if (!validStatuses.includes(newStatus)) {
        throw new Error(
          `Invalid status: ${newStatus}. Valid statuses are: ${validStatuses.join(
            ", "
          )}`
        );
      }

      // Use 'status' field for room bookings
      await dbService.updateRoomBooking(bookingId, {
        status: newStatus,
      });

      // Update local state
      setRoomBookings((prev) =>
        prev.map((booking) =>
          booking.id === bookingId ? { ...booking, status: newStatus } : booking
        )
      );

      setActionMessage(`Booking status updated to ${newStatus}!`);
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      console.error("Error updating booking status:", error);
      let errorMessage = "Failed to update booking status. Please try again.";

      if (error.message) {
        errorMessage = error.message;
      } else if (error.code === "PGRST116") {
        errorMessage =
          "Room booking not found or access denied. This might be due to RLS policies. Please run the RLS fix script in Supabase SQL Editor.";
      } else if (error.code === "PGRST204") {
        errorMessage = "Database schema error. Please contact support.";
      } else if (error.message && error.message.includes("RLS policies")) {
        errorMessage = error.message;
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

  const handleViewBooking = (booking) => {
    setSelectedBooking(booking);
    setShowViewModal(true);
  };

  const closeViewModal = () => {
    setShowViewModal(false);
    setSelectedBooking(null);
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
          Room Bookings Management
        </h2>
        <button
          onClick={() => setShowBookingModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Booking
        </button>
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
            {roomBookings.map((booking) => (
              <div
                key={booking.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Room {booking.room?.room_number} -{" "}
                        {booking.room?.room_type}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          booking.status === "confirmed"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : booking.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : booking.status === "cancelled"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        {booking.patient?.full_name || "Unknown Patient"}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        Check-in: {formatDate(booking.check_in_date)}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        Check-out: {formatDate(booking.check_out_date)}
                      </div>
                      <div className="flex items-center">
                        <CreditCard className="h-4 w-4 mr-1" />$
                        {booking.total_cost || booking.room?.daily_rate || 0}
                      </div>
                    </div>
                    {booking.special_requirements && (
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                        Special Requirements: {booking.special_requirements}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={booking.status}
                      onChange={(e) =>
                        handleBookingStatusUpdate(booking.id, e.target.value)
                      }
                      disabled={actionLoading}
                      className="px-3 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="completed">Completed</option>
                    </select>
                    <button
                      onClick={() => handleViewBooking(booking)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Booking Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {roomBookings.length === 0 && (
              <div className="text-center py-8">
                <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No room bookings found
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* View Booking Details Modal */}
      {showViewModal && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Room Booking Details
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
                {/* Room Information */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <Building className="h-5 w-5 mr-2" />
                    Room Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Room Number:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.room?.room_number || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Room Type:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.room?.room_type || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Daily Rate:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        ${selectedBooking.room?.daily_rate || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Capacity:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.room?.capacity || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Amenities:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.room?.amenities || "N/A"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Booking Information */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Booking Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Status:
                      </span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          selectedBooking.status === "confirmed"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : selectedBooking.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : selectedBooking.status === "cancelled"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {selectedBooking.status}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Check-in Date:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDate(selectedBooking.check_in_date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Check-out Date:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDate(selectedBooking.check_out_date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Duration:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.duration_days || "N/A"} days
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Total Cost:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400 font-semibold">
                        ${selectedBooking.total_cost || 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Patient Information */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    Patient Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Name:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.patient?.full_name || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Email:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.patient?.email || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Phone:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.patient?.phone || "N/A"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Emergency Contact:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedBooking.patient?.emergency_contact || "N/A"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Additional Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Created:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDateTime(selectedBooking.created_at)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Last Updated:
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDateTime(selectedBooking.updated_at)}
                      </span>
                    </div>
                    {selectedBooking.payment_status && (
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Payment Status:
                        </span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            selectedBooking.payment_status === "paid"
                              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                              : selectedBooking.payment_status === "pending"
                              ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          }`}
                        >
                          {selectedBooking.payment_status}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Special Requirements */}
              {selectedBooking.special_requirements && (
                <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Special Requirements
                  </h4>
                  <p className="text-gray-700 dark:text-gray-300 text-sm">
                    {selectedBooking.special_requirements}
                  </p>
                </div>
              )}

              {/* Notes */}
              {selectedBooking.notes && (
                <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Notes
                  </h4>
                  <p className="text-gray-700 dark:text-gray-300 text-sm">
                    {selectedBooking.notes}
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

export default RoomBookings;
