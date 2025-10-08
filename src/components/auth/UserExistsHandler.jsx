import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, LogIn, RefreshCw } from "lucide-react";

const UserExistsHandler = ({ email, onRetry }) => {
  const navigate = useNavigate();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      await onRetry();
    } catch (error) {
      console.error("Retry failed:", error);
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div className="p-6 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-400 rounded-md">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <AlertCircle className="h-5 w-5 text-red-400" />
        </div>
        <div className="ml-3 w-full">
          <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
            Account Already Exists
          </h3>
          <div className="mt-2 text-sm text-red-700 dark:text-red-300">
            <p>
              An account with the email <strong>{email}</strong> already exists
              in our system.
            </p>
          </div>
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => navigate("/login", { state: { email } })}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
            >
              <LogIn className="h-4 w-4 mr-2" />
              Go to Login
            </button>
            <button
              onClick={handleRetry}
              disabled={isRetrying}
              className="inline-flex items-center px-4 py-2 border border-red-300 dark:border-red-600 text-sm font-medium rounded-md text-red-700 dark:text-red-200 bg-white dark:bg-red-900/30 hover:bg-red-50 dark:hover:bg-red-900/50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors disabled:opacity-50"
            >
              {isRetrying ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Try Different Email
                </>
              )}
            </button>
          </div>
          <div className="mt-3 text-xs text-red-600 dark:text-red-400">
            <p>
              If you forgot your password, you can{" "}
              <button
                onClick={() =>
                  navigate("/forgot-password", { state: { email } })
                }
                className="underline hover:no-underline font-medium"
              >
                reset it here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserExistsHandler;
