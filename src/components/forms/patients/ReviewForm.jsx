import { useState, useEffect } from "react";
import { dbService } from "../../../lib/supabase.js";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { X, Star, Send, User, Calendar } from "lucide-react";

const ReviewForm = ({
  onClose,
  onSuccess,
  revieweeId,
  revieweeRole,
  revieweeName,
  serviceType = "general",
  serviceId = null,
  existingReview = null,
}) => {
  const { user } = useAuth(); // Get user from auth context

  const [formData, setFormData] = useState({
    rating: existingReview?.rating || 0,
    title: existingReview?.title || "",
    comment: existingReview?.comment || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hoveredRating, setHoveredRating] = useState(0);

  // For general reviews (no specific target)
  const [selectedRevieweeId, setSelectedRevieweeId] = useState(
    revieweeId || ""
  );
  const [selectedRevieweeRole, setSelectedRevieweeRole] = useState(
    revieweeRole || ""
  );
  const [selectedRevieweeName, setSelectedRevieweeName] = useState(
    revieweeName || ""
  );
  const [doctors, setDoctors] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);

  // Load doctors and nurses for general reviews
  useEffect(() => {
    if (!revieweeId && !revieweeRole) {
      loadProviders();
    }
  }, [revieweeId, revieweeRole]);

  const loadProviders = async () => {
    setLoadingProviders(true);
    try {
      const [doctorsData, nursesData] = await Promise.all([
        dbService.getAllDoctors(),
        dbService.getAllNurses(),
      ]);
      setDoctors(doctorsData || []);
      setNurses(nursesData || []);
    } catch (error) {
      console.error("Error loading providers:", error);
    } finally {
      setLoadingProviders(false);
    }
  };

  const handleProviderSelection = (providerId, providerRole) => {
    setSelectedRevieweeId(providerId);
    setSelectedRevieweeRole(providerRole);

    // Find the provider name
    const allProviders = [...doctors, ...nurses];
    const provider = allProviders.find((p) => p.id === providerId);
    setSelectedRevieweeName(provider?.full_name || "");
  };

  const handleRatingClick = (rating) => {
    setFormData((prev) => ({ ...prev, rating }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validation
      if (!formData.rating || formData.rating < 1 || formData.rating > 5) {
        setError("Please select a rating from 1 to 5 stars");
        return;
      }

      if (!formData.title.trim()) {
        setError("Please provide a title for your review");
        return;
      }

      // Check if user is logged in using auth context
      if (!user || !user.id) {
        console.error("❌ Authentication check failed:", {
          user,
          hasId: !!user?.id,
        });
        setError(
          "You must be logged in to submit a review. Please refresh the page and try again."
        );
        return;
      }
;

      // Validation for provider selection
      const targetId = revieweeId || selectedRevieweeId;
      const targetRole = revieweeRole || selectedRevieweeRole;

      if (!targetId || !targetRole) {
        setError("Please select a doctor or nurse to review");
        return;
      }

      const reviewData = {
        reviewer_id: user.id,
        reviewer_role: user.role || "patient",
        reviewee_id: targetId,
        reviewee_role: targetRole,
        rating: formData.rating,
        title: formData.title.trim(),
        comment: formData.comment.trim(),
        service_type: serviceType,
        status: "published",
      };

      // Add service-specific fields
      if (serviceType === "appointment" && serviceId) {
        reviewData.related_appointment_id = serviceId;
      } else if (serviceType === "nurse_request" && serviceId) {
        reviewData.related_nurse_request_id = serviceId;
      }

      let result;
      if (existingReview) {
        // Update existing review
        result = await dbService.updateReview(existingReview.id, {
          rating: formData.rating,
          title: formData.title.trim(),
          comment: formData.comment.trim(),
        });
      } else {
        // Create new review
        result = await dbService.createReview(reviewData);
      }


      if (onSuccess) {
        onSuccess(result);
      }

      onClose();
    } catch (error) {
      console.error("❌ Error submitting review:", error);
      setError(error.message || "Failed to submit review. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getRatingText = (rating) => {
    switch (rating) {
      case 1:
        return "Poor";
      case 2:
        return "Fair";
      case 3:
        return "Good";
      case 4:
        return "Very Good";
      case 5:
        return "Excellent";
      default:
        return "Rate your experience";
    }
  };

  const getServiceTypeText = () => {
    switch (serviceType) {
      case "appointment":
        return "appointment";
      case "nurse_request":
        return "nurse service";
      default:
        return "service";
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <Star className="h-6 w-6 text-yellow-500" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {existingReview ? "Edit Review" : "Write a Review"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Review Target Info */}
        <div className="p-6 bg-gray-50 dark:bg-gray-700">
          <div className="flex items-center space-x-3">
            <User className="h-5 w-5 text-gray-500" />
            <div>
              {revieweeId && revieweeName ? (
                <>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {revieweeRole === "doctor" ? "Dr. " : ""}
                    {revieweeName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Review for your {getServiceTypeText()}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium text-gray-900 dark:text-white">
                    Write a Review
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Select a doctor or nurse to review
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* User Status Indicator */}
          {user && user.id && (
            <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-green-700 dark:text-green-200 text-sm">
                ✅ Logged in as: {user.full_name || user.email} ({user.role})
              </p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-red-700 dark:text-red-200 text-sm">{error}</p>
            </div>
          )}

          {/* Provider Selection (only for general reviews) */}
          {!revieweeId && !revieweeRole && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Provider to Review *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-2">
                      Select Role
                    </label>
                    <select
                      value={selectedRevieweeRole}
                      onChange={(e) => {
                        setSelectedRevieweeRole(e.target.value);
                        setSelectedRevieweeId("");
                        setSelectedRevieweeName("");
                      }}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    >
                      <option value="">Choose provider type...</option>
                      <option value="doctor">🩺 Doctor</option>
                      <option value="nurse">👩‍⚕️ Nurse</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-2">
                      Select Provider
                    </label>
                    <select
                      value={selectedRevieweeId}
                      onChange={(e) =>
                        handleProviderSelection(
                          e.target.value,
                          selectedRevieweeRole
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                      disabled={!selectedRevieweeRole || loadingProviders}
                    >
                      <option value="">
                        {loadingProviders
                          ? "Loading..."
                          : !selectedRevieweeRole
                          ? "First select provider type..."
                          : selectedRevieweeRole === "doctor" &&
                            doctors.length === 0
                          ? "No doctors available"
                          : selectedRevieweeRole === "nurse" &&
                            nurses.length === 0
                          ? "No nurses available"
                          : `Select ${selectedRevieweeRole}...`}
                      </option>
                      {selectedRevieweeRole === "doctor" &&
                        doctors.map((doctor) => (
                          <option key={doctor.id} value={doctor.id}>
                            Dr. {doctor.full_name} -{" "}
                            {doctor.specialization || "General Practice"}
                          </option>
                        ))}
                      {selectedRevieweeRole === "nurse" &&
                        nurses.map((nurse) => (
                          <option key={nurse.id} value={nurse.id}>
                            {nurse.full_name} -{" "}
                            {nurse.department || "General Ward"}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Rating */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Rating *
            </label>
            <div className="flex items-center space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleRatingClick(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="p-1 rounded transition-colors"
                >
                  <Star
                    className={`h-8 w-8 transition-colors ${
                      star <= (hoveredRating || formData.rating)
                        ? "text-yellow-500 fill-current"
                        : "text-gray-300 dark:text-gray-600"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                {getRatingText(hoveredRating || formData.rating)}
              </span>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Review Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Summarize your experience"
              required
            />
          </div>

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Your Review
            </label>
            <textarea
              rows={4}
              value={formData.comment}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, comment: e.target.value }))
              }
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              placeholder="Share details about your experience to help others..."
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Optional: Provide more details about your experience
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.rating}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {existingReview ? "Updating..." : "Submitting..."}
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  {existingReview ? "Update Review" : "Submit Review"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewForm;
