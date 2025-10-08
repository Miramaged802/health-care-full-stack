import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import PhotoUpload from "../../../../components/common/PhotoUpload.jsx";
import { Save, User } from "lucide-react";

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [profileData, setProfileData] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    avatar_url: "",
    address: "",
    emergency_contact: "",
    emergency_phone: "",
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);

  useEffect(() => {
    if (user?.id) {
      setProfileData({
        full_name: user.full_name || "",
        email: user.email || "",
        phone: user.phone || "",
        date_of_birth: user.date_of_birth || "",
        avatar_url: user.avatar_url || "",
        address: user.address || "",
        emergency_contact: user.emergency_contact || "",
        emergency_phone: user.emergency_phone || "",
      });
    }
  }, [user]);

  const handlePhotoUpload = async (file) => {
    setPhotoUploading(true);
    try {
      const result = await dbService.uploadProfilePhoto(user.id, file);

      console.log("Photo upload result:", result);

      if (result?.profile) {
        await updateProfile(result.profile);
      }

      setProfileMessage("Photo uploaded successfully!");
      setTimeout(() => setProfileMessage(""), 3000);
    } catch (error) {
      console.error("Photo upload error:", error);
      alert(error.message || "Failed to upload photo");
    } finally {
      setPhotoUploading(false);
    }
  };

  const handlePhotoDelete = async () => {
    try {
      const result = await dbService.deleteProfilePhoto(
        user.id,
        user.avatar_url
      );

      console.log("Photo delete result:", result);

      if (result) {
        await updateProfile(result);
      }

      setProfileMessage("Photo deleted successfully!");
      setTimeout(() => setProfileMessage(""), 3000);
    } catch (error) {
      console.error("Photo delete error:", error);
      alert(error.message || "Failed to delete photo");
    }
  };

  const handleProfileChange = (field, value) => {
    setProfileData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMessage("");

    try {
      const updatedProfile = await dbService.updateProfile(
        user.id,
        profileData
      );

      console.log("Profile update result:", updatedProfile);

      if (updatedProfile) {
        setProfileMessage("Profile updated successfully!");
        await updateProfile(updatedProfile);
        setTimeout(() => {
          setProfileMessage("");
        }, 3000);
      }
    } catch (error) {
      console.error("Profile update error:", error);
      setProfileMessage("Failed to update profile. Please try again.");
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          My Profile
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          Patient ID: {user?.id?.slice(0, 8)}...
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
        {/* Profile Header with Photo Upload */}
        <div className="flex items-center space-x-6 mb-8">
          <div className="flex-shrink-0">
            <PhotoUpload
              currentPhotoUrl={user?.avatar_url}
              onPhotoUpload={handlePhotoUpload}
              onPhotoDelete={handlePhotoDelete}
              isLoading={photoUploading}
              size="large"
            />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {user?.full_name || "Patient"}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">{user?.email}</p>
            <div className="flex items-center mt-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                Patient
              </span>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                Member since {new Date(user?.created_at).getFullYear()}
              </span>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleProfileSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                value={profileData.full_name}
                onChange={(e) =>
                  handleProfileChange("full_name", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                placeholder="Enter your full name"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Email Address *
              </label>
              <input
                type="email"
                value={profileData.email}
                onChange={(e) => handleProfileChange("email", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                placeholder="Enter your email"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={profileData.phone}
                onChange={(e) => handleProfileChange("phone", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                placeholder="Enter your phone number"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Date of Birth
              </label>
              <input
                type="date"
                value={profileData.date_of_birth}
                onChange={(e) =>
                  handleProfileChange("date_of_birth", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Emergency Contact
              </label>
              <input
                type="text"
                value={profileData.emergency_contact}
                onChange={(e) =>
                  handleProfileChange("emergency_contact", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                placeholder="Emergency contact name"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Emergency Phone
              </label>
              <input
                type="tel"
                value={profileData.emergency_phone}
                onChange={(e) =>
                  handleProfileChange("emergency_phone", e.target.value)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all duration-200"
                placeholder="Emergency contact phone"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Address
            </label>
            <textarea
              rows={3}
              value={profileData.address}
              onChange={(e) => handleProfileChange("address", e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none transition-all duration-200"
              placeholder="Enter your full address"
            />
          </div>

          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={() => {
                setProfileData({
                  full_name: user.full_name || "",
                  email: user.email || "",
                  phone: user.phone || "",
                  date_of_birth: user.date_of_birth || "",
                  address: user.address || "",
                  emergency_contact: user.emergency_contact || "",
                  emergency_phone: user.emergency_phone || "",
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
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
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
};

export default Profile;
