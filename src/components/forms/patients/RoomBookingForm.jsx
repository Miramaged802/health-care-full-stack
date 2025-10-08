import React, { useState, useEffect } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { dbService } from "../../../lib/supabase.js";
import { formIntegrationService } from "../../../lib/formIntegrationService.js";
import {
  Building,
  Calendar,
  CreditCard,
  FileText,
  X,
  Plus,
  AlertCircle,
  CheckCircle,
  MapPin,
  Users,
} from "lucide-react";

const RoomBookingForm = ({ onClose, onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [rooms, setRooms] = useState([]);
  const [formData, setFormData] = useState({
    room_id: "",
    check_in_date: "",
    check_out_date: "",
    special_requirements: "",
    payment_method: "cash",
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [totalCost, setTotalCost] = useState(0);

  // Payment methods in both languages
  const paymentMethods = [
    { value: "cash", label: "Cash" },
    { value: "credit_card", label: "Credit Card" },
    { value: "bank_transfer", label: "Bank Transfer" },
    { value: "insurance", label: "Insurance" },
  ];

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    calculateTotalCost();
  }, [formData.room_id, formData.check_in_date, formData.check_out_date]);

  const loadRooms = async () => {
    try {
      setLoadingRooms(true);
      console.log("Loading rooms from database...");
      const roomsData = await dbService.getRooms();
      console.log("Rooms loaded:", roomsData);

      // Filter available rooms
      const availableRooms =
        roomsData.filter((room) => room.status === "available") || [];
      setRooms(availableRooms);

      if (!roomsData || roomsData.length === 0) {
        console.warn("No rooms found in database");
        setMessage("warning");
      } else if (availableRooms.length === 0) {
        console.warn("No available rooms found");
        setMessage("no_available");
      }
    } catch (error) {
      console.error("Error loading rooms:", error);
      setMessage("error_rooms");
    } finally {
      setLoadingRooms(false);
    }
  };

  const calculateTotalCost = () => {
    if (
      !formData.room_id ||
      !formData.check_in_date ||
      !formData.check_out_date
    ) {
      setTotalCost(0);
      return;
    }

    const room = rooms.find((r) => r.id === formData.room_id);
    if (!room) {
      setTotalCost(0);
      return;
    }

    const checkIn = new Date(formData.check_in_date);
    const checkOut = new Date(formData.check_out_date);
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));

    if (nights > 0) {
      setTotalCost(nights * room.daily_rate);
    } else {
      setTotalCost(0);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.room_id) {
      newErrors.room_id = "Please select a room / يرجى اختيار غرفة";
    }

    if (!formData.check_in_date) {
      newErrors.check_in_date =
        "Please select check-in date / يرجى اختيار تاريخ الدخول";
    } else {
      const checkInDate = new Date(formData.check_in_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (checkInDate < today) {
        newErrors.check_in_date =
          "Check-in date cannot be in the past / لا يمكن أن يكون تاريخ الدخول في الماضي";
      }
    }

    if (!formData.check_out_date) {
      newErrors.check_out_date =
        "Please select check-out date / يرجى اختيار تاريخ الخروج";
    } else if (formData.check_in_date) {
      const checkIn = new Date(formData.check_in_date);
      const checkOut = new Date(formData.check_out_date);

      if (checkOut <= checkIn) {
        newErrors.check_out_date =
          "Check-out date must be after check-in date / يجب أن يكون تاريخ الخروج بعد تاريخ الدخول";
      }
    }

    if (totalCost <= 0) {
      newErrors.general =
        "Please select valid dates / يرجى اختيار تواريخ صحيحة";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // Use the form integration service for better error handling and database connectivity
      const result = await formIntegrationService.submitRoomBookingForm(
        formData,
        user.id
      );

      if (result.success) {
        setMessage("success");
        if (onSuccess) {
          onSuccess();
        }

        // Close after 2 seconds
        setTimeout(() => {
          if (onClose) {
            onClose();
          }
        }, 2000);
      } else {
        setMessage("error");
        console.error("Room booking failed:", result.error);
      }
    } catch (error) {
      console.error("Error creating room booking:", error);
      setMessage("error");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const getMinCheckOutDate = () => {
    if (!formData.check_in_date) return getMinDate();

    const checkIn = new Date(formData.check_in_date);
    checkIn.setDate(checkIn.getDate() + 1);
    return checkIn.toISOString().split("T")[0];
  };

  const getRoomTypeIcon = (type) => {
    switch (type.toLowerCase()) {
      case "icu":
        return "🏥";
      case "suite":
        return "🏨";
      case "maternity":
        return "👶";
      case "pediatric":
        return "🧸";
      case "emergency":
        return "🚨";
      default:
        return "🛏️";
    }
  };

  const selectedRoom = rooms.find((room) => room.id === formData.room_id);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                <Building className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Book Room
                </h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-gray-500 dark:text-gray-400" />
            </button>
          </div>
        </div>

        {/* Success/Error/Warning Message */}
        {message && (
          <div
            className={`mx-6 mt-4 p-4 rounded-lg flex items-center ${
              message === "success"
                ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
                : message === "warning" || message === "no_available"
                ? "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-800"
                : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
            }`}
          >
            {message === "success" ? (
              <>
                <CheckCircle className="h-5 w-5 mr-2" />
                <span>Room booked successfully!</span>
              </>
            ) : message === "warning" ? (
              <>
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>
                  No rooms found in database. Please contact administrator.
                </span>
              </>
            ) : message === "no_available" ? (
              <>
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>
                  No available rooms at the moment. Please try again later.
                </span>
              </>
            ) : message === "error_rooms" ? (
              <>
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>Error loading rooms. Please try again later.</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>Failed to book room. Please try again.</span>
              </>
            )}
          </div>
        )}

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form Section */}
            <div>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Room Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Select Room *
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-2">
                    {loadingRooms ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
                        <span className="ml-2 text-gray-600 dark:text-gray-400">
                          Loading rooms...
                        </span>
                      </div>
                    ) : rooms.length === 0 ? (
                      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        <Building className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No rooms available</p>
                      </div>
                    ) : (
                      rooms.map((room) => (
                        <div
                          key={room.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
                            formData.room_id === room.id
                              ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20"
                              : "border-gray-200 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-400"
                          }`}
                          onClick={() => handleChange("room_id", room.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <span className="text-2xl">
                                {getRoomTypeIcon(room.room_type)}
                              </span>
                              <div>
                                <h4 className="font-semibold text-gray-900 dark:text-white">
                                  Room {room.room_number}
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {room.room_type} • Floor {room.floor}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-gray-900 dark:text-white">
                                ${room.daily_rate}/night
                              </p>
                              <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                                <Users className="h-4 w-4 mr-1" />
                                <span>
                                  {room.capacity} guest
                                  {room.capacity > 1 ? "s" : ""}
                                </span>
                              </div>
                            </div>
                          </div>
                          {room.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                              {room.description}
                            </p>
                          )}
                          {room.equipment && room.equipment.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {room.equipment.slice(0, 3).map((item, index) => (
                                <span
                                  key={index}
                                  className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs rounded text-gray-600 dark:text-gray-400"
                                >
                                  {item}
                                </span>
                              ))}
                              {room.equipment.length > 3 && (
                                <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs rounded text-gray-600 dark:text-gray-400">
                                  +{room.equipment.length - 3} more
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                  {errors.room_id && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.room_id}
                    </p>
                  )}
                </div>

                {/* Check-in and Check-out Dates */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Check-in Date *
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <input
                        type="date"
                        value={formData.check_in_date}
                        onChange={(e) =>
                          handleChange("check_in_date", e.target.value)
                        }
                        min={getMinDate()}
                        className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200 ${
                          errors.check_in_date
                            ? "border-red-500"
                            : "border-gray-300 dark:border-gray-600"
                        }`}
                        required
                      />
                    </div>
                    {errors.check_in_date && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {errors.check_in_date}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Check-out Date *
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                      <input
                        type="date"
                        value={formData.check_out_date}
                        onChange={(e) =>
                          handleChange("check_out_date", e.target.value)
                        }
                        min={getMinCheckOutDate()}
                        className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200 ${
                          errors.check_out_date
                            ? "border-red-500"
                            : "border-gray-300 dark:border-gray-600"
                        }`}
                        required
                      />
                    </div>
                    {errors.check_out_date && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                        {errors.check_out_date}
                      </p>
                    )}
                  </div>
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Payment Method *
                  </label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <select
                      value={formData.payment_method}
                      onChange={(e) =>
                        handleChange("payment_method", e.target.value)
                      }
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                      required
                    >
                      {paymentMethods.map((method) => (
                        <option key={method.value} value={method.value}>
                          {method.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Special Requirements */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Special Requirements
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <textarea
                      value={formData.special_requirements}
                      onChange={(e) =>
                        handleChange("special_requirements", e.target.value)
                      }
                      rows={3}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none transition-all duration-200"
                      placeholder="Any special requirements or accessibility needs"
                    />
                  </div>
                </div>

                {/* General Error */}
                {errors.general && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {errors.general}
                  </p>
                )}
              </form>
            </div>

            {/* Booking Summary */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Booking Summary
              </h3>

              {selectedRoom ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Room:
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {selectedRoom.room_number} ({selectedRoom.room_type})
                    </span>
                  </div>

                  {formData.check_in_date && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 dark:text-gray-400">
                        Check-in :
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {new Date(formData.check_in_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}

                  {formData.check_out_date && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 dark:text-gray-400">
                        Check-out:
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {new Date(formData.check_out_date).toLocaleDateString()}
                      </span>
                    </div>
                  )}

                  {formData.check_in_date && formData.check_out_date && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600 dark:text-gray-400">
                          Nights:
                        </span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {Math.ceil(
                            (new Date(formData.check_out_date) -
                              new Date(formData.check_in_date)) /
                              (1000 * 60 * 60 * 24)
                          )}
                        </span>
                      </div>

                      <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-semibold text-gray-900 dark:text-white">
                            Total:
                          </span>
                          <span className="text-xl font-bold text-purple-600 dark:text-purple-400">
                            ${totalCost.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </>
                  )}

                  {selectedRoom.equipment &&
                    selectedRoom.equipment.length > 0 && (
                      <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                          Room Equipment:
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedRoom.equipment.map((item, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 text-xs rounded"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                  Select a room to see booking details
                </p>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={
                loading ||
                !formData.room_id ||
                !formData.check_in_date ||
                !formData.check_out_date
              }
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Booking...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Book Room
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoomBookingForm;
