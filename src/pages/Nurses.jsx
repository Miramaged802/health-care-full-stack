import React, { useState, useEffect } from "react";
import {
  Star,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Clock,
  Award,
  Users,
  Search,
  Filter,
  ChevronDown,
  Heart,
  Shield,
} from "lucide-react";
import { Link } from "react-router-dom";
import { dbService } from "../lib/supabase.js";
import PublicNavbar from "../components/navigation/PublicNavbar";
import Footer from "../components/common/Footer";

const Nurses = () => {
  const [nurses, setNurses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSpecialty, setSelectedSpecialty] = useState("All Specialties");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [filterOpen, setFilterOpen] = useState(false);

  // Available specialties for filtering
  const specialties = [
    "All Specialties",
    "Registered Nurse (RN)",
    "Licensed Practical Nurse (LPN)",
    "Critical Care Nurse",
    "Emergency Room Nurse",
    "Pediatric Nurse",
    "Operating Room Nurse",
    "Home Health Nurse",
    "Mental Health Nurse",
    "Oncology Nurse",
    "Cardiac Nurse",
    "Neonatal Nurse",
  ];

  useEffect(() => {
    loadNurses();
  }, []);

  const loadNurses = async () => {
    try {
      setLoading(true);
      console.log("🔄 Loading nurses from database...");

      // Get all users with nurse role
      const allUsers = await dbService.getAllUsers();
      console.log("📊 Total users loaded:", allUsers.length);

      const nurseUsers = allUsers.filter(
        (user) => user.role === "nurse" && user.is_active !== false
      );
      console.log("👩‍⚕️ Nurse users found:", nurseUsers.length);

      // Transform nurse data and add fallback data only for truly missing fields
      const nursesWithEnhancedData = await Promise.all(
        nurseUsers.map(async (nurse) => {
          console.log("🔍 Processing nurse:", nurse.full_name, {
            specialization: nurse.specialization,
            experience_years: nurse.experience_years,
            department: nurse.department,
          });

          // Get recent reviews for this nurse first
          let recentReviews = [];
          try {
            recentReviews = await dbService.getReviewsByTarget(
              nurse.id,
              "nurse"
            );
            console.log(`📊 Reviews for ${nurse.full_name}:`, recentReviews);
          } catch (error) {
            console.log(
              "⚠️ Could not fetch recent reviews for nurse:",
              nurse.full_name,
              error
            );
          }

          // Calculate review statistics from loaded reviews
          let reviewStats = { total_reviews: 0, average_rating: 0 };
          if (recentReviews && recentReviews.length > 0) {
            reviewStats = dbService.calculateReviewStats(recentReviews);
            console.log(
              `📊 Review stats for ${nurse.full_name}:`,
              reviewStats,
              `Type: ${typeof reviewStats}`,
              `Keys: ${Object.keys(reviewStats)}`
            );
          } else {
            // Use fallback data when no reviews available
            reviewStats = {
              total_reviews: nurse.total_reviews || 0,
              average_rating: nurse.rating || 0,
            };
          }

          return {
            ...nurse,
            // Use real review data from reviews table
            rating: reviewStats.average_rating || 0,
            reviews: reviewStats.total_reviews || 0,
            recent_reviews: recentReviews.slice(0, 3), // Get last 3 reviews
            image:
              nurse.avatar_url ||
              `https://images.pexels.com/photos/${getRandomNurseImage()}/pexels-photo-${getRandomNurseImage()}.jpeg?auto=compress&cs=tinysrgb&w=300`,
            availability: nurse.availability || getRandomAvailability(),
            consultation_fee:
              nurse.consultation_fee || 80 + Math.random() * 120,
            languages: nurse.languages_spoken || ["English", "Arabic"],
            education:
              nurse.education ||
              nurse.nursing_school ||
              getMockEducation(nurse.specialization),
            hospital_affiliations: nurse.clinic_name
              ? [nurse.clinic_name, "HealthCare Medical Center"]
              : ["HealthCare Medical Center", "City General Hospital"],
            next_available: getNextAvailableSlot(),
            specialization: nurse.specialization || "Registered Nurse (RN)",
            experience_years:
              nurse.experience_years || Math.floor(Math.random() * 15) + 3,
            bio:
              nurse.bio ||
              `Nurse ${nurse.full_name} is a dedicated ${
                nurse.specialization || "registered nurse"
              } with ${
                nurse.experience_years || 8
              }+ years of experience in patient care.`,
            // Add new fields with proper fallbacks
            clinic_name:
              nurse.clinic_name || `${nurse.full_name} Nursing Services`,
            clinic_address: nurse.clinic_address || "123 Medical Center Dr",
            nursing_school:
              nurse.nursing_school || getMockEducation(nurse.specialization),
            available_for_emergency: nurse.available_for_emergency || false,
            home_visits_available: nurse.home_visits_available !== false,
          };
        })
      );

      console.log(
        "✅ Nurses processed successfully:",
        nursesWithEnhancedData.length
      );
      setNurses(nursesWithEnhancedData);
    } catch (error) {
      console.error("❌ Error loading nurses:", error);
      // Fallback to mock data if database fails
      setNurses(getMockNurses());
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for mock data
  const getRandomNurseImage = () => {
    const imageIds = [
      5214997, 5452201, 5214995, 5452291, 6749778, 6749779, 5452293, 2379005,
    ];
    return imageIds[Math.floor(Math.random() * imageIds.length)];
  };

  const getRandomAvailability = () => {
    const days = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const selectedDays = days.sort(() => 0.5 - Math.random()).slice(0, 4);
    return selectedDays.join(", ");
  };

  const getMockEducation = (specialization) => {
    const educations = {
      "Registered Nurse (RN)": "BSN - Nursing, University of Nursing",
      "Licensed Practical Nurse (LPN)": "LPN Certificate, Nursing Institute",
      "Critical Care Nurse": "BSN - Critical Care, Medical University",
      "Emergency Room Nurse": "BSN - Emergency Nursing, Trauma Center",
      "Pediatric Nurse": "BSN - Pediatric Nursing, Children's Hospital",
      "Operating Room Nurse": "BSN - Perioperative Nursing, Surgical Institute",
      "Home Health Nurse": "BSN - Community Health, Public Health University",
      "Mental Health Nurse":
        "BSN - Psychiatric Nursing, Mental Health Institute",
      "Oncology Nurse": "BSN - Oncology Nursing, Cancer Center",
      "Cardiac Nurse": "BSN - Cardiac Nursing, Heart Institute",
      "Neonatal Nurse": "BSN - Neonatal Nursing, Maternity Hospital",
    };
    return (
      educations[specialization] || "BSN - General Nursing, Nursing University"
    );
  };

  const getNextAvailableSlot = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const hours = [8, 9, 10, 11, 14, 15, 16, 17];
    const randomHour = hours[Math.floor(Math.random() * hours.length)];
    tomorrow.setHours(randomHour, 0, 0, 0);
    return tomorrow;
  };

  const getMockNurses = () => [
    {
      id: 1,
      full_name: "Sarah Davis",
      specialization: "Registered Nurse (RN)",
      experience_years: 12,
      rating: 4.9,
      reviews: 89,
      image:
        "https://images.pexels.com/photos/5214997/pexels-photo-5214997.jpeg?auto=compress&cs=tinysrgb&w=300",
      availability: "Mon, Wed, Fri, Sat",
      consultation_fee: 120,
      languages: ["English", "Arabic"],
      education: "BSN - Nursing, University of Nursing",
      hospital_affiliations: [
        "HealthCare Medical Center",
        "City General Hospital",
      ],
      next_available: getNextAvailableSlot(),
      bio: "Nurse Sarah Davis is a dedicated registered nurse with 12+ years of experience in patient care.",
      phone: "+1-555-0004",
      email: "nurse.davis@healthcareportal.com",
    },
    {
      id: 2,
      full_name: "Maria Rodriguez",
      specialization: "Pediatric Nurse",
      experience_years: 8,
      rating: 4.8,
      reviews: 67,
      image:
        "https://images.pexels.com/photos/5452201/pexels-photo-5452201.jpeg?auto=compress&cs=tinysrgb&w=300",
      availability: "Tue, Thu, Sat",
      consultation_fee: 100,
      languages: ["English", "Spanish", "Arabic"],
      education: "BSN - Pediatric Nursing, Children's Hospital",
      hospital_affiliations: [
        "HealthCare Medical Center",
        "Children's Medical Center",
      ],
      next_available: getNextAvailableSlot(),
      bio: "Nurse Maria Rodriguez specializes in pediatric care with expertise in child health and development.",
      phone: "+1-555-0005",
      email: "nurse.rodriguez@healthcareportal.com",
    },
  ];

  // Filter and search logic
  const filteredNurses = nurses.filter((nurse) => {
    const matchesSpecialty =
      selectedSpecialty === "All Specialties" ||
      nurse.specialization === selectedSpecialty;
    const matchesSearch =
      nurse.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      nurse.specialization.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSpecialty && matchesSearch;
  });

  // Sort nurses
  const sortedNurses = [...filteredNurses].sort((a, b) => {
    switch (sortBy) {
      case "name":
        return a.full_name.localeCompare(b.full_name);
      case "rating":
        return b.rating - a.rating;
      case "experience":
        return b.experience_years - a.experience_years;
      case "fee":
        return a.consultation_fee - b.consultation_fee;
      default:
        return 0;
    }
  });

  const formatDate = (date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <>
        <PublicNavbar />
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">
              Loading nurses...
            </p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PublicNavbar />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 dashboard-scroll">
        {/* Enhanced Hero Section */}
        <div className="relative bg-gradient-to-r from-green-600 to-teal-700 dark:from-green-800 dark:to-teal-900 overflow-hidden">
          <div className="absolute inset-0 bg-black/10">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              }}
            ></div>
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                Meet Our Dedicated Nurses
              </h1>
              <p className="text-xl text-green-100 mb-8 max-w-3xl mx-auto">
                Connect with our compassionate and skilled nursing professionals
                committed to your care
              </p>

              {/* Quick Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="text-2xl font-bold text-white">
                    {nurses.length}+
                  </div>
                  <div className="text-green-200">Expert Nurses</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="text-2xl font-bold text-white">
                    {specialties.length - 1}
                  </div>
                  <div className="text-green-200">Specializations</div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                  <div className="text-2xl font-bold text-white">24/7</div>
                  <div className="text-green-200">Care Available</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search Bar */}
              <div className="flex-1 relative">
                <Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search nurses by name or specialization..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              {/* Specialty Filter */}
              <div className="relative">
                <button
                  onClick={() => setFilterOpen(!filterOpen)}
                  className="flex items-center justify-between w-full lg:w-64 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                >
                  <span className="flex items-center">
                    <Filter className="h-4 w-4 mr-2" />
                    {selectedSpecialty}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      filterOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {filterOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto">
                    {specialties.map((specialty) => (
                      <button
                        key={specialty}
                        onClick={() => {
                          setSelectedSpecialty(specialty);
                          setFilterOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors ${
                          selectedSpecialty === specialty
                            ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
                            : "text-gray-900 dark:text-white"
                        }`}
                      >
                        {specialty}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sort Options */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="name">Sort by Name</option>
                <option value="rating">Sort by Rating</option>
                <option value="experience">Sort by Experience</option>
                <option value="fee">Sort by Fee</option>
              </select>
            </div>

            {/* Active Filters */}
            {(selectedSpecialty !== "All Specialties" || searchTerm) && (
              <div className="flex flex-wrap gap-2 mt-4">
                {selectedSpecialty !== "All Specialties" && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200">
                    {selectedSpecialty}
                    <button
                      onClick={() => setSelectedSpecialty("All Specialties")}
                      className="ml-2 hover:text-green-600"
                    >
                      ×
                    </button>
                  </span>
                )}
                {searchTerm && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                    Search: "{searchTerm}"
                    <button
                      onClick={() => setSearchTerm("")}
                      className="ml-2 hover:text-gray-600"
                    >
                      ×
                    </button>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Results Count */}
          <div className="mb-6">
            <p className="text-gray-600 dark:text-gray-400">
              Showing {sortedNurses.length} of {nurses.length} nurses
              {selectedSpecialty !== "All Specialties" &&
                ` in ${selectedSpecialty}`}
            </p>
          </div>

          {/* Nurses Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {sortedNurses.map((nurse) => (
              <div
                key={nurse.id}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-all duration-300 hover:scale-105 group"
              >
                {/* Nurse Image */}
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={nurse.image}
                    alt={nurse.full_name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute top-4 right-4">
                    <span className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full text-sm font-medium text-gray-900">
                      ${Math.round(nurse.consultation_fee)}
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <span className="bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium">
                      Available
                    </span>
                  </div>
                </div>

                {/* Nurse Info */}
                <div className="p-6">
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                      {nurse.full_name}
                    </h3>
                    <p className="text-green-600 dark:text-green-400 font-medium">
                      {nurse.specialization}
                    </p>
                  </div>

                  {/* Rating and Experience */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="ml-1 text-gray-900 dark:text-white font-medium">
                        {nurse.rating > 0 ? nurse.rating.toFixed(1) : "0.0"}
                      </span>
                      <span className="ml-1 text-gray-600 dark:text-gray-400 text-sm">
                        ({nurse.reviews} reviews)
                      </span>
                    </div>
                    <div className="flex items-center text-gray-600 dark:text-gray-400 text-sm">
                      <Award className="h-4 w-4 mr-1" />
                      {nurse.experience_years} years
                    </div>
                  </div>

                  {/* Availability */}
                  <div className="flex items-center mb-4 text-gray-600 dark:text-gray-400 text-sm">
                    <Calendar className="h-4 w-4 mr-2" />
                    <span>{nurse.availability}</span>
                  </div>

                  {/* Next Available */}
                  <div className="flex items-center mb-4 text-gray-600 dark:text-gray-400 text-sm">
                    <Clock className="h-4 w-4 mr-2" />
                    <span>Next: {formatDate(nurse.next_available)}</span>
                  </div>

                  {/* Languages */}
                  <div className="flex flex-wrap gap-1 mb-4">
                    {nurse.languages.map((language, index) => (
                      <span
                        key={index}
                        className="text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded"
                      >
                        {language}
                      </span>
                    ))}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    <Link
                      to={`/dashboard?section=nurse_requests&nurse=${nurse.id}`}
                      className="flex-1 text-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors duration-200 text-sm font-medium"
                    >
                      Request Care
                    </Link>
                    <Link
                      to={`/nurse/${nurse.id}`}
                      className="flex-1 text-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors duration-200 text-sm font-medium"
                    >
                      View Profile
                    </Link>
                  </div>

                  {/* Contact Info */}
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <div className="flex items-center">
                        <Phone className="h-3 w-3 mr-1" />
                        <span>{nurse.phone}</span>
                      </div>
                      <div className="flex items-center">
                        <Mail className="h-3 w-3 mr-1" />
                        <span>{nurse.email}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* No Results Message */}
          {sortedNurses.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-500 dark:text-gray-400">
                <Heart className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-xl font-medium mb-2">No nurses found</h3>
                <p className="mb-4">
                  {searchTerm
                    ? `No nurses match your search "${searchTerm}"`
                    : `No nurses found for ${selectedSpecialty}`}
                </p>
                <button
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedSpecialty("All Specialties");
                  }}
                  className="text-green-600 hover:text-green-700 font-medium"
                >
                  Clear filters
                </button>
              </div>
            </div>
          )}

          {/* Call to Action */}
          <div className="mt-16 bg-gradient-to-r from-green-600 to-teal-700 rounded-2xl p-8 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">
              Need specialized nursing care?
            </h2>
            <p className="text-green-100 mb-6">
              Contact our support team and we'll help you find the perfect
              nursing professional for your healthcare needs.
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center px-6 py-3 bg-white text-green-600 font-semibold rounded-lg hover:bg-gray-100 transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Nurses;
