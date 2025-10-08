import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  Bell,
  Check,
  X,
  Clock,
  AlertCircle,
  CheckCircle,
  Info,
  Filter,
  Search,
  Archive,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react";

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [markingRead, setMarkingRead] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadNotifications();
    }
  }, [user, showArchived]);

  const loadNotifications = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await dbService.getPaginatedNotifications(
        100,
        0,
        showArchived
      );
      setNotifications(data || []);
    } catch (error) {
      console.error("Failed to load notifications:", error);
      setError("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      setMarkingRead(notification.id);
      try {
        await dbService.markNotificationRead(notification.id);
        // Update local state
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notification.id
              ? { ...n, is_read: true, read_at: new Date().toISOString() }
              : n
          )
        );
        setError(null); // Clear any previous errors
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
        setError("Failed to mark notification as read. Please try again.");
      } finally {
        setMarkingRead(null);
      }
    }

    // Update the selected notification to reflect the read status change
    setSelectedNotification({
      ...notification,
      is_read: true,
      read_at: notification.is_read
        ? notification.read_at
        : new Date().toISOString(),
    });
  };

  const handleMarkAllRead = async () => {
    try {
      await dbService.markAllNotificationsRead();
      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          is_read: true,
          read_at: n.is_read ? n.read_at : new Date().toISOString(),
        }))
      );
      setError(null); // Clear any previous errors
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      setError("Failed to mark all notifications as read. Please try again.");
    }
  };

  const handleArchiveNotification = async (notificationId) => {
    try {
      await dbService.archiveNotification(notificationId);

      // Update the local state to mark as archived
      setNotifications((prev) => {
        const updatedNotifications = prev.map((n) =>
          n.id === notificationId
            ? {
                ...n,
                is_archived: true,
                archived_at: new Date().toISOString(),
              }
            : n
        );

        // Filter the list based on showArchived setting
        if (showArchived) {
          // If showing archived, keep all notifications (including the newly archived one)
          return updatedNotifications;
        } else {
          // If not showing archived, filter out archived notifications
          return updatedNotifications.filter((n) => !n.is_archived);
        }
      });

      // Close modal if the archived notification was selected
      if (selectedNotification?.id === notificationId) {
        setSelectedNotification(null);
      }

      // Show success message
      setError(null);
    } catch (error) {
      console.error("Failed to archive notification:", error);
      setError("Failed to archive notification. Please try again.");
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    if (
      window.confirm(
        "Are you sure you want to permanently delete this notification?"
      )
    ) {
      try {
        await dbService.deleteNotification(notificationId);
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
        if (selectedNotification?.id === notificationId) {
          setSelectedNotification(null);
        }
        setError(null); // Clear any previous errors
      } catch (error) {
        console.error("Failed to delete notification:", error);
        setError("Failed to delete notification. Please try again.");
      }
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case "error":
        return <X className="h-5 w-5 text-red-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;

    return date.toLocaleDateString();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Filter notifications based on search and filters
  const filteredNotifications = notifications.filter((notification) => {
    const matchesSearch =
      notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notification.message.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType =
      filterType === "all" || notification.type === filterType;
    const matchesCategory =
      filterCategory === "all" || notification.category === filterCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const totalCount = notifications.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Notifications
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Manage all your notifications and stay updated
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={loadNotifications}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            title="Refresh notifications"
          >
            <RefreshCw className="h-5 w-5" />
          </button>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center text-sm"
            >
              <Check className="h-4 w-4 mr-2" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Notifications
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {totalCount}
              </p>
            </div>
            <Bell className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Unread</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {unreadCount}
              </p>
            </div>
            <EyeOff className="h-6 w-6 text-red-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Read</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {totalCount - unreadCount}
              </p>
            </div>
            <Eye className="h-6 w-6 text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                This Week
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {
                  notifications.filter((n) => {
                    const weekAgo = new Date();
                    weekAgo.setDate(weekAgo.getDate() - 7);
                    return new Date(n.created_at) >= weekAgo;
                  }).length
                }
              </p>
            </div>
            <Clock className="h-6 w-6 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Type Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
          >
            <option value="all">All Types</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>

          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
          >
            <option value="all">All Categories</option>
            <option value="general">General</option>
            <option value="care_request">Care Request</option>
            <option value="message">Message</option>
            <option value="shift">Shift</option>
            <option value="report">Report</option>
          </select>

          {/* Archive Toggle */}
          <button
            onClick={() => setShowArchived(!showArchived)}
            className={`px-4 py-2 rounded-lg flex items-center ${
              showArchived
                ? "bg-gray-600 text-white"
                : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            }`}
          >
            <Archive className="h-4 w-4 mr-2" />
            {showArchived ? "Hide Archived" : "Show Archived"}
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          {error && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800 rounded-lg">
              {error}
            </div>
          )}

          {filteredNotifications.length > 0 ? (
            <div className="space-y-4">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`border rounded-lg p-4 transition-colors cursor-pointer ${
                    notification.is_read
                      ? "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                      : "border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30"
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-2">
                        <h3
                          className={`text-lg font-semibold ${
                            notification.is_read
                              ? "text-gray-900 dark:text-white"
                              : "text-gray-900 dark:text-white font-bold"
                          }`}
                        >
                          {notification.title}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {formatTimeAgo(notification.created_at)}
                          </span>
                          {!notification.is_read && (
                            <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                        {notification.message}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <span className="inline-block px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded">
                            {notification.category.replace("_", " ")}
                          </span>
                          <span
                            className={`inline-block px-2 py-1 text-xs rounded ${
                              notification.type === "success"
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                : notification.type === "warning"
                                ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                                : notification.type === "error"
                                ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            }`}
                          >
                            {notification.type}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {markingRead === notification.id && (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-500"></div>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleArchiveNotification(notification.id);
                            }}
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            title="Archive notification"
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNotification(notification.id);
                            }}
                            className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                            title="Delete notification"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {searchTerm || filterType !== "all" || filterCategory !== "all"
                  ? "No notifications match your filters"
                  : showArchived
                  ? "No archived notifications"
                  : "No notifications yet"}
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                {searchTerm || filterType !== "all" || filterCategory !== "all"
                  ? "Try adjusting your search terms or filters"
                  : showArchived
                  ? "Archived notifications will appear here"
                  : "New notifications will appear here when they arrive"}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Notification Detail Modal */}
      {selectedNotification && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 rounded-t-xl">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  {getNotificationIcon(selectedNotification.type)}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      {selectedNotification.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {formatDate(selectedNotification.created_at)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedNotification(null)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Message */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                  Message
                </h4>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <p className="text-gray-900 dark:text-white whitespace-pre-wrap">
                    {selectedNotification.message}
                  </p>
                </div>
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Type
                  </h4>
                  <span
                    className={`inline-block px-3 py-1 text-sm rounded-full ${
                      selectedNotification.type === "success"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : selectedNotification.type === "warning"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : selectedNotification.type === "error"
                        ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    }`}
                  >
                    {selectedNotification.type}
                  </span>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Category
                  </h4>
                  <span className="inline-block px-3 py-1 text-sm bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-full">
                    {selectedNotification.category.replace("_", " ")}
                  </span>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Status
                  </h4>
                  <span
                    className={`inline-block px-3 py-1 text-sm rounded-full ${
                      selectedNotification.is_read
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}
                  >
                    {selectedNotification.is_read ? "Read" : "Unread"}
                  </span>
                </div>
                {selectedNotification.read_at && (
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                      Read At
                    </h4>
                    <p className="text-gray-900 dark:text-white">
                      {formatDate(selectedNotification.read_at)}
                    </p>
                  </div>
                )}
              </div>

              {/* Action URL */}
              {selectedNotification.action_url && (
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Action URL
                  </h4>
                  <a
                    href={selectedNotification.action_url}
                    className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300 underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {selectedNotification.action_url}
                  </a>
                </div>
              )}

              {/* Metadata JSON */}
              {selectedNotification.metadata &&
                Object.keys(selectedNotification.metadata).length > 0 && (
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                      Additional Data
                    </h4>
                    <pre className="text-sm text-gray-700 dark:text-gray-300 overflow-x-auto">
                      {JSON.stringify(selectedNotification.metadata, null, 2)}
                    </pre>
                  </div>
                )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-6 rounded-b-xl">
              <div className="flex justify-between">
                <div className="flex space-x-3">
                  <button
                    onClick={() =>
                      handleArchiveNotification(selectedNotification.id)
                    }
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors flex items-center"
                  >
                    <Archive className="h-4 w-4 mr-2" />
                    Archive
                  </button>
                  <button
                    onClick={() =>
                      handleDeleteNotification(selectedNotification.id)
                    }
                    className="px-4 py-2 bg-red-100 hover:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-700 dark:text-red-200 rounded-lg font-medium transition-colors flex items-center"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </button>
                </div>
                <button
                  onClick={() => setSelectedNotification(null)}
                  className="px-6 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
