import { useState, useEffect } from "react";
import { X, Send, User, MessageSquare, AlertCircle } from "lucide-react";
import { dbService } from "../../../lib/supabase.js";

const NewMessageForm = ({
  isOpen,
  onClose,
  onSuccess,
  senderId,
  senderRole,
}) => {
  const [formData, setFormData] = useState({
    recipientId: "",
    recipientRole: "",
    subject: "",
    message: "",
    priority: "normal",
  });
  const [recipients, setRecipients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const priorities = [
    { value: "low", label: "Low Priority", color: "text-green-600" },
    { value: "normal", label: "Normal", color: "text-blue-600" },
    { value: "high", label: "High Priority", color: "text-orange-600" },
    { value: "urgent", label: "Urgent", color: "text-red-600" },
  ];

  // Load doctors and nurses when component mounts
  useEffect(() => {
    if (isOpen) {
      loadDoctorsAndNurses();
    }
  }, [isOpen]);

  // Load recipients when recipient role changes
  useEffect(() => {
    if (isOpen && formData.recipientRole) {
      loadRecipients();
    }
  }, [isOpen, formData.recipientRole, senderId, doctors, nurses, patients]);

  const loadDoctorsAndNurses = async () => {
    try {
      const [doctorsData, nursesData] = await Promise.all([
        dbService.getAllDoctors(),
        dbService.getAllNurses(),
      ]);

      setDoctors(doctorsData || []);
      setNurses(nursesData || []);
    } catch (error) {
      console.error("Error loading doctors and nurses:", error);
      setDoctors([]);
      setNurses([]);
    }
  };

  const loadRecipients = async () => {
    try {
      let recipientsList = [];

      if (!formData.recipientRole) {
        return;
      }

      if (formData.recipientRole === "doctor") {
        // Use doctors from state, filter out current user
        recipientsList = doctors
          .filter((d) => d.id !== senderId)
          .map((d) => ({
            id: d.id,
            name: d.full_name,
            email: d.email,
            role: "doctor",
            type: "Doctor",
            specialization: d.specialization,
          }));
      } else if (formData.recipientRole === "nurse") {
        // Use nurses from state, filter out current user
        recipientsList = nurses
          .filter((n) => n.id !== senderId)
          .map((n) => ({
            id: n.id,
            name: n.full_name,
            email: n.email,
            role: "nurse",
            type: "Nurse",
            department: n.department,
          }));
      } else if (formData.recipientRole === "patient") {
        // Load patients based on appointments/requests
        try {
          const appointments = await dbService.getAppointments(
            senderId,
            senderRole
          );
          const uniquePatients =
            appointments?.reduce((acc, apt) => {
              if (apt.patient && !acc.find((p) => p.id === apt.patient_id)) {
                acc.push({
                  id: apt.patient_id,
                  name: apt.patient.full_name,
                  email: apt.patient.email,
                  role: "patient",
                  type: "Patient",
                });
              }
              return acc;
            }, []) || [];
          recipientsList = uniquePatients;
        } catch (error) {
          console.error("Error loading patients:", error);
          recipientsList = [];
        }
      }

      setRecipients(recipientsList);
    } catch (error) {
      console.error("Error loading recipients:", error);
      setRecipients([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Create message data with all required fields
      const messageData = {
        sender_id: senderId,
        sender_role: senderRole,
        recipient_id: formData.recipientId,
        recipient_role: formData.recipientRole,
        subject: formData.subject,
        message: formData.message,
        priority: formData.priority,
        status: "sent",
        is_read: false,
        sent_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Use enhanced service for message creation
      console.log("Sending message:", messageData);
      let result;
      try {
        // Try using enhanced service first
        const { nurseService } = await import("../../../lib/nurseService.js");
        result = await nurseService.createNurseMessageEnhanced(
          messageData,
          senderId
        );
      } catch (enhancedError) {
        console.warn(
          "Enhanced service failed, using basic service:",
          enhancedError
        );
        result = await dbService.createMessage(messageData);
      }

      if (result) {
        onSuccess && onSuccess(result);
        onClose();
        // Reset form
        setFormData({
          recipientId: "",
          recipientRole: "",
          subject: "",
          message: "",
          priority: "normal",
        });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setError(error.message || "Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Reset recipient when role changes
    if (field === "recipientRole") {
      setFormData((prev) => ({
        ...prev,
        recipientId: "",
      }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            New Message
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-200 text-sm">
              {error}
            </div>
          )}

          {/* Recipient Role and Recipient */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Send To *
              </label>
              <select
                value={formData.recipientRole}
                onChange={(e) => handleChange("recipientRole", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select Recipient Type</option>
                {senderRole === "doctor" && (
                  <>
                    <option value="patient">Patients</option>
                    <option value="nurse">Nurses</option>
                    <option value="doctor">Other Doctors</option>
                  </>
                )}
                {senderRole === "nurse" && (
                  <>
                    <option value="patient">Patients</option>
                    <option value="doctor">Doctors</option>
                    <option value="nurse">Other Nurses</option>
                  </>
                )}
                {senderRole === "patient" && (
                  <>
                    <option value="doctor">My Doctors</option>
                    <option value="nurse">My Nurses</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <User className="h-4 w-4 inline mr-1" />
                Recipient *
              </label>
              <select
                value={formData.recipientId}
                onChange={(e) => handleChange("recipientId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
                disabled={!formData.recipientRole}
              >
                <option value="">
                  {!formData.recipientRole
                    ? "First select 'Send To' type..."
                    : formData.recipientRole === "doctor" &&
                      doctors.filter((d) => d.id !== senderId).length === 0
                    ? "No doctors available"
                    : formData.recipientRole === "nurse" &&
                      nurses.filter((n) => n.id !== senderId).length === 0
                    ? "No nurses available"
                    : formData.recipientRole === "patient" &&
                      recipients.length === 0
                    ? "No patients available"
                    : `Select ${formData.recipientRole}...`}
                </option>
                {formData.recipientRole === "doctor" &&
                  doctors
                    .filter((d) => d.id !== senderId)
                    .map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        Dr. {doctor.full_name} -{" "}
                        {doctor.specialization || "General Practice"}
                      </option>
                    ))}
                {formData.recipientRole === "nurse" &&
                  nurses
                    .filter((n) => n.id !== senderId)
                    .map((nurse) => (
                      <option key={nurse.id} value={nurse.id}>
                        {nurse.full_name} - {nurse.department || "General Ward"}
                      </option>
                    ))}
                {formData.recipientRole === "patient" &&
                  recipients.map((recipient) => (
                    <option key={recipient.id} value={recipient.id}>
                      {recipient.name} ({recipient.email})
                    </option>
                  ))}
              </select>
              {!formData.recipientRole && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Please select "Send To" type first
                </p>
              )}
              {formData.recipientRole === "doctor" &&
                doctors.filter((d) => d.id !== senderId).length === 0 && (
                  <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                    ❌ No doctors are currently available to receive messages
                  </p>
                )}
              {formData.recipientRole === "nurse" &&
                nurses.filter((n) => n.id !== senderId).length === 0 && (
                  <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                    ❌ No nurses are currently available to receive messages
                  </p>
                )}
              {formData.recipientRole === "patient" &&
                recipients.length === 0 && (
                  <p className="mt-1 text-xs text-red-500 dark:text-red-400">
                    ❌ No patients are currently available to receive messages
                  </p>
                )}
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <AlertCircle className="h-4 w-4 inline mr-1" />
              Priority
            </label>
            <select
              value={formData.priority}
              onChange={(e) => handleChange("priority", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {priorities.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label}
                </option>
              ))}
            </select>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Subject *
            </label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => handleChange("subject", e.target.value)}
              placeholder="Message subject"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
          </div>

          {/* Message */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <MessageSquare className="h-4 w-4 inline mr-1" />
              Message *
            </label>
            <textarea
              rows={6}
              value={formData.message}
              onChange={(e) => handleChange("message", e.target.value)}
              placeholder="Type your message here..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              required
            />
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {formData.message.length}/1000 characters
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || formData.message.length > 1000}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Message
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewMessageForm;
