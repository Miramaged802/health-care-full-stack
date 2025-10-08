import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { Star, Calendar, User, MessageSquare, AlertCircle } from "lucide-react";

const Reviews = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: {},
  });

  useEffect(() => {
    if (user?.id) {
      loadReviewsData();
    }
  }, [user]);

  const loadReviewsData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Use the correct service method to get reviews for this doctor
      const reviewsData = await dbService.getReviewsByTarget(
        user.id,
        user.role
      );
      setReviews(reviewsData || []);

      // Calculate stats
      const totalReviews = reviewsData?.length || 0;
      const totalRating =
        reviewsData?.reduce((sum, review) => sum + review.rating, 0) || 0;
      const averageRating =
        totalReviews > 0 ? (totalRating / totalReviews).toFixed(1) : 0;

      // Calculate rating distribution
      const distribution = {};
      for (let i = 1; i <= 5; i++) {
        distribution[i] =
          reviewsData?.filter((review) => review.rating === i).length || 0;
      }

      setStats({
        averageRating: parseFloat(averageRating),
        totalReviews,
        ratingDistribution: distribution,
      });
    } catch (error) {
      console.error("Error loading reviews data:", error);
      setError("Failed to load reviews data");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`h-4 w-4 ${
          index < rating
            ? "text-yellow-400 fill-current"
            : "text-gray-300 dark:text-gray-600"
        }`}
      />
    ));
  };

  const getRatingColor = (rating) => {
    if (rating >= 4) return "text-green-600 dark:text-green-400";
    if (rating >= 3) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Error Loading Reviews
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadReviewsData}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Patient Reviews
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            See what your patients are saying about your care
          </p>
        </div>
      </div>

      {/* Review Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Average Rating
              </p>
              <p
                className={`text-2xl font-bold ${getRatingColor(
                  stats.averageRating
                )}`}
              >
                {stats.averageRating}
              </p>
            </div>
            <div className="flex">
              {renderStars(Math.round(stats.averageRating))}
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Reviews
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.totalReviews}
              </p>
            </div>
            <MessageSquare className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                5-Star Reviews
              </p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {stats.ratingDistribution[5] || 0}
              </p>
            </div>
            <div className="flex">
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className="h-4 w-4 text-yellow-400 fill-current"
                />
              ))}
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Recent Reviews
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {
                  reviews.filter((review) => {
                    const reviewDate = new Date(review.created_at);
                    const thirtyDaysAgo = new Date();
                    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                    return reviewDate > thirtyDaysAgo;
                  }).length
                }
              </p>
            </div>
            <Calendar className="h-6 w-6 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Rating Distribution */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Rating Distribution
        </h3>
        <div className="space-y-3">
          {[5, 4, 3, 2, 1].map((rating) => {
            const count = stats.ratingDistribution[rating] || 0;
            const percentage =
              stats.totalReviews > 0 ? (count / stats.totalReviews) * 100 : 0;

            return (
              <div key={rating} className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 w-16">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {rating}
                  </span>
                  <Star className="h-4 w-4 text-yellow-400 fill-current" />
                </div>
                <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-yellow-400 h-2 rounded-full"
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
                <div className="w-12 text-right">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reviews List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            All Reviews ({reviews.length})
          </h3>
        </div>

        <div className="p-6">
          {reviews.length > 0 ? (
            <div className="space-y-6">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          {review.reviewer?.full_name || "Anonymous Patient"}
                        </h4>
                        <div className="flex items-center space-x-2">
                          <div className="flex">
                            {renderStars(review.rating)}
                          </div>
                          <span
                            className={`text-sm font-medium ${getRatingColor(
                              review.rating
                            )}`}
                          >
                            {review.rating}/5
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="h-4 w-4 mr-1" />
                      {formatDate(review.created_at)}
                    </div>
                  </div>

                  {review.comment && (
                    <div className="mt-3">
                      <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                        "{review.comment}"
                      </p>
                    </div>
                  )}

                  {review.related_appointment && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Appointment:</span>{" "}
                        {formatDate(
                          review.related_appointment.appointment_date
                        )}{" "}
                        at {review.related_appointment.appointment_time}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Star className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No Reviews Yet
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                You haven't received any patient reviews yet. Keep providing
                excellent care!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reviews;
