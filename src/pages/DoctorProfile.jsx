import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.jsx";
import { dbService } from "../lib/supabase.js";
import PublicNavbar from "../components/navigation/PublicNavbar";
import Footer from "../components/common/Footer";
import {
  Star,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Clock,
  Award,
  User,
  ArrowLeft,
  Shield,
  CheckCircle,
  AlertCircle,
  Heart,
  BookOpen,
  GraduationCap,
  Building,
  Globe,
  CreditCard,
  Video,
  Clock3,
  FileText,
  Users,
  MessageSquare,
} from "lucide-react";

const DoctorProfile = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState(null);

  useEffect(() => {
    loadDoctorProfile();
  }, [id]);

  const loadDoctorProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get doctor profile
      const doctorData = await dbService.getProfile(id);

      if (!doctorData || doctorData.role !== "doctor") {
        setError("Doctor not found");
        return;
      }

      // Get review statistics
      let stats = { total_reviews: 0, average_rating: 0 };
      let recentReviews = [];

      try {
        recentReviews = await dbService.getReviewsByTarget(id, "doctor");
        // Calculate stats from loaded reviews since database function doesn't exist
        stats = dbService.calculateReviewStats(recentReviews);
      } catch (error) {
        console.log("Could not load reviews:", error);
        // Use fallback data when reviews can't be loaded
        stats = {
          total_reviews: doctorData.total_reviews || 0,
          average_rating: doctorData.rating || 0,
        };
      }

      setDoctor(doctorData);
      setReviewStats(stats);
      setReviews(recentReviews);
    } catch (error) {
      console.error("Error loading doctor profile:", error);
      setError("Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = () => {
    if (!user) {
      navigate("/login", {
        state: {
          message: "Please log in to book an appointment",
          redirectTo: `/doctor/${id}`,
        },
      });
      return;
    }

    if (user.role !== "patient") {
      alert("Only patients can book appointments.");
      return;
    }

    navigate("/dashboard", {
      state: {
        section: "appointments",
        doctor: id,
        doctorName: doctor?.full_name,
      },
    });
  };

  const formatDate = (date) => {
    if (!date) return "Not specified";
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "inactive":
        return "text-red-600 bg-red-100 dark:bg-red-900/20 dark:text-red-400";
      case "on_leave":
        return "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-400";
    }
  };

  const getVerificationStatusIcon = (status) => {
    switch (status) {
      case "verified":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "pending":
        return <Clock3 className="h-4 w-4 text-yellow-500" />;
      case "rejected":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <>
        <PublicNavbar />
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">
              Loading doctor profile...
            </p>
          </div>
        </div>
      </>
    );
  }

  if (error || !doctor) {
    return (
      <>
        <PublicNavbar />
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {error || "Doctor not found"}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              The doctor you're looking for doesn't exist or has been removed.
            </p>
            <button
              onClick={() => navigate("/doctors")}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
            >
              Back to Doctors
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PublicNavbar />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 dashboard-scroll">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Basic Info */}
            <div className="lg:col-span-1">
              {/* Profile Card */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
                <div className="text-center mb-6">
                  <img
                    src={
                      doctor.avatar_url ||
                      `https://images.pexels.com/photos/5452293/pexels-photo-5452293.jpeg?auto=compress&cs=tinysrgb&w=300`
                    }
                    alt={doctor.full_name}
                    className="w-32 h-32 rounded-full mx-auto mb-4 object-cover border-4 border-blue-100 dark:border-blue-900"
                  />
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {doctor.full_name}
                  </h1>
                  <p className="text-blue-600 dark:text-blue-400 font-medium mb-2">
                    {doctor.specialization || "General Physician"}
                  </p>

                  {/* Rating */}
                  <div className="flex items-center justify-center mb-4">
                    <Star className="h-5 w-5 text-yellow-400 fill-current" />
                    <span className="ml-2 text-lg font-bold text-gray-900 dark:text-white">
                      {reviewStats?.average_rating?.toFixed(1) || "0.0"}
                    </span>
                    <span className="ml-2 text-gray-600 dark:text-gray-400">
                      ({reviewStats?.total_reviews || 0} reviews)
                    </span>
                  </div>

                  {/* Consultation Fee */}
                  {doctor.consultation_fee && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 mb-4">
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        ${doctor.consultation_fee}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Consultation Fee
                      </div>
                    </div>
                  )}

                  {/* Book Appointment Button */}
                  <button
                    onClick={handleBookAppointment}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-medium transition-colors mb-4"
                  >
                    Book Appointment
                  </button>

                  {/* Contact Info */}
                  <div className="space-y-3 text-left">
                    {doctor.phone && (
                      <div className="flex items-center text-gray-600 dark:text-gray-400">
                        <Phone className="h-4 w-4 mr-3" />
                        <span>{doctor.phone}</span>
                      </div>
                    )}
                    {doctor.email && (
                      <div className="flex items-center text-gray-600 dark:text-gray-400">
                        <Mail className="h-4 w-4 mr-3" />
                        <span>{doctor.email}</span>
                      </div>
                    )}
                    {doctor.clinic_address && (
                      <div className="flex items-center text-gray-600 dark:text-gray-400">
                        <MapPin className="h-4 w-4 mr-3" />
                        <span>{doctor.clinic_address}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Quick Stats
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Experience
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {doctor.experience_years || 0} years
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      License
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {doctor.license_number || "Not specified"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">
                      Department
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {doctor.department || "Not specified"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Detailed Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* About */}
              {doctor.bio && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    About Dr. {doctor.full_name.split(" ").pop()}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                    {doctor.bio}
                  </p>
                </div>
              )}

              {/* Education & Training */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <GraduationCap className="h-5 w-5 mr-2" />
                  Education & Training
                </h3>
                <div className="space-y-4">
                  {doctor.education && (
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        Education
                      </h4>
                      <p className="text-gray-600 dark:text-gray-400">
                        {doctor.education}
                      </p>
                    </div>
                  )}
                  {doctor.medical_school && (
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        Medical School
                      </h4>
                      <p className="text-gray-600 dark:text-gray-400">
                        {doctor.medical_school}
                      </p>
                    </div>
                  )}
                  {doctor.residency_completed && (
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        Residency
                      </h4>
                      <p className="text-gray-600 dark:text-gray-400">
                        {doctor.residency_completed}
                      </p>
                    </div>
                  )}
                  {doctor.fellowship_completed && (
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        Fellowship
                      </h4>
                      <p className="text-gray-600 dark:text-gray-400">
                        {doctor.fellowship_completed}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Specializations & Services */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <Shield className="h-5 w-5 mr-2" />
                  Specializations & Services
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {doctor.specialization && (
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        Specialization
                      </h4>
                      <p className="text-gray-600 dark:text-gray-400">
                        {doctor.specialization}
                      </p>
                    </div>
                  )}
                  {doctor.board_certifications &&
                    doctor.board_certifications.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Board Certifications
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {doctor.board_certifications.map((cert, index) => (
                            <span
                              key={index}
                              className="bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 px-2 py-1 rounded text-sm"
                            >
                              {cert}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  {doctor.certifications &&
                    doctor.certifications.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Certifications
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {doctor.certifications.map((cert, index) => (
                            <span
                              key={index}
                              className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 px-2 py-1 rounded text-sm"
                            >
                              {cert}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>

              {/* Languages & Insurance */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <Globe className="h-5 w-5 mr-2" />
                  Languages & Insurance
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {doctor.languages_spoken &&
                    doctor.languages_spoken.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                          Languages Spoken
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {doctor.languages_spoken.map((lang, index) => (
                            <span
                              key={index}
                              className="bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200 px-2 py-1 rounded text-sm"
                            >
                              {lang}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  {doctor.insurance_accepted &&
                    doctor.insurance_accepted.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                          Insurance Accepted
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {doctor.insurance_accepted.map((insurance, index) => (
                            <span
                              key={index}
                              className="bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 px-2 py-1 rounded text-sm"
                            >
                              {insurance}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>

              {/* Available Services */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <Shield className="h-5 w-5 mr-2" />
                  Available Services
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-3" />
                    <span className="text-gray-600 dark:text-gray-400">
                      In-person consultations
                    </span>
                  </div>
                  {doctor.telemedicine_available && (
                    <div className="flex items-center">
                      <Video className="h-4 w-4 text-blue-500 mr-3" />
                      <span className="text-gray-600 dark:text-gray-400">
                        Telemedicine available
                      </span>
                    </div>
                  )}
                  {doctor.available_for_emergency && (
                    <div className="flex items-center">
                      <AlertCircle className="h-4 w-4 text-red-500 mr-3" />
                      <span className="text-gray-600 dark:text-gray-400">
                        Emergency care
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Office Hours */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  Office Hours
                </h3>
                {doctor.office_hours ? (
                  <div className="space-y-3">
                    {Object.entries(doctor.office_hours).map(([day, hours]) => (
                      <div
                        key={day}
                        className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                      >
                        <span className="font-medium text-gray-900 dark:text-white capitalize">
                          {day}
                        </span>
                        <span className="text-gray-600 dark:text-gray-400">
                          {hours.closed ? (
                            <span className="text-red-500 font-medium">
                              Closed
                            </span>
                          ) : hours.start && hours.end ? (
                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                              {hours.start} - {hours.end}
                            </span>
                          ) : (
                            <span className="text-gray-400">Not set</span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-600 dark:text-gray-400">
                      Contact for availability
                    </p>
                  </div>
                )}
              </div>

              {/* Recent Reviews */}
              {reviews.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <Star className="h-5 w-5 mr-2" />
                    Recent Reviews
                  </h3>
                  <div className="space-y-4">
                    {reviews.slice(0, 3).map((review) => (
                      <div
                        key={review.id}
                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < review.rating
                                    ? "text-yellow-400 fill-current"
                                    : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-sm text-gray-500">
                            {new Date(review.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {review.title && (
                          <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                            {review.title}
                          </h4>
                        )}
                        {review.comment && (
                          <p className="text-gray-600 dark:text-gray-400 text-sm">
                            {review.comment}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-2">
                          - {review.reviewer?.full_name || "Anonymous"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default DoctorProfile;
