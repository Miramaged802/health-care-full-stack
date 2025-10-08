import { useState, useEffect } from "react";
import { X, MessageSquare, User, Send, AlertCircle } from "lucide-react";
import { dbService, supabase } from "../../../lib/supabase.js";
import { nurseService } from "../../../lib/nurseService.js";

const NewNurseMessageForm = ({
  isOpen,
  onClose,
  onSuccess,
  senderId,
  senderRole = "nurse",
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

  const recipientRoles = [
    { value: "doctor", label: "Doctors" },
    { value: "patient", label: "Patients" },
    { value: "nurse", label: "Other Nurses" },
  ];

  // Load doctors and nurses when component mounts
  useEffect(() => {
    if (isOpen) {
      loadDoctorsAndNurses();
      // Check for reply data
      const replyData = localStorage.getItem("replyData");
      if (replyData) {
        try {
          const parsedReplyData = JSON.parse(replyData);
          setFormData((prev) => ({
            ...prev,
            ...parsedReplyData,
          }));
        } catch (error) {
          console.error("Error parsing reply data:", error);
        }
      }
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
      setDoctors([]);
      setNurses([]);
    }
  };

  const loadRecipients = async () => {
    try {
      let recipientsList = [];

      if (formData.recipientRole === "doctor") {
        // Use doctors from state
        recipientsList = doctors.map((doctor) => ({
          id: doctor.id,
          name: doctor.full_name || doctor.name || `Doctor ${doctor.id}`,
          email: doctor.email,
          role: "doctor",
          specialization: doctor.specialization,
        }));
      } else if (formData.recipientRole === "patient") {
        const allPatients = await dbService.getNursePatients(senderId);

        recipientsList = allPatients.map((patient) => {
          // Create a meaningful patient name
          let patientName;
          if (patient.patient?.full_name) {
            patientName = patient.patient.full_name;
          } else {
            const shortId = patient.patient_id
              ? patient.patient_id.slice(0, 8)
              : "unknown";
            patientName = `Patient ${shortId}`;
          }

          return {
            id: patient.patient_id,
            name: patientName,
            email: patient.patient?.email,
            role: "patient",
          };
        });
      } else if (formData.recipientRole === "nurse") {
        // Use nurses from state, filter out current user
        recipientsList = nurses
          .filter((nurse) => nurse.id !== senderId)
          .map((nurse) => ({
            id: nurse.id,
            name: nurse.full_name || nurse.name || `Nurse ${nurse.id}`,
            email: nurse.email,
            role: "nurse",
            department: nurse.department,
          }));
      }

      setRecipients(recipientsList);
    } catch (error) {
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

      // Use enhanced nurse service for message creation
      let result;
      try {
        result = await nurseService.createNurseMessageEnhanced(
          messageData,
          senderId
        );
      } catch (enhancedError) {
        const { nurseService } = await import("../../../lib/nurseService.js");
        result = await nurseService.createNurseMessage(messageData, senderId);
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
        // Clear reply data
        localStorage.removeItem("replyData");
      }
    } catch (error) {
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
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            <MessageSquare className="h-5 w-5 inline mr-2" />
            New Message
          </h2>
          <button
            onClick={() => {
              // Reset form
              setFormData({
                recipientId: "",
                recipientRole: "",
                subject: "",
                message: "",
                priority: "normal",
              });
              setError("");
              // Clear reply data
              localStorage.removeItem("replyData");
              onClose();
            }}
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
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select Recipient Type</option>
                {recipientRoles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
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
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
                disabled={!formData.recipientRole}
              >
                <option value="">
                  {!formData.recipientRole
                    ? "First select 'Send To' type..."
                    : formData.recipientRole === "doctor" &&
                      doctors.length === 0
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
                  doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      Dr.{" "}
                      {doctor.full_name || doctor.name || `Doctor ${doctor.id}`}{" "}
                      - {doctor.specialization || "General Practice"}
                    </option>
                  ))}
                {formData.recipientRole === "nurse" &&
                  nurses
                    .filter((n) => n.id !== senderId)
                    .map((nurse) => (
                      <option key={nurse.id} value={nurse.id}>
                        {nurse.full_name || nurse.name || `Nurse ${nurse.id}`} -{" "}
                        {nurse.department || "General Ward"}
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
              {formData.recipientRole === "doctor" && doctors.length === 0 && (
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
                    ❌ No patients are currently available to receive messages.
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
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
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
              placeholder="Enter message subject"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
          </div>

          {/* Message */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Message *
            </label>
            <textarea
              rows={8}
              value={formData.message}
              onChange={(e) => handleChange("message", e.target.value)}
              placeholder="Type your message here..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              required
            />
            <div className="text-right text-xs text-gray-500 dark:text-gray-400 mt-1">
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
              className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors flex items-center"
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

export default NewNurseMessageForm;
