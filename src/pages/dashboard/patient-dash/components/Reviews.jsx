import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import ReviewForm from "../../../../components/forms/patients/ReviewForm.jsx";
import { Star, Plus, Eye, Edit, Trash2, User, Heart } from "lucide-react";

const Reviews = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [showReviewDetails, setShowReviewDetails] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [editingReview, setEditingReview] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadReviews();
    }
  }, [user]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const reviewsData = await dbService.getReviews(user.id, {
        reviewer: true,
      });
      setReviews(reviewsData || []);
    } catch (error) {
      console.error("Failed to load reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  const openReviewForm = (
    targetId,
    targetRole,
    targetName,
    serviceType = "general",
    serviceId = null
  ) => {
    setReviewTarget({
      id: targetId,
      role: targetRole,
      name: targetName,
      serviceType,
      serviceId,
    });
    setShowReviewForm(true);
  };

  const closeReviewForm = () => {
    setShowReviewForm(false);
    setReviewTarget(null);
  };

  const handleReviewSuccess = async (review) => {

    if (editingReview) {
      alert("✅ Review updated successfully!");
    } else {
      alert(
        "✅ Thank you for your review! It helps other patients make informed decisions."
      );
    }

    await loadReviews();
    closeReviewForm();
    setEditingReview(null);
  };

  const handleViewReview = (review) => {
    setSelectedReview(review);
    setShowReviewDetails(true);
  };

  const handleEditReview = (review) => {
    setEditingReview(review);
    setReviewTarget({
      id: review.reviewee_id,
      role: review.reviewee_role,
      name: review.reviewee?.full_name,
      serviceType: review.service_type || "general",
      serviceId:
        review.related_appointment_id || review.related_nurse_request_id,
    });
    setShowReviewForm(true);
  };

  const closeReviewDetails = () => {
    setShowReviewDetails(false);
    setSelectedReview(null);
  };

  const handleDeleteReview = async (reviewId) => {
    if (
      window.confirm(
        "Are you sure you want to delete this review? This action cannot be undone."
      )
    ) {
      try {
        await dbService.deleteReview(reviewId);
        alert("✅ Review deleted successfully!");
        await loadReviews();
        if (showReviewDetails) {
          closeReviewDetails();
        }
      } catch (error) {
        console.error("❌ Error deleting review:", error);
        alert("❌ Failed to delete review. Please try again.");
      }
    }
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
          My Reviews
        </h2>
        <div className="flex items-center space-x-4">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Total Reviews: {reviews.length}
          </div>
          <button
            onClick={() => {
              setReviewTarget({
                id: null,
                role: null,
                name: null,
                serviceType: "general",
                serviceId: null,
              });
              setShowReviewForm(true);
            }}
            className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Write Review
          </button>
        </div>
      </div>

      {/* Reviews Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Reviews
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reviews.length}
              </p>
            </div>
            <Star className="h-6 w-6 text-yellow-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Doctor Reviews
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reviews.filter((r) => r.reviewee_role === "doctor").length}
              </p>
            </div>
            <User className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Nurse Reviews
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {reviews.filter((r) => r.reviewee_role === "nurse").length}
              </p>
            </div>
            <Heart className="h-6 w-6 text-pink-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {review.title}
                      </h3>
                      <div className="flex items-center space-x-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? "text-yellow-500 fill-current"
                                : "text-gray-300 dark:text-gray-600"
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                          {review.rating}/5
                        </span>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          review.reviewee_role === "doctor"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200"
                        }`}
                      >
                        {review.reviewee_role === "doctor" ? "Doctor" : "Nurse"}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      <strong>For:</strong>{" "}
                      {review.reviewee_role === "doctor" ? "Dr. " : ""}
                      {review.reviewee?.full_name}
                      {review.service_type && (
                        <span className="ml-2">
                          •{" "}
                          <span className="capitalize">
                            {review.service_type.replace("_", " ")}
                          </span>
                        </span>
                      )}
                    </p>

                    {review.comment && (
                      <p className="text-sm text-gray-700 dark:text-gray-300 mb-3 bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                        "{review.comment}"
                      </p>
                    )}

                    <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-500">
                      <span>Submitted: {formatDate(review.created_at)}</span>
                      {review.updated_at !== review.created_at && (
                        <span>• Updated: {formatDate(review.updated_at)}</span>
                      )}
                      <span
                        className={`px-2 py-1 rounded-full font-medium ${
                          review.status === "published"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : review.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {review.status}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleEditReview(review)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="Edit Review"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleViewReview(review)}
                      className="text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-300"
                      title="View Review Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteReview(review.id)}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                      title="Delete Review"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {reviews.length === 0 && (
              <div className="text-center py-8">
                <Star className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400 mb-2">
                  No reviews submitted yet
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Complete appointments or nurse services to leave reviews
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Review Form Modal */}
      {showReviewForm && reviewTarget && (
        <ReviewForm
          revieweeId={reviewTarget.id}
          revieweeRole={reviewTarget.role}
          revieweeName={reviewTarget.name}
          serviceType={reviewTarget.serviceType}
          serviceId={reviewTarget.serviceId}
          existingReview={editingReview}
          onClose={closeReviewForm}
          onSuccess={handleReviewSuccess}
        />
      )}

      {/* Review Details Modal */}
      {showReviewDetails && selectedReview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Review Details
                </h3>
                <button
                  onClick={closeReviewDetails}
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

              {/* Review Header */}
              <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {selectedReview.title}
                  </h4>
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-5 w-5 ${
                          star <= selectedReview.rating
                            ? "text-yellow-500 fill-current"
                            : "text-gray-300 dark:text-gray-600"
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      {selectedReview.rating}/5
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      selectedReview.reviewee_role === "doctor"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                        : "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200"
                    }`}
                  >
                    {selectedReview.reviewee_role === "doctor"
                      ? "Doctor"
                      : "Nurse"}
                  </span>

                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      selectedReview.status === "published"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : selectedReview.status === "pending"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    }`}
                  >
                    {selectedReview.status}
                  </span>

                  {selectedReview.service_type && (
                    <span className="px-2 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 text-xs font-medium rounded-full">
                      {selectedReview.service_type
                        .replace("_", " ")
                        .toUpperCase()}
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>For:</strong>{" "}
                  {selectedReview.reviewee_role === "doctor" ? "Dr. " : ""}
                  {selectedReview.reviewee?.full_name}
                </p>
              </div>

              {/* Review Content */}
              <div className="mb-6">
                {selectedReview.comment ? (
                  <div>
                    <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Review Comment:
                    </h5>
                    <p className="text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      "{selectedReview.comment}"
                    </p>
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 italic">
                    No additional comment provided.
                  </p>
                )}
              </div>

              {/* Review Metadata */}
              <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-sm">
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      Submitted:
                    </span>{" "}
                    <span className="text-gray-600 dark:text-gray-400">
                      {formatDate(selectedReview.created_at)}
                    </span>
                  </p>
                  {selectedReview.updated_at !== selectedReview.created_at && (
                    <p className="text-sm">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Last Updated:
                      </span>{" "}
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDate(selectedReview.updated_at)}
                      </span>
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  {selectedReview.related_appointment && (
                    <p className="text-sm">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Related Appointment:
                      </span>{" "}
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDate(
                          selectedReview.related_appointment.appointment_date
                        )}
                      </span>
                    </p>
                  )}

                  {selectedReview.related_nurse_request && (
                    <p className="text-sm">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Related Service:
                      </span>{" "}
                      <span className="text-gray-600 dark:text-gray-400">
                        {formatDate(
                          selectedReview.related_nurse_request.requested_date
                        )}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => {
                    closeReviewDetails();
                    handleEditReview(selectedReview);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Review
                </button>

                <button
                  onClick={() => {
                    closeReviewDetails();
                    handleDeleteReview(selectedReview.id);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Review
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reviews;
