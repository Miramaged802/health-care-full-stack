import { useState, useEffect } from "react";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { dbService } from "../../../lib/supabase.js";
import { formIntegrationService } from "../../../lib/formIntegrationService.js";
import {
  X,
  User,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  Star,
  Phone,
  Mail,
  AlertCircle,
  CheckCircle,
  Building,
  Heart,
  Users,
} from "lucide-react";

const NurseRequestForm = ({ onClose, onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [nurses, setNurses] = useState([]);
  const [nursesLoading, setNursesLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    nurse_id: "",
    request_type: "Home Visit",
    description: "",
    address: "",
    requested_date: "",
    requested_time: "09:00",
    duration_hours: 2,
    priority: "medium",
    services: [],
    special_instructions: "",
    estimated_cost: 0,
  });

  const requestTypes = [
    "Home Visit",
    "Post-Surgery Care",
    "Elderly Care",
    "Routine Care",
    "Emergency Care",
    "Medication Administration",
    "Physical Therapy",
    "Wound Care",
  ];

  const serviceOptions = [
    "Vital Signs Monitoring",
    "Medication Administration",
    "Wound Care",
    "Physical Assessment",
    "Health Education",
    "Companionship",
    "Personal Care",
    "Mobility Assistance",
  ];

  const priorityOptions = [
    {
      value: "low",
      label: "Low Priority",
      color: "text-green-600",
    },
    {
      value: "medium",
      label: "Medium Priority",
      color: "text-yellow-600",
    },
    {
      value: "high",
      label: "High Priority",
      color: "text-orange-600",
    },
    { value: "urgent", label: "Urgent", color: "text-red-600" },
  ];

  useEffect(() => {
    loadNurses();

    // Set default address from user profile
    if (user?.address) {
      setFormData((prev) => ({
        ...prev,
        address: user.address,
      }));
    }

    // Set minimum date to today
    const today = new Date().toISOString().split("T")[0];
    setFormData((prev) => ({
      ...prev,
      requested_date: today,
    }));
  }, [user]);

  useEffect(() => {
    // Calculate estimated cost based on duration
    const baseCost = 50; // Base cost per hour
    const priorityMultiplier = {
      low: 1,
      medium: 1.2,
      high: 1.5,
      urgent: 2,
    };

    const cost =
      baseCost *
      formData.duration_hours *
      (priorityMultiplier[formData.priority] || 1);
    setFormData((prev) => ({
      ...prev,
      estimated_cost: cost,
    }));
  }, [formData.duration_hours, formData.priority]);

  const loadNurses = async () => {
    try {
      setNursesLoading(true);
      const nursesData = await dbService.getAllNurses();
      setNurses(nursesData || []);
    } catch (error) {
      console.error("Error loading nurses:", error);
      setMessage("Failed to load available nurses");
      setMessageType("error");
    } finally {
      setNursesLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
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

  const handleServiceToggle = (service) => {
    const currentServices = formData.services || [];
    const updatedServices = currentServices.includes(service)
      ? currentServices.filter((s) => s !== service)
      : [...currentServices, service];

    handleInputChange("services", updatedServices);
  };

  const validateForm = () => {
    const newErrors = {};

    // Description validation
    if (!formData.description.trim()) {
      newErrors.description = "Please provide a description / يرجى تقديم وصف";
    } else if (formData.description.trim().length < 10) {
      newErrors.description =
        "Description must be at least 10 characters / يجب أن يكون الوصف 10 أحرف على الأقل";
    }

    // Address validation
    if (!formData.address.trim()) {
      newErrors.address = "Please provide an address / يرجى تقديم العنوان";
    } else if (formData.address.trim().length < 15) {
      newErrors.address =
        "Please provide a complete address / يرجى تقديم عنوان كامل";
    }

    // Date validation
    if (!formData.requested_date) {
      newErrors.requested_date = "Please select a date / يرجى اختيار التاريخ";
    } else {
      const selectedDate = new Date(formData.requested_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        newErrors.requested_date =
          "Please select a future date / يرجى اختيار تاريخ مستقبلي";
      }
    }

    // Time validation
    if (!formData.requested_time) {
      newErrors.requested_time = "Please select a time / يرجى اختيار الوقت";
    }

    // Duration validation
    if (!formData.duration_hours || formData.duration_hours < 1) {
      newErrors.duration_hours =
        "Duration must be at least 1 hour / يجب أن تكون المدة ساعة واحدة على الأقل";
    } else if (formData.duration_hours > 12) {
      newErrors.duration_hours =
        "Duration cannot exceed 12 hours / لا يمكن أن تتجاوز المدة 12 ساعة";
    }

    // Services validation
    if (!formData.services || formData.services.length === 0) {
      newErrors.services =
        "Please select at least one service / يرجى اختيار خدمة واحدة على الأقل";
    }

    setErrors(newErrors);

    // If there are errors, show the first error message
    if (Object.keys(newErrors).length > 0) {
      const firstError = Object.values(newErrors)[0];
      setMessage(firstError);
      setMessageType("error");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Clear previous errors and messages
    setErrors({});
    setMessage("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Prepare the request data
      const requestData = {
        patient_id: user.id,
        nurse_id: formData.nurse_id || null, // Allow null for unassigned requests
        request_type: formData.request_type,
        description: formData.description.trim(),
        address: formData.address.trim(),
        requested_date: formData.requested_date,
        requested_time: formData.requested_time,
        duration_hours: parseInt(formData.duration_hours),
        priority: formData.priority,
        status: "pending",
        services: formData.services,
        special_instructions: formData.special_instructions.trim(),
        estimated_cost: parseFloat(formData.estimated_cost),
      };

      // Use form integration service for better error handling
      const result = await formIntegrationService.submitNurseRequestForm(
        requestData,
        user.id
      );

      if (result.success) {
        setMessage(result.message);
        setMessageType("success");
        setErrors({}); // Clear all errors on success

        // Call success callback after a delay
        setTimeout(() => {
          onSuccess && onSuccess(result.data);
          onClose();
        }, 2000);
      } else {
        setMessage(
          result.message ||
            "Failed to submit nurse request. Please try again. / فشل في إرسال طلب الممرض. يرجى المحاولة مرة أخرى."
        );
        setMessageType("error");

        // If there are specific field errors from the server, set them
        if (result.errors) {
          setErrors(result.errors);
        }
      }
    } catch (error) {
      console.error("Error submitting nurse request:", error);
      setMessage(
        "An error occurred while submitting the request. Please check your connection and try again. / حدث خطأ أثناء إرسال الطلب. يرجى التحقق من الاتصال والمحاولة مرة أخرى."
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const selectedNurse = nurses.find((n) => n.id === formData.nurse_id);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex justify-between items-center rounded-t-2xl">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Request a Nurse
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Message Display */}
          {message && (
            <div
              className={`p-4 rounded-lg flex items-center ${
                messageType === "error"
                  ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
                  : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
              }`}
            >
              {messageType === "error" ? (
                <AlertCircle className="h-5 w-5 mr-2" />
              ) : (
                <CheckCircle className="h-5 w-5 mr-2" />
              )}
              <span>{message}</span>
            </div>
          )}

          {/* Nurse Selection */}
          <div className="space-y-4">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Select Nurse
            </label>

            {nursesLoading ? (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600 dark:text-gray-400">
                  Loading nurses...
                </span>
              </div>
            ) : (
              <>
                {/* Option for no specific nurse */}
                <div
                  className={`border rounded-lg p-4 cursor-pointer transition-all duration-200 ${
                    formData.nurse_id === ""
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                  onClick={() => handleInputChange("nurse_id", "")}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-500 rounded-full flex items-center justify-center text-white">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                        Any Available Nurse
                      </h4>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        Let us assign the best available nurse
                      </p>
                    </div>
                  </div>
                </div>

                {nurses.length === 0 ? (
                  <div className="text-center p-8 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 dark:text-gray-400">
                      No specific nurses available
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-60 overflow-y-auto">
                    {nurses.map((nurse) => (
                      <div
                        key={nurse.id}
                        className={`border rounded-lg p-4 cursor-pointer transition-all duration-200 ${
                          formData.nurse_id === nurse.id
                            ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                            : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                        }`}
                        onClick={() => handleInputChange("nurse_id", nurse.id)}
                      >
                        <div className="flex items-start space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                            {nurse.full_name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                              {nurse.full_name}
                            </h4>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              {nurse.department} • {nurse.specialization}
                            </p>
                            <div className="flex items-center text-xs text-gray-500 dark:text-gray-500 mt-1">
                              <Star className="h-3 w-3 mr-1" />
                              {nurse.experience_years} years exp.
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Request Type
              </label>
              <select
                value={formData.request_type}
                onChange={(e) =>
                  handleInputChange("request_type", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                {requestTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Priority
              </label>
              <select
                value={formData.priority}
                onChange={(e) => handleInputChange("priority", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                {priorityOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Description *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              rows={3}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none ${
                errors.description
                  ? "border-red-500 dark:border-red-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
              placeholder="Describe the care needed / اوصف الرعاية المطلوبة"
              required
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.description}
              </p>
            )}
          </div>

          {/* Services */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Required Services *
            </label>
            <div
              className={`grid grid-cols-2 md:grid-cols-4 gap-3 ${
                errors.services
                  ? "border border-red-500 dark:border-red-500 rounded-lg p-2"
                  : ""
              }`}
            >
              {serviceOptions.map((service) => (
                <button
                  key={service}
                  type="button"
                  onClick={() => handleServiceToggle(service)}
                  className={`p-3 text-sm rounded-lg border transition-all duration-200 ${
                    (formData.services || []).includes(service)
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {service}
                </button>
              ))}
            </div>
            {errors.services && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.services}
              </p>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Date *
              </label>
              <input
                type="date"
                value={formData.requested_date}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) =>
                  handleInputChange("requested_date", e.target.value)
                }
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.requested_date
                    ? "border-red-500 dark:border-red-500"
                    : "border-gray-300 dark:border-gray-600"
                }`}
                required
              />
              {errors.requested_date && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.requested_date}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Time *
              </label>
              <input
                type="time"
                value={formData.requested_time}
                onChange={(e) =>
                  handleInputChange("requested_time", e.target.value)
                }
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.requested_time
                    ? "border-red-500 dark:border-red-500"
                    : "border-gray-300 dark:border-gray-600"
                }`}
                required
              />
              {errors.requested_time && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.requested_time}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Duration (Hours) *
              </label>
              <input
                type="number"
                min="1"
                max="12"
                value={formData.duration_hours}
                onChange={(e) =>
                  handleInputChange("duration_hours", parseInt(e.target.value))
                }
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${
                  errors.duration_hours
                    ? "border-red-500 dark:border-red-500"
                    : "border-gray-300 dark:border-gray-600"
                }`}
                required
              />
              {errors.duration_hours && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.duration_hours}
                </p>
              )}
            </div>
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Address *
            </label>
            <textarea
              value={formData.address}
              onChange={(e) => handleInputChange("address", e.target.value)}
              rows={2}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none ${
                errors.address
                  ? "border-red-500 dark:border-red-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
              placeholder="Full address where care is needed / العنوان الكامل لمكان الرعاية المطلوبة"
              required
            />
            {errors.address && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.address}
              </p>
            )}
          </div>

          {/* Special Instructions */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Special Instructions
            </label>
            <textarea
              value={formData.special_instructions}
              onChange={(e) =>
                handleInputChange("special_instructions", e.target.value)
              }
              rows={2}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              placeholder="Any special requirements or instructions / أي متطلبات أو تعليمات خاصة"
            />
          </div>

          {/* Cost Estimate */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <DollarSign className="h-5 w-5 text-green-600 mr-2" />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Estimated Cost
                </span>
              </div>
              <div className="text-lg font-bold text-green-600">
                ${formData.estimated_cost.toFixed(2)}
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              *Final cost may vary based on actual services provided
            </p>
          </div>

          {/* Selected Nurse Summary */}
          {selectedNurse && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
              <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-2">
                Selected Nurse
              </h4>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                  {selectedNurse.full_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-blue-900 dark:text-blue-100">
                    {selectedNurse.full_name}
                  </p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    {selectedNurse.department} •{" "}
                    {selectedNurse.experience_years} years experience
                  </p>
                  {selectedNurse.phone && (
                    <p className="text-xs text-blue-500 dark:text-blue-400">
                      {selectedNurse.phone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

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
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Submitting...
                </>
              ) : (
                <>
                  <Heart className="h-4 w-4 mr-2" />
                  Submit Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NurseRequestForm;
