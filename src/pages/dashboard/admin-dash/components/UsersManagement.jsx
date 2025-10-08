import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  Users,
  Plus,
  Eye,
  Phone,
  Mail,
  Calendar,
  X,
  CheckCircle,
  AlertCircle,
  Clock,
  Shield,
  User,
  MapPin,
  Briefcase,
  Award,
  GraduationCap,
  Edit,
} from "lucide-react";

const UsersManagement = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [editingValue, setEditingValue] = useState("");

  useEffect(() => {
    if (user?.id) {
      loadUsers();
    }
  }, [user]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const usersData = await dbService.getAllUsers();
      setUsers(usersData || []);
    } catch (error) {
      setActionMessage("Error loading users. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleUserStatusToggle = async (userId, currentStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      const newStatus = !currentStatus;

      // Update the profile in the database
      const result = await dbService.updateProfile(userId, {
        is_active: newStatus,
      });

      // Update local state
      setUsers((prev) =>
        prev.map((user) =>
          user.id === userId ? { ...user, is_active: newStatus } : user
        )
      );

      // Update selected user if it's the same user
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser((prev) => ({ ...prev, is_active: newStatus }));
      }

      setActionMessage(
        `User ${newStatus ? "activated" : "deactivated"} successfully!`
      );
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      setActionMessage(`Failed to update user status: ${error.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "inactive":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "on_leave":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "retired":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";
    }
  };

  const getVerificationStatusColor = (status) => {
    switch (status) {
      case "verified":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "rejected":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";
    }
  };

  const getVerificationStatusIcon = (status) => {
    switch (status) {
      case "verified":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case "rejected":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const handleStatusChange = async (userId, newStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      // Ensure the status is valid according to the schema constraint
      const validStatuses = ["active", "inactive", "on_leave", "retired"];
      if (!validStatuses.includes(newStatus)) {
        throw new Error(
          `Invalid status: ${newStatus}. Must be one of: ${validStatuses.join(
            ", "
          )}`
        );
      }

      // Update the profile in the database
      const result = await dbService.updateProfile(userId, {
        status: newStatus,
      });

      // Update local state
      setUsers((prev) =>
        prev.map((user) =>
          user.id === userId ? { ...user, status: newStatus } : user
        )
      );

      // Update selected user if it's the same user
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser((prev) => ({ ...prev, status: newStatus }));
      }

      setActionMessage(`User status updated to ${newStatus} successfully!`);
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      setActionMessage(`Failed to update status: ${error.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerificationStatusChange = async (userId, newStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      // Validate the status according to schema constraint
      const validStatuses = ["pending", "verified", "rejected"];
      if (!validStatuses.includes(newStatus)) {
        throw new Error(
          `Invalid verification status: ${newStatus}. Must be one of: ${validStatuses.join(
            ", "
          )}`
        );
      }

      // First, let's check if the user exists in our local state
      const userInState = users.find((user) => user.id === userId);

      if (!userInState) {
        throw new Error(`User with ID ${userId} not found in local state`);
      }

      // Check if the status is actually changing
      if (userInState.verification_status === newStatus) {
        setActionMessage(`User verification status is already ${newStatus}`);
        setTimeout(() => setActionMessage(""), 3000);
        return;
      }

      // Update the profile in the database
      const result = await dbService.updateProfile(userId, {
        verification_status: newStatus,
      });

      // Update local state
      setUsers((prev) =>
        prev.map((user) =>
          user.id === userId
            ? { ...user, verification_status: newStatus }
            : user
        )
      );

      // Update selected user if it's the same user
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser((prev) => ({
          ...prev,
          verification_status: newStatus,
        }));
      }

      setActionMessage(
        `User verification status updated to ${newStatus} successfully!`
      );
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      setActionMessage(
        `Failed to update verification status: ${error.message}`
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleInlineEdit = (userId, field, currentValue) => {
    setEditingField(`${userId}-${field}`);
    setEditingValue(currentValue || "");
  };

  const handleInlineSave = async (userId, field) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      // Validate the new value based on field type
      let validValues = [];
      if (field === "verification_status") {
        validValues = ["pending", "verified", "rejected"];
      } else if (field === "status") {
        validValues = ["active", "inactive", "on_leave", "retired"];
      }

      if (validValues.length > 0 && !validValues.includes(editingValue)) {
        throw new Error(
          `Invalid ${field}: ${editingValue}. Must be one of: ${validValues.join(
            ", "
          )}`
        );
      }

      // Update the profile in the database
      const updateData = { [field]: editingValue };
      const result = await dbService.updateProfile(userId, updateData);

      // Update local state
      setUsers((prev) =>
        prev.map((user) =>
          user.id === userId ? { ...user, [field]: editingValue } : user
        )
      );

      // Update selected user if it's the same user
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser((prev) => ({
          ...prev,
          [field]: editingValue,
        }));
      }

      setActionMessage(
        `User ${field} updated to ${editingValue} successfully!`
      );
      setTimeout(() => setActionMessage(""), 3000);

      // Clear editing state
      setEditingField(null);
      setEditingValue("");
    } catch (error) {
      setActionMessage(`Failed to update ${field}: ${error.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleInlineCancel = () => {
    setEditingField(null);
    setEditingValue("");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          User Management
        </h2>
      </div>

      {actionMessage && (
        <div
          className={`p-4 rounded-lg ${
            actionMessage.includes("Error") || actionMessage.includes("Failed")
              ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
              : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
          }`}
        >
          {actionMessage}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {users.map((user) => (
              <div
                key={user.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {user.full_name}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          user.role === "admin"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                            : user.role === "doctor"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : user.role === "nurse"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {user.role}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400 mb-2">
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 mr-1" />
                        {user.email}
                      </div>
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-1" />
                        {user.phone || "N/A"}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        Joined: {formatDate(user.created_at)}
                      </div>
                    </div>

                    {/* Status and Verification Status */}
                    <div className="flex items-center space-x-4 text-sm">
                      {/* Status Field */}
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-600 dark:text-gray-400">
                          Status:
                        </span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            user.status
                          )}`}
                        >
                          {user.status || "active"}
                        </span>
                      </div>

                      {/* Verification Status Field */}
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-600 dark:text-gray-400">
                          Verification:
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getVerificationStatusColor(
                            user.verification_status
                          )}`}
                        >
                          {getVerificationStatusIcon(
                            user.verification_status
                          )}
                          <span className="ml-1">
                            {user.verification_status || "pending"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() =>
                        handleUserStatusToggle(user.id, user.is_active)
                      }
                      disabled={actionLoading}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        user.is_active
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 hover:bg-green-200 dark:hover:bg-green-800"
                          : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 hover:bg-red-200 dark:hover:bg-red-800"
                      } ${
                        actionLoading
                          ? "opacity-50 cursor-not-allowed"
                          : "cursor-pointer"
                      }`}
                    >
                      {user.is_active ? "Active" : "Inactive"}
                    </button>
                    <button
                      onClick={() => {
                        setSelectedUser(user);
                        setShowUserModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {users.length === 0 && (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No users found
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Modal Header */}
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  User Details
                </h3>
                <button
                  onClick={() => {
                    setShowUserModal(false);
                    setSelectedUser(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* User Information */}
              <div className="space-y-6">
                {/* Basic Info */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Basic Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Full Name
                      </label>
                      <p className="text-gray-900 dark:text-white">
                        {selectedUser.full_name}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Email
                      </label>
                      <p className="text-gray-900 dark:text-white">
                        {selectedUser.email}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Phone
                      </label>
                      <p className="text-gray-900 dark:text-white">
                        {selectedUser.phone || "N/A"}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Role
                      </label>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          selectedUser.role === "admin"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                            : selectedUser.role === "doctor"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : selectedUser.role === "nurse"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        <Shield className="h-3 w-3 mr-1" />
                        {selectedUser.role}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status Information */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <CheckCircle className="h-5 w-5 mr-2" />
                    Status Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Account Status
                      </label>
                      <div className="mt-1">
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            selectedUser.is_active
                              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          }`}
                        >
                          {selectedUser.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Status
                      </label>
                      <div className="mt-1">
                        {editingField === `${selectedUser.id}-status` ? (
                          <div className="flex items-center space-x-2">
                            <select
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                              disabled={actionLoading}
                            >
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                              <option value="on_leave">On Leave</option>
                              <option value="retired">Retired</option>
                            </select>
                            <button
                              onClick={() =>
                                handleInlineSave(selectedUser.id, "status")
                              }
                              disabled={actionLoading}
                              className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded transition-colors disabled:opacity-50 flex items-center"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Save
                            </button>
                            <button
                              onClick={handleInlineCancel}
                              disabled={actionLoading}
                              className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm rounded transition-colors disabled:opacity-50 flex items-center"
                            >
                              <X className="h-4 w-4 mr-1" />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <span
                              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                                selectedUser.status
                              )}`}
                            >
                              {selectedUser.status || "active"}
                            </span>
                            {selectedUser.role !== "admin" && (
                              <button
                                onClick={() =>
                                  handleInlineEdit(
                                    selectedUser.id,
                                    "status",
                                    selectedUser.status
                                  )
                                }
                                disabled={actionLoading}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                title="Edit Status"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Verification Status
                      </label>
                      <div className="mt-1">
                        {editingField ===
                        `${selectedUser.id}-verification_status` ? (
                          <div className="flex items-center space-x-2">
                            <select
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                              disabled={actionLoading}
                            >
                              <option value="pending">Pending</option>
                              <option value="verified">Verified</option>
                              <option value="rejected">Rejected</option>
                            </select>
                            <button
                              onClick={() =>
                                handleInlineSave(
                                  selectedUser.id,
                                  "verification_status"
                                )
                              }
                              disabled={actionLoading}
                              className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded transition-colors disabled:opacity-50 flex items-center"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Save
                            </button>
                            <button
                              onClick={handleInlineCancel}
                              disabled={actionLoading}
                              className="px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm rounded transition-colors disabled:opacity-50 flex items-center"
                            >
                              <X className="h-4 w-4 mr-1" />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <span
                              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getVerificationStatusColor(
                                selectedUser.verification_status
                              )}`}
                            >
                              {getVerificationStatusIcon(
                                selectedUser.verification_status
                              )}
                              <span className="ml-1">
                                {selectedUser.verification_status || "pending"}
                              </span>
                            </span>
                            {selectedUser.role !== "admin" && (
                              <button
                                onClick={() =>
                                  handleInlineEdit(
                                    selectedUser.id,
                                    "verification_status",
                                    selectedUser.verification_status
                                  )
                                }
                                disabled={actionLoading}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                title="Edit Verification Status"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Professional Information */}
                {(selectedUser.role === "doctor" ||
                  selectedUser.role === "nurse") && (
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                      <Briefcase className="h-5 w-5 mr-2" />
                      Professional Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedUser.specialization && (
                        <div>
                          <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Specialization
                          </label>
                          <p className="text-gray-900 dark:text-white">
                            {selectedUser.specialization}
                          </p>
                        </div>
                      )}
                      {selectedUser.department && (
                        <div>
                          <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Department
                          </label>
                          <p className="text-gray-900 dark:text-white">
                            {selectedUser.department}
                          </p>
                        </div>
                      )}
                      {selectedUser.experience_years && (
                        <div>
                          <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Experience
                          </label>
                          <p className="text-gray-900 dark:text-white">
                            {selectedUser.experience_years} years
                          </p>
                        </div>
                      )}
                      {selectedUser.license_number && (
                        <div>
                          <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            License Number
                          </label>
                          <p className="text-gray-900 dark:text-white">
                            {selectedUser.license_number}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Account Information */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Account Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Joined Date
                      </label>
                      <p className="text-gray-900 dark:text-white">
                        {formatDate(selectedUser.created_at)}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        Last Updated
                      </label>
                      <p className="text-gray-900 dark:text-white">
                        {formatDate(selectedUser.updated_at)}
                      </p>
                    </div>
                    {selectedUser.last_login_at && (
                      <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                          Last Login
                        </label>
                        <p className="text-gray-900 dark:text-white">
                          {formatDate(selectedUser.last_login_at)}
                        </p>
                      </div>
                    )}
                    {selectedUser.bio && (
                      <div className="md:col-span-2">
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                          Bio
                        </label>
                        <p className="text-gray-900 dark:text-white mt-1">
                          {selectedUser.bio}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Actions */}
                {selectedUser.role !== "admin" && (
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                      <Award className="h-5 w-5 mr-2" />
                      Quick Actions
                    </h4>
                    <div className="flex flex-wrap gap-3">
                      {/* Primary Action - Approve Pending Users */}
                      {selectedUser.verification_status === "pending" && (
                        <button
                          onClick={() =>
                            handleVerificationStatusChange(
                              selectedUser.id,
                              "verified"
                            )
                          }
                          disabled={actionLoading}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50 flex items-center font-medium"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Approve User
                        </button>
                      )}

                      {/* Account Status Toggle */}
                      <button
                        onClick={() =>
                          handleUserStatusToggle(
                            selectedUser.id,
                            selectedUser.is_active
                          )
                        }
                        disabled={actionLoading}
                        className={`px-4 py-2 text-white text-sm rounded-lg transition-colors disabled:opacity-50 flex items-center font-medium ${
                          selectedUser.is_active
                            ? "bg-red-600 hover:bg-red-700"
                            : "bg-green-600 hover:bg-green-700"
                        }`}
                      >
                        {selectedUser.is_active ? (
                          <>
                            <X className="h-4 w-4 mr-2" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Activate
                          </>
                        )}
                      </button>

                      {/* Reject User (only if not already rejected) */}
                      {selectedUser.verification_status !== "rejected" && (
                        <button
                          onClick={() =>
                            handleVerificationStatusChange(
                              selectedUser.id,
                              "rejected"
                            )
                          }
                          disabled={actionLoading}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50 flex items-center font-medium"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => {
                    setShowUserModal(false);
                    setSelectedUser(null);
                  }}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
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

export default UsersManagement;
