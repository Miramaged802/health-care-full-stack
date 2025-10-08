import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import RoomBookingForm from "../../../../components/forms/patients/RoomBookingForm.jsx";
import { Building, Plus, Eye } from "lucide-react";

const RoomBooking = () => {
  const { user } = useAuth();
  const [roomBookings, setRoomBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showRoomBookingForm, setShowRoomBookingForm] = useState(false);
  const [showRoomBookingDetails, setShowRoomBookingDetails] = useState(false);
  const [selectedRoomBooking, setSelectedRoomBooking] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadRoomBookings();
    }
  }, [user]);

  const loadRoomBookings = async () => {
    setLoading(true);
    try {
      const bookingsData = await dbService.getRoomBookings(user.id, "patient");
      setRoomBookings(bookingsData || []);
    } catch (error) {
      console.error("Failed to load room bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSuccess = (data) => {
    console.log("Room booking created successfully:", data);
    loadRoomBookings();
    setShowRoomBookingForm(false);
  };

  const openRoomBookingForm = () => {
    setShowRoomBookingForm(true);
  };

  const closeRoomBookingForm = () => {
    setShowRoomBookingForm(false);
  };

  const handleViewRoomBooking = (booking) => {
    setSelectedRoomBooking(booking);
    setShowRoomBookingDetails(true);
  };

  const closeRoomBookingDetails = () => {
    setShowRoomBookingDetails(false);
    setSelectedRoomBooking(null);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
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
          Room Bookings
        </h2>
        <button
          onClick={openRoomBookingForm}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Book Room
        </button>
      </div>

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
                        Room {booking.room?.room_number}
                      </h3>
                      <span className="text-sm text-blue-600 dark:text-blue-400">
                        {booking.room?.room_type}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <span>Check-in: {formatDate(booking.check_in_date)}</span>
                      <span>
                        Check-out: {formatDate(booking.check_out_date)}
                      </span>
                      <span>Total: ${booking.total_cost}</span>
                    </div>
                    {booking.special_requirements && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        Requirements: {booking.special_requirements}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        booking.status === "confirmed"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : booking.status === "pending"
                          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <button
                      onClick={() => handleViewRoomBooking(booking)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Room Booking Details"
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
                  No room bookings
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Room Booking Form Modal */}
      {showRoomBookingForm && (
        <RoomBookingForm
          onClose={closeRoomBookingForm}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* Room Booking Details Modal */}
      {showRoomBookingDetails && selectedRoomBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Room Booking Details
                </h3>
                <button
                  onClick={closeRoomBookingDetails}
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
                    Room {selectedRoomBooking.room?.room_number}
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Type:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {selectedRoomBooking.room?.room_type}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Status:
                      </span>
                      <span
                        className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                          selectedRoomBooking.status === "confirmed"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : selectedRoomBooking.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {selectedRoomBooking.status}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Check-in:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {formatDate(selectedRoomBooking.check_in_date)}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Check-out:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {formatDate(selectedRoomBooking.check_out_date)}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Total Cost:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        ${selectedRoomBooking.total_cost}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedRoomBooking.special_requirements && (
                  <div>
                    <h5 className="font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Special Requirements:
                    </h5>
                    <p className="text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                      {selectedRoomBooking.special_requirements}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700 mt-6">
                <button
                  onClick={closeRoomBookingDetails}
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

export default RoomBooking;
