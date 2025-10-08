import { useState, useRef } from "react";
import { Camera, Upload, X, User } from "lucide-react";

const PhotoUpload = ({
  currentPhotoUrl,
  onPhotoUpload,
  onPhotoDelete,
  isLoading = false,
  size = "large", // 'small', 'medium', 'large'
}) => {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const sizeClasses = {
    small: "w-16 h-16",
    medium: "w-24 h-24",
    large: "w-32 h-32",
  };

  const handleFileSelect = async (file) => {
    if (!file) return;

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      alert(
        "Please upload a JPEG, PNG, or WebP image. / يرجى تحميل صورة بصيغة JPEG أو PNG أو WebP"
      );
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      alert(
        "File size too large. Please upload an image smaller than 5MB. / حجم الملف كبير جداً. يرجى تحميل صورة أصغر من 5 ميجابايت"
      );
      return;
    }

    // Additional validation for image dimensions
    const img = new Image();
    const imageValidation = new Promise((resolve, reject) => {
      img.onload = () => {
        // Check minimum dimensions
        if (img.width < 100 || img.height < 100) {
          reject(
            new Error(
              "Image too small. Minimum size is 100x100 pixels. / الصورة صغيرة جداً. الحد الأدنى للحجم هو 100×100 بكسل"
            )
          );
          return;
        }

        // Check maximum dimensions
        if (img.width > 2048 || img.height > 2048) {
          reject(
            new Error(
              "Image too large. Maximum size is 2048x2048 pixels. / الصورة كبيرة جداً. الحد الأقصى للحجم هو 2048×2048 بكسل"
            )
          );
          return;
        }

        resolve();
      };

      img.onerror = () => {
        reject(new Error("Invalid image file. / ملف صورة غير صالح"));
      };
    });

    setUploading(true);
    try {
      // Create object URL for validation
      const objectURL = URL.createObjectURL(file);
      img.src = objectURL;

      // Wait for image validation
      await imageValidation;

      // Clean up object URL
      URL.revokeObjectURL(objectURL);

      if (onPhotoUpload) {
        await onPhotoUpload(file);
      }
    } catch (error) {
      console.error("Upload error:", error);

      // Show bilingual error message with better formatting
      let errorMessage =
        error.message || "Failed to upload photo. Please try again.";

      // Add Arabic translation for common errors
      if (errorMessage.includes("Storage bucket not found")) {
        errorMessage += "\n\n📋 يرجى إعداد تخزين الملفات في قاعدة البيانات";
      } else if (errorMessage.includes("not allowed")) {
        errorMessage += "\n\n🚫 غير مسموح برفع الملف";
      } else if (errorMessage.includes("too large")) {
        errorMessage += "\n\n📏 حجم الملف كبير جداً";
      } else if (errorMessage.includes("Invalid file type")) {
        errorMessage += "\n\n📂 نوع الملف غير صالح";
      } else {
        errorMessage += "\n\n❌ فشل في تحميل الصورة. يرجى المحاولة مرة أخرى";
      }

      alert(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete your profile photo?")) {
      try {
        if (onPhotoDelete) {
          await onPhotoDelete();
        }
      } catch (error) {
        console.error("Delete error:", error);
        alert(error.message || "Failed to delete photo. Please try again.");
      }
    }
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Photo Display/Upload Area */}
      <div
        className={`${
          sizeClasses[size]
        } rounded-full border-4 border-gray-200 dark:border-gray-600 overflow-hidden bg-gray-100 dark:bg-gray-800 relative group cursor-pointer transition-all duration-200 hover:border-blue-400 dark:hover:border-blue-500 ${
          dragOver ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" : ""
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        {currentPhotoUrl ? (
          <>
            <img
              src={currentPhotoUrl}
              alt="Profile"
              className="w-full h-full object-cover"
            />
            {/* Delete Button Overlay */}
            {!isLoading && !uploading && (
              <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                  }}
                  className="text-white hover:text-red-300 transition-colors"
                  title="Delete photo"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
            {uploading || isLoading ? (
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            ) : (
              <User
                className={`${
                  size === "large"
                    ? "h-12 w-12"
                    : size === "medium"
                    ? "h-8 w-8"
                    : "h-6 w-6"
                }`}
              />
            )}
          </div>
        )}

        {/* Upload Overlay */}
        {!currentPhotoUrl && !uploading && !isLoading && (
          <div className="absolute inset-0 bg-black bg-opacity-30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <Camera className="h-6 w-6 text-white" />
          </div>
        )}
      </div>

      {/* Upload Instructions */}
      <div className="text-center">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || isLoading}
          className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {uploading || isLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
              Uploading...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              {currentPhotoUrl ? "Change Photo" : "Upload Photo"}
            </>
          )}
        </button>

        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          JPG, PNG or WebP. Max 5MB.
        </p>

        {dragOver && (
          <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">
            Drop your image here!
          </p>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleFileInputChange}
        className="hidden"
      />
    </div>
  );
};

export default PhotoUpload;
