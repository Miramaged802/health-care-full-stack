import React from "react";

const LoadingSpinner = ({
  size = "md",
  color = "primary",
  text = "Loading...",
  className = "",
}) => {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
    xl: "h-16 w-16",
  };

  const colorClasses = {
    primary: "border-primary",
    secondary: "border-secondary",
    accent: "border-accent",
    gray: "border-gray-400",
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="text-center">
        <div
          className={`animate-spin rounded-full border-t-2 border-b-2 ${colorClasses[color]} ${sizeClasses[size]} mx-auto mb-2`}
        />
        {text && (
          <p className="text-gray-600 dark:text-gray-400 text-sm">{text}</p>
        )}
      </div>
    </div>
  );
};

export default LoadingSpinner;
