import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { supabase } from "../../../../lib/supabase.js";
import PhotoUpload from "../../../../components/common/PhotoUpload.jsx";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Award,
  Edit,
  Save,
  MapPinned,
  X,
  FileText,
  CheckCircle,
  Shield,
  BookUser,
  GraduationCap,
  Building2,
  Clock,
  Languages,
  Star,
  CreditCard,
  Globe,
  ShieldCheck,
  Handshake,
  BookMarked,
  BookOpen,
  BookCheck,
  School,
  Microscope,
  Brain,
  Receipt,
  BookKey,
  Smile,
  UserRoundCog,
  Boxes,
  FlaskRound,
} from "lucide-react";

const Profile = () => {
  const { user } = useAuth();
  const [profileLoading, setProfileLoading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileData, setProfileData] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    address: "",
    department: "",
    license_number: "",
    specialization: "",
    experience_years: "",
    bio: "",
    education: "",
    consultation_fee: "",
    available_for_emergency: false,
    languages_spoken: [],
    certifications: [],
    awards: [],
    clinic_name: "",
    clinic_address: "",
    office_hours: {
      Monday: { start: "", end: "", closed: true },
      Tuesday: { start: "", end: "", closed: true },
      Wednesday: { start: "", end: "", closed: true },
      Thursday: { start: "", end: "", closed: true },
      Friday: { start: "", end: "", closed: true },
      Saturday: { start: "", end: "", closed: true },
      Sunday: { start: "", end: "", closed: true },
    },
    professional_memberships: [],
    research_interests: "",
    publications: [],
    medical_school: "",
    residency_completed: "",
    fellowship_completed: "",
    board_certifications: [],
    telemedicine_available: true,
    insurance_accepted: [],
    status: "active",
  });

  useEffect(() => {
    if (user) {
      const defaultOfficeHours = {
        Monday: { start: "", end: "", closed: true },
        Tuesday: { start: "", end: "", closed: true },
        Wednesday: { start: "", end: "", closed: true },
        Thursday: { start: "", end: "", closed: true },
        Friday: { start: "", end: "", closed: true },
        Saturday: { start: "", end: "", closed: true },
        Sunday: { start: "", end: "", closed: true },
      };

      const profileData = {
        full_name: user.full_name || "",
        email: user.email || "",
        phone: user.phone || "",
        date_of_birth: user.date_of_birth || "",
        address: user.address || "",
        department: user.department || "",
        license_number: user.license_number || "",
        specialization: user.specialization || "",
        experience_years: user.experience_years || "",
        bio: user.bio || "",
        education: user.education || "",
        consultation_fee: user.consultation_fee || "",
        available_for_emergency: user.available_for_emergency || false,
        languages_spoken: Array.isArray(user.languages_spoken)
          ? user.languages_spoken
          : [],
        certifications: Array.isArray(user.certifications)
          ? user.certifications
          : [],
        awards: Array.isArray(user.awards) ? user.awards : [],
        clinic_name: user.clinic_name || "",
        clinic_address: user.clinic_address || "",
        office_hours:
          user.office_hours && typeof user.office_hours === "object"
            ? { ...defaultOfficeHours, ...user.office_hours }
            : defaultOfficeHours,
        professional_memberships: Array.isArray(user.professional_memberships)
          ? user.professional_memberships
          : [],
        research_interests: user.research_interests || "",
        publications: user.publications || "",
        medical_school: user.medical_school || "",
        residency_completed: user.residency_completed || "",
        fellowship_completed: user.fellowship_completed || "",
        board_certifications: Array.isArray(user.board_certifications)
          ? user.board_certifications
          : [],
        telemedicine_available: user.telemedicine_available !== false,
        insurance_accepted: Array.isArray(user.insurance_accepted)
          ? user.insurance_accepted
          : [],
        status: user.status || "active",
        avatar_url: user.avatar_url || "",
      };

      setProfileData(profileData);
    }
  }, [user]);

  const handleProfileChange = (field, value) => {
    setProfileData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleArrayFieldChange = (field, value) => {
    if (typeof value !== "string") {
      return;
    }

    const arrayValue = value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    setProfileData((prev) => ({
      ...prev,
      [field]: arrayValue,
    }));
  };

  const handleOfficeHoursChange = (day, field, value) => {
    setProfileData((prev) => ({
      ...prev,
      office_hours: {
        ...prev.office_hours,
        [day]: {
          ...prev.office_hours[day],
          [field]: value,
        },
      },
    }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMessage("");

    try {
      const sanitizedProfileData = {
        ...profileData,
        languages_spoken: Array.isArray(profileData.languages_spoken)
          ? profileData.languages_spoken
          : [],
        certifications: Array.isArray(profileData.certifications)
          ? profileData.certifications
          : [],
        awards: Array.isArray(profileData.awards) ? profileData.awards : [],
        professional_memberships: Array.isArray(
          profileData.professional_memberships
        )
          ? profileData.professional_memberships
          : [],
        publications: profileData.publications || "",
        board_certifications: Array.isArray(profileData.board_certifications)
          ? profileData.board_certifications
          : [],
        insurance_accepted: Array.isArray(profileData.insurance_accepted)
          ? profileData.insurance_accepted
          : [],
        office_hours: profileData.office_hours,
        bio: profileData.bio || "",
        avatar_url: profileData.avatar_url || user?.avatar_url || "",
        full_name: profileData.full_name || "",
        email: profileData.email || "",
        phone: profileData.phone || "",
        address: profileData.address || "",
        department: profileData.department || "",
        license_number: profileData.license_number || "",
        specialization: profileData.specialization || "",
        experience_years: profileData.experience_years || "",
        education: profileData.education || "",
        clinic_name: profileData.clinic_name || "",
        clinic_address: profileData.clinic_address || "",
        research_interests: profileData.research_interests || "",
        medical_school: profileData.medical_school || "",
        residency_completed: profileData.residency_completed || "",
        fellowship_completed: profileData.fellowship_completed || "",
        consultation_fee: profileData.consultation_fee || "",
        available_for_emergency: profileData.available_for_emergency || false,
        telemedicine_available: profileData.telemedicine_available !== false,
        status: profileData.status || "active",
      };

      if (!sanitizedProfileData.full_name || !sanitizedProfileData.email) {
        throw new Error("Full name and email are required");
      }

      // Log the data being sent to ensure all fields are included
      console.log("📤 Submitting profile data:", {
        bio: sanitizedProfileData.bio,
        publications: sanitizedProfileData.publications,
        office_hours: sanitizedProfileData.office_hours,
        full_name: sanitizedProfileData.full_name,
        email: sanitizedProfileData.email,
      });

      const result = await updateProfile(sanitizedProfileData);
      setProfileMessage("✅ Profile updated successfully!");

      // Refresh the profile data to show the updated values
      console.log("🔄 Refreshing profile data after update");
      if (result) {
        setProfileData((prev) => ({
          ...prev,
          ...result,
        }));
      }
    } catch (error) {
      console.error("❌ Profile update error:", error);
      setProfileMessage(
        `❌ Error updating profile: ${error.message || "Unknown error"}`
      );
    } finally {
      setProfileLoading(false);
    }
  };

  const updateProfile = async (profileUpdates) => {
    try {
      console.log("🔄 Updating profile with:", profileUpdates);

      // Use the correct function from supabase.js
      const { data, error } = await supabase
        .from("profiles")
        .update(profileUpdates)
        .eq("id", user.id)
        .select()
        .single();

      if (error) {
        console.error("❌ Profile update error:", error);
        throw error;
      }

      console.log("✅ Profile updated successfully:", data);

      // Update the local profile data
      setProfileData((prev) => ({
        ...prev,
        ...profileUpdates,
      }));

      return data;
    } catch (error) {
      console.error("❌ Profile update failed:", error);
      throw error;
    }
  };

  const handlePhotoUpload = async (file) => {
    setPhotoUploading(true);

    try {
      if (!dbService || !dbService.uploadProfilePhoto) {
        throw new Error("Photo upload service not available");
      }

      const result = await dbService.uploadProfilePhoto(user.id, file);

      if (result?.profile) {
        await updateProfile(result.profile);

        if (result.url) {
          setProfileData((prev) => ({
            ...prev,
            avatar_url: result.url,
          }));
        }
      }

      setProfileMessage("✅ Photo uploaded successfully!");
      setTimeout(() => setProfileMessage(""), 3000);
    } catch (error) {
      setProfileMessage(`❌ Photo upload failed: ${error.message}`);
      setTimeout(() => setProfileMessage(""), 5000);
    } finally {
      setPhotoUploading(false);
    }
  };

  const handlePhotoDelete = async () => {
    try {
      if (!dbService || !dbService.deleteProfilePhoto) {
        throw new Error("Photo delete service not available");
      }

      const result = await dbService.deleteProfilePhoto(
        user.id,
        user.avatar_url
      );

      if (result) {
        await updateProfile(result);

        setProfileData((prev) => ({
          ...prev,
          avatar_url: null,
        }));
      }

      setProfileMessage("✅ Photo deleted successfully!");
      setTimeout(() => setProfileMessage(""), 3000);
    } catch (error) {
      setProfileMessage(`❌ Photo deletion failed: ${error.message}`);
      setTimeout(() => setProfileMessage(""), 5000);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  const renderProfile = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          My Profile
        </h2>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => {
              console.log("🔄 Manual refresh requested");
              if (user) {
                const defaultOfficeHours = {
                  Monday: { start: "", end: "", closed: true },
                  Tuesday: { start: "", end: "", closed: true },
                  Wednesday: { start: "", end: "", closed: true },
                  Thursday: { start: "", end: "", closed: true },
                  Friday: { start: "", end: "", closed: true },
                  Saturday: { start: "", end: "", closed: true },
                  Sunday: { start: "", end: "", closed: true },
                };

                const profileData = {
                  full_name: user.full_name || "",
                  email: user.email || "",
                  phone: user.phone || "",
                  date_of_birth: user.date_of_birth || "",
                  address: user.address || "",
                  department: user.department || "",
                  license_number: user.license_number || "",
                  specialization: user.specialization || "",
                  experience_years: user.experience_years || "",
                  bio: user.bio || "",
                  education: user.education || "",
                  consultation_fee: user.consultation_fee || "",
                  available_for_emergency:
                    user.available_for_emergency || false,
                  languages_spoken: Array.isArray(user.languages_spoken)
                    ? user.languages_spoken
                    : [],
                  certifications: Array.isArray(user.certifications)
                    ? user.certifications
                    : [],
                  awards: Array.isArray(user.awards) ? user.awards : [],
                  clinic_name: user.clinic_name || "",
                  clinic_address: user.clinic_address || "",
                  office_hours:
                    user.office_hours && typeof user.office_hours === "object"
                      ? { ...defaultOfficeHours, ...user.office_hours }
                      : defaultOfficeHours,
                  professional_memberships: Array.isArray(
                    user.professional_memberships
                  )
                    ? user.professional_memberships
                    : [],
                  research_interests: user.research_interests || "",
                  publications: user.publications || "",
                  medical_school: user.medical_school || "",
                  residency_completed: user.residency_completed || "",
                  fellowship_completed: user.fellowship_completed || "",
                  board_certifications: Array.isArray(user.board_certifications)
                    ? user.board_certifications
                    : [],
                  telemedicine_available: user.telemedicine_available !== false,
                  insurance_accepted: Array.isArray(user.insurance_accepted)
                    ? user.insurance_accepted
                    : [],
                  status: user.status || "active",
                  avatar_url: user.avatar_url || "",
                };
                setProfileData(profileData);
                setProfileMessage("🔄 Profile data refreshed from database");
                setTimeout(() => setProfileMessage(""), 3000);
              }
            }}
            className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors flex items-center"
          >
            <svg
              className="w-4 h-4 mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Refresh Data
          </button>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Nurse ID: {user?.id?.slice(0, 8)}...
          </div>
        </div>
      </div>

      {profileMessage && (
        <div
          className={`p-4 rounded-lg ${
            profileMessage.includes("Error")
              ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
              : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
          }`}
        >
          {profileMessage}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        {/* Profile Header */}
        <div className="flex items-center space-x-6 mb-8">
          <PhotoUpload
            currentPhotoUrl={user?.avatar_url}
            onPhotoUpload={handlePhotoUpload}
            onPhotoDelete={handlePhotoDelete}
            size="large"
            isLoading={photoUploading}
            key={`photo-upload-${photoUploading}`}
          />
          <div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {user?.full_name || "Nurse"}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">{user?.email}</p>
            <div className="flex items-center mt-2 space-x-3">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                <Shield className="h-3 w-3 mr-1" />
                Registered Nurse
              </span>
              {user?.specialization && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  {user.specialization}
                </span>
              )}
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {user?.experience_years} years experience
              </span>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleProfileSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <BookUser className="h-5 w-5 mr-2 text-green-600" />
              Basic Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="full_name"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <User className="h-4 w-4 mr-2 text-green-600" />
                  Full Name *
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  value={profileData.full_name}
                  onChange={(e) =>
                    handleProfileChange("full_name", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Mail className="h-4 w-4 mr-2 text-green-600" />
                  Email Address *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={profileData.email}
                  onChange={(e) => handleProfileChange("email", e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Enter your email"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Phone className="h-4 w-4 mr-2 text-green-600" />
                  Phone Number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={profileData.phone}
                  onChange={(e) => handleProfileChange("phone", e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Enter your phone number"
                />
              </div>

              <div>
                <label
                  htmlFor="date_of_birth"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Calendar className="h-4 w-4 mr-2 text-green-600" />
                  Date of Birth
                </label>
                <input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  value={profileData.date_of_birth}
                  onChange={(e) =>
                    handleProfileChange("date_of_birth", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="address"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <MapPin className="h-4 w-4 mr-2 text-green-600" />
                  Address
                </label>
                <input
                  id="address"
                  name="address"
                  type="text"
                  value={profileData.address}
                  onChange={(e) =>
                    handleProfileChange("address", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Enter your address"
                />
              </div>
            </div>
          </div>

          {/* Professional Information */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <FileText className="h-5 w-5 mr-2 text-green-600" />
              Professional Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="license_number"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Shield className="h-4 w-4 mr-2 text-green-600" />
                  License Number *
                </label>
                <input
                  id="license_number"
                  name="license_number"
                  type="text"
                  value={profileData.license_number}
                  onChange={(e) =>
                    handleProfileChange("license_number", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Enter your nursing license number"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="experience_years"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <FlaskRound className="h-4 w-4 mr-2 text-green-600" />
                  Years of Experience
                </label>
                <input
                  id="experience_years"
                  name="experience_years"
                  type="number"
                  min="0"
                  max="50"
                  value={profileData.experience_years}
                  onChange={(e) =>
                    handleProfileChange("experience_years", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Years of experience"
                />
              </div>

              <div>
                <label
                  htmlFor="department"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Boxes className="h-4 w-4 mr-2 text-green-600" />
                  Department/Unit
                </label>
                <select
                  id="department"
                  name="department"
                  value={profileData.department}
                  onChange={(e) =>
                    handleProfileChange("department", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                >
                  <option value="">Select department</option>
                  <option value="Emergency">Emergency Department</option>
                  <option value="ICU">Intensive Care Unit</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Surgery">Surgery</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="Oncology">Oncology</option>
                  <option value="General Medicine">General Medicine</option>
                  <option value="Maternity">Maternity</option>
                  <option value="Geriatrics">Geriatrics</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="specialization"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <UserRoundCog className="h-4 w-4 mr-2 text-green-600" />
                  Specialization
                </label>
                <input
                  id="specialization"
                  name="specialization"
                  type="text"
                  value={profileData.specialization}
                  onChange={(e) =>
                    handleProfileChange("specialization", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., Critical Care, Pediatric Nursing, etc."
                />
              </div>

              <div>
                <label
                  htmlFor="consultation_fee"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Receipt className="h-4 w-4 mr-2 text-green-600" />
                  Consultation Fee ($)
                </label>
                <input
                  id="consultation_fee"
                  name="consultation_fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={profileData.consultation_fee}
                  onChange={(e) =>
                    handleProfileChange("consultation_fee", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Enter consultation fee"
                />
              </div>

              <div>
                <label
                  htmlFor="status"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Smile className="h-4 w-4 mr-2 text-green-600" />
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={profileData.status}
                  onChange={(e) =>
                    handleProfileChange("status", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
            </div>
          </div>

          {/* Education & Training */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <GraduationCap className="h-5 w-5 mr-2 text-green-600" />
              Education & Training
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="education"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Microscope className="h-4 w-4 mr-2 text-green-600" />
                  Education
                </label>
                <input
                  id="education"
                  name="education"
                  type="text"
                  value={profileData.education}
                  onChange={(e) =>
                    handleProfileChange("education", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., BSN, MSN, RN, etc."
                />
              </div>

              <div>
                <label
                  htmlFor="medical_school"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <School className="h-4 w-4 mr-2 text-green-600" />
                  Nursing School
                </label>
                <input
                  id="medical_school"
                  name="medical_school"
                  type="text"
                  value={profileData.medical_school}
                  onChange={(e) =>
                    handleProfileChange("medical_school", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Name of nursing school"
                />
              </div>

              <div>
                <label
                  htmlFor="residency_completed"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Brain className="h-4 w-4 mr-2 text-green-600" />
                  Specialized Training
                </label>
                <input
                  id="residency_completed"
                  name="residency_completed"
                  type="text"
                  value={profileData.residency_completed}
                  onChange={(e) =>
                    handleProfileChange("residency_completed", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Specialized training completed"
                />
              </div>

              <div>
                <label
                  htmlFor="fellowship_completed"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <BookKey className="h-4 w-4 mr-2 text-green-600" />
                  Advanced Certification
                </label>
                <input
                  id="fellowship_completed"
                  name="fellowship_completed"
                  type="text"
                  value={profileData.fellowship_completed}
                  onChange={(e) =>
                    handleProfileChange("fellowship_completed", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Advanced certifications"
                />
              </div>
            </div>
          </div>

          {/* Clinic Information */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Building2 className="h-5 w-5 mr-2 text-green-600" />
              Clinic Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="clinic_name"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <MapPin className="h-4 w-4 mr-2 text-green-600" />
                  Clinic Name
                </label>
                <input
                  id="clinic_name"
                  name="clinic_name"
                  type="text"
                  value={profileData.clinic_name}
                  onChange={(e) =>
                    handleProfileChange("clinic_name", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Name of your clinic"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="clinic_address"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <MapPinned className="h-4 w-4 mr-2 text-green-600" />
                  Clinic Address
                </label>
                <input
                  id="clinic_address"
                  name="clinic_address"
                  type="text"
                  value={profileData.clinic_address}
                  onChange={(e) =>
                    handleProfileChange("clinic_address", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="Clinic address"
                />
              </div>
            </div>
          </div>

          {/* Office Hours */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Clock className="h-5 w-5 mr-2 text-green-600" />
              Office Hours
            </h4>
            <div className="space-y-4">
              {/* Quick Setup Options */}
              <div className="flex flex-wrap gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    const weekdays = [
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                    ];
                    const newOfficeHours = { ...profileData.office_hours };
                    weekdays.forEach((day) => {
                      newOfficeHours[day] = {
                        start: "09:00",
                        end: "17:00",
                        closed: false,
                      };
                    });
                    newOfficeHours["Saturday"] = {
                      start: "09:00",
                      end: "13:00",
                      closed: false,
                    };
                    newOfficeHours["Sunday"] = {
                      start: "",
                      end: "",
                      closed: true,
                    };
                    setProfileData((prev) => ({
                      ...prev,
                      office_hours: newOfficeHours,
                    }));
                  }}
                  className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors"
                >
                  Standard Hours (Mon-Fri 9-5, Sat 9-1, Sun Closed)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const days = [
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday",
                      "Sunday",
                    ];
                    const newOfficeHours = { ...profileData.office_hours };
                    days.forEach((day) => {
                      newOfficeHours[day] = {
                        start: "08:00",
                        end: "18:00",
                        closed: false,
                      };
                    });
                    setProfileData((prev) => ({
                      ...prev,
                      office_hours: newOfficeHours,
                    }));
                  }}
                  className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors"
                >
                  Extended Hours (All Days 8-6)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const days = [
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday",
                      "Sunday",
                    ];
                    const newOfficeHours = { ...profileData.office_hours };
                    days.forEach((day) => {
                      newOfficeHours[day] = {
                        start: "",
                        end: "",
                        closed: true,
                      };
                    });
                    setProfileData((prev) => ({
                      ...prev,
                      office_hours: newOfficeHours,
                    }));
                  }}
                  className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
                >
                  Set All Closed
                </button>
              </div>

              {/* Individual Day Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday",
                  "Saturday",
                  "Sunday",
                ].map((day) => (
                  <div
                    key={day}
                    className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {day}
                      </label>
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id={`closed-${day}`}
                          checked={
                            profileData.office_hours?.[day]?.closed || false
                          }
                          onChange={(e) =>
                            handleOfficeHoursChange(
                              day,
                              "closed",
                              e.target.checked
                            )
                          }
                          className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                        />
                        <label
                          htmlFor={`closed-${day}`}
                          className="ml-2 text-xs text-gray-600 dark:text-gray-400"
                        >
                          Closed
                        </label>
                      </div>
                    </div>

                    {!profileData.office_hours?.[day]?.closed && (
                      <div className="space-y-2">
                        <div>
                          <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                            Start Time
                          </label>
                          <input
                            id={`office_hours_${day}_start`}
                            name={`office_hours_${day}_start`}
                            type="time"
                            value={profileData.office_hours?.[day]?.start || ""}
                            onChange={(e) =>
                              handleOfficeHoursChange(
                                day,
                                "start",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                            End Time
                          </label>
                          <input
                            id={`office_hours_${day}_end`}
                            name={`office_hours_${day}_end`}
                            type="time"
                            value={profileData.office_hours?.[day]?.end || ""}
                            onChange={(e) =>
                              handleOfficeHoursChange(
                                day,
                                "end",
                                e.target.value
                              )
                            }
                            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          />
                        </div>
                      </div>
                    )}

                    {profileData.office_hours?.[day]?.closed && (
                      <div className="text-sm text-gray-500 dark:text-gray-400 italic">
                        Office closed on {day}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Services & Availability */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
              Services & Availability
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="available_for_emergency"
                  checked={profileData.available_for_emergency}
                  onChange={(e) =>
                    handleProfileChange(
                      "available_for_emergency",
                      e.target.checked
                    )
                  }
                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                />
                <label
                  htmlFor="available_for_emergency"
                  className="ml-2 block text-sm text-gray-700 dark:text-gray-300"
                >
                  Available for Emergency Calls
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="telemedicine_available"
                  checked={profileData.telemedicine_available}
                  onChange={(e) =>
                    handleProfileChange(
                      "telemedicine_available",
                      e.target.checked
                    )
                  }
                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                />
                <label
                  htmlFor="telemedicine_available"
                  className="ml-2 block text-sm text-gray-700 dark:text-gray-300"
                >
                  Telemedicine Available
                </label>
              </div>
            </div>
          </div>

          {/* Languages */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Languages className="h-5 w-5 mr-2 text-green-600" />
              Languages Spoken
            </h4>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="languages_spoken"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Globe className="h-4 w-4 mr-2 text-green-600" />
                  Languages (comma-separated)
                </label>
                <input
                  id="languages_spoken"
                  name="languages_spoken"
                  type="text"
                  value={
                    Array.isArray(profileData.languages_spoken)
                      ? profileData.languages_spoken.join(", ")
                      : ""
                  }
                  onChange={(e) =>
                    handleArrayFieldChange("languages_spoken", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., English, Arabic, Spanish"
                />
              </div>
            </div>
          </div>

          {/* Certifications & Awards */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <ShieldCheck className="h-5 w-5 mr-2 text-green-600" />
              Certifications & Awards
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="certifications"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Star className="h-4 w-4 mr-2 text-green-600" />
                  Certifications (comma-separated)
                </label>
                <input
                  id="certifications"
                  name="certifications"
                  type="text"
                  value={
                    Array.isArray(profileData.certifications)
                      ? profileData.certifications.join(", ")
                      : ""
                  }
                  onChange={(e) =>
                    handleArrayFieldChange("certifications", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., ACLS, BLS, PALS"
                />
              </div>

              <div>
                <label
                  htmlFor="awards"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Award className="h-4 w-4 mr-2 text-green-600" />
                  Awards (comma-separated)
                </label>
                <input
                  id="awards"
                  name="awards"
                  type="text"
                  value={
                    Array.isArray(profileData.awards)
                      ? profileData.awards.join(", ")
                      : ""
                  }
                  onChange={(e) =>
                    handleArrayFieldChange("awards", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., Nurse of the Year, Excellence Award"
                />
              </div>

              <div>
                <label
                  htmlFor="board_certifications"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <BookMarked className="h-4 w-4 mr-2 text-green-600" />
                  Board Certifications (comma-separated)
                </label>
                <input
                  id="board_certifications"
                  name="board_certifications"
                  type="text"
                  value={
                    Array.isArray(profileData.board_certifications)
                      ? profileData.board_certifications.join(", ")
                      : ""
                  }
                  onChange={(e) =>
                    handleArrayFieldChange(
                      "board_certifications",
                      e.target.value
                    )
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., RN-BC, CCRN, CEN"
                />
              </div>

              <div>
                <label
                  htmlFor="professional_memberships"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Handshake className="h-4 w-4 mr-2 text-green-600" />
                  Professional Memberships (comma-separated)
                </label>
                <input
                  id="professional_memberships"
                  name="professional_memberships"
                  type="text"
                  value={
                    Array.isArray(profileData.professional_memberships)
                      ? profileData.professional_memberships.join(", ")
                      : ""
                  }
                  onChange={(e) =>
                    handleArrayFieldChange(
                      "professional_memberships",
                      e.target.value
                    )
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., ANA, AACN, ENA"
                />
              </div>
            </div>
          </div>

          {/* Insurance & Research */}
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <CreditCard className="h-5 w-5 mr-2 text-green-600" />
              Insurance & Research
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="insurance_accepted"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <Shield className="h-4 w-4 mr-2 text-green-600" />
                  Insurance Accepted (comma-separated)
                </label>
                <input
                  id="insurance_accepted"
                  name="insurance_accepted"
                  type="text"
                  value={
                    Array.isArray(profileData.insurance_accepted)
                      ? profileData.insurance_accepted.join(", ")
                      : ""
                  }
                  onChange={(e) =>
                    handleArrayFieldChange("insurance_accepted", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., Medicare, Blue Cross, Aetna"
                />
              </div>

              <div>
                <label
                  htmlFor="research_interests"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <BookOpen className="h-4 w-4 mr-2 text-green-600" />
                  Research Interests
                </label>
                <input
                  id="research_interests"
                  name="research_interests"
                  type="text"
                  value={profileData.research_interests}
                  onChange={(e) =>
                    handleProfileChange("research_interests", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                  placeholder="e.g., Patient Safety, Nursing Education"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="publications"
                  className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
                >
                  <BookCheck className="h-4 w-4 mr-2 text-green-600" />
                  Publications
                </label>
                <input
                  id="publications"
                  name="publications"
                  rows={3}
                  value={profileData.publications || ""}
                  onChange={(e) =>
                    handleProfileChange("publications", e.target.value)
                  }
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none transition-all duration-200"
                  placeholder="List your publications, research papers, journal articles, etc. (one per line or comma-separated)"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  You can separate publications with commas or put them on
                  separate lines
                </p>
              </div>
            </div>
          </div>

          {/* Professional Bio */}
          <div>
            <label
              htmlFor="bio"
              className=" text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center"
            >
              <User className="h-4 w-4 mr-2 text-green-600" />
              Professional Bio
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={4}
              value={profileData.bio}
              onChange={(e) => handleProfileChange("bio", e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none transition-all duration-200"
              placeholder="Brief description of your nursing expertise and approach to patient care..."
            />
          </div>

          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={() => {
                const defaultOfficeHours = {
                  Monday: { start: "", end: "", closed: true },
                  Tuesday: { start: "", end: "", closed: true },
                  Wednesday: { start: "", end: "", closed: true },
                  Thursday: { start: "", end: "", closed: true },
                  Friday: { start: "", end: "", closed: true },
                  Saturday: { start: "", end: "", closed: true },
                  Sunday: { start: "", end: "", closed: true },
                };

                setProfileData({
                  full_name: user.full_name || "",
                  email: user.email || "",
                  phone: user.phone || "",
                  date_of_birth: user.date_of_birth || "",
                  address: user.address || "",
                  department: user.department || "",
                  license_number: user.license_number || "",
                  specialization: user.specialization || "",
                  experience_years: user.experience_years || "",
                  bio: user.bio || "",
                  education: user.education || "",
                  consultation_fee: user.consultation_fee || "",
                  available_for_emergency:
                    user.available_for_emergency || false,
                  languages_spoken: Array.isArray(user.languages_spoken)
                    ? user.languages_spoken
                    : [],
                  certifications: Array.isArray(user.certifications)
                    ? user.certifications
                    : [],
                  awards: Array.isArray(user.awards) ? user.awards : [],
                  clinic_name: user.clinic_name || "",
                  clinic_address: user.clinic_address || "",
                  office_hours:
                    user.office_hours && typeof user.office_hours === "object"
                      ? { ...defaultOfficeHours, ...user.office_hours }
                      : defaultOfficeHours,
                  professional_memberships: Array.isArray(
                    user.professional_memberships
                  )
                    ? user.professional_memberships
                    : [],
                  research_interests: user.research_interests || "",
                  publications: user.publications || "",
                  medical_school: user.medical_school || "",
                  residency_completed: user.residency_completed || "",
                  fellowship_completed: user.fellowship_completed || "",
                  board_certifications: Array.isArray(user.board_certifications)
                    ? user.board_certifications
                    : [],
                  telemedicine_available: user.telemedicine_available !== false,
                  insurance_accepted: Array.isArray(user.insurance_accepted)
                    ? user.insurance_accepted
                    : [],
                  status: user.status || "active",
                  avatar_url: user.avatar_url || "",
                });
                setProfileMessage("");
              }}
              className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={profileLoading}
              className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors flex items-center"
            >
              {profileLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Profile
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return renderProfile();
};

export default Profile;
