import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { doctorService } from "../../../../lib/doctorService.js";
import { dbService } from "../../../../lib/supabase.js";
import NewMessageForm from "../../../../components/forms/doctors/NewMessageForm.jsx";
import {
  MessageSquare,
  Plus,
  Eye,
  Calendar,
  User,
  AlertCircle,
  XCircle,
  Reply,
  Send,
  Download,
} from "lucide-react";

const Messages = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [showMessageDetails, setShowMessageDetails] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [messageFormData, setMessageFormData] = useState({
    recipientId: "",
    recipientRole: "",
    subject: "",
    message: "",
    priority: "normal",
  });
  const [activeMessageTab, setActiveMessageTab] = useState("received");

  useEffect(() => {
    if (user?.id) {
      loadMessagesData();
    }
  }, [user]);

  const loadMessagesData = async () => {
    setLoading(true);
    setError(null);
    try {
      const dashboardData = await doctorService.getDoctorDashboardData(user.id);
      setMessages(dashboardData.messages || []);
    } catch (error) {
      console.error("Error loading messages data:", error);
      setError("Failed to load messages data");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleViewMessage = (message) => {
    console.log("Viewing message:", message);
    setSelectedMessage(message);
    setShowMessageDetails(true);

    // Mark as read if it's an unread received message
    if (message.recipient_id === user?.id && !message.is_read) {
      console.log("Marking message as read:", message.id);

      // Optimistically update UI
      setMessages((prevMessages) =>
        prevMessages.map((msg) =>
          msg.id === message.id
            ? {
                ...msg,
                is_read: true,
                read_at: new Date().toISOString(),
              }
            : msg
        )
      );

      // Update in database
      dbService
        .markMessageAsRead(message.id, user.id)
        .then(() => {
          console.log("Message marked as read successfully");
        })
        .catch((error) => {
          console.error("Error marking message as read:", error);
        });
    }
  };

  const handleReplyMessage = (message) => {
    console.log("Replying to message:", message);

    // Set up reply message with proper formatting
    const replySubject = message.subject.startsWith("Re: ")
      ? message.subject
      : `Re: ${message.subject}`;

    // Pre-fill the message form
    const replyData = {
      recipientId: message.sender_id,
      recipientRole: message.sender_role,
      subject: replySubject,
      message: `\n\n--- Original Message ---\nFrom: ${
        message.sender?.full_name || "Unknown"
      }\nDate: ${formatDate(message.sent_at)}\nSubject: ${message.subject}\n\n${
        message.message
      }\n---\n\n`,
      priority: message.priority === "urgent" ? "high" : "normal",
    };

    console.log("Setting reply data:", replyData);
    setMessageFormData(replyData);

    setShowMessageDetails(false);
    setShowNewMessage(true);
  };

  const handleMessageSuccess = (newMessage) => {
    setMessages((prev) => [newMessage, ...prev]);
    setShowNewMessage(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Error Loading Messages
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadMessagesData}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const receivedMessages = messages.filter(
    (msg) => msg.recipient_id === user?.id
  );
  const sentMessages = messages.filter((msg) => msg.sender_id === user?.id);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Messages
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Communicate with patients, nurses, and other doctors
          </p>
        </div>
        <button
          onClick={() => setShowNewMessage(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Message
        </button>
      </div>

      {/* Message Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Messages
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {messages.length}
              </p>
            </div>
            <MessageSquare className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Received
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {receivedMessages.length}
              </p>
            </div>
            <Download className="h-6 w-6 text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Sent</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {sentMessages.length}
              </p>
            </div>
            <Send className="h-6 w-6 text-purple-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Unread</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">
                {receivedMessages.filter((m) => !m.is_read).length}
              </p>
            </div>
            <AlertCircle className="h-6 w-6 text-orange-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        {/* Message Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveMessageTab("received")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeMessageTab === "received"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              }`}
            >
              Received ({receivedMessages.length})
              {receivedMessages.filter((m) => !m.is_read).length > 0 && (
                <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {receivedMessages.filter((m) => !m.is_read).length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveMessageTab("sent")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeMessageTab === "sent"
                  ? "border-green-500 text-green-600 dark:text-green-400"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              }`}
            >
              Sent ({sentMessages.length})
            </button>
          </nav>
        </div>

        <div className="p-6">
          <div className="space-y-4">
            {(activeMessageTab === "received"
              ? receivedMessages
              : sentMessages
            ).map((message) => (
              <div
                key={message.id}
                className={`border rounded-lg p-4 transition-colors cursor-pointer ${
                  activeMessageTab === "received" && !message.is_read
                    ? "border-blue-200 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-900/10"
                    : message.priority === "urgent"
                    ? "border-red-200 dark:border-red-700 bg-red-50/50 dark:bg-red-900/10"
                    : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
                onClick={() => handleViewMessage(message)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {message.subject}
                      </h3>

                      {/* Message Direction Badge */}
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          activeMessageTab === "received"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                        }`}
                      >
                        {activeMessageTab === "received" ? "Received" : "Sent"}
                      </span>

                      {/* Priority Badge */}
                      {message.priority === "urgent" && (
                        <span className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
                          URGENT
                        </span>
                      )}

                      {/* Read/Unread Status */}
                      {activeMessageTab === "received" && (
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            message.is_read
                              ? "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          }`}
                        >
                          {message.is_read ? "Read" : "Unread"}
                        </span>
                      )}

                      {activeMessageTab === "received" && !message.is_read && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400 mb-2">
                      <span className="font-medium">
                        {activeMessageTab === "received" ? "From:" : "To:"}
                      </span>
                      <span>
                        {activeMessageTab === "received"
                          ? message.sender?.full_name || "Unknown Sender"
                          : message.recipient?.full_name || "Unknown Recipient"}
                      </span>
                      <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                        {activeMessageTab === "received"
                          ? message.sender?.role ||
                            message.sender_role ||
                            "Unknown"
                          : message.recipient?.role ||
                            message.recipient_role ||
                            "Unknown"}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {message.message.substring(0, 150)}
                      {message.message.length > 150 ? "..." : ""}
                    </p>

                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDate(message.sent_at || message.created_at)}
                      </div>
                      {activeMessageTab === "sent" && (
                        <span className="text-xs text-green-600 dark:text-green-400">
                          Delivered
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        message.priority === "urgent"
                          ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                          : message.priority === "high"
                          ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {message.priority}
                    </span>

                    {activeMessageTab === "received" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReplyMessage(message);
                        }}
                        className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                        title="Reply to Message"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {(activeMessageTab === "received" ? receivedMessages : sentMessages)
              .length === 0 && (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {activeMessageTab === "received"
                    ? "No Messages Received Yet"
                    : "No Messages Sent Yet"}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  {activeMessageTab === "received"
                    ? "You haven't received any messages yet"
                    : "You haven't sent any messages yet"}
                </p>
                <button
                  onClick={() => setShowNewMessage(true)}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center mx-auto"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  {activeMessageTab === "received"
                    ? "Send your first message"
                    : "Compose Message"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Form Modals */}
      <NewMessageForm
        isOpen={showNewMessage}
        onClose={() => setShowNewMessage(false)}
        onSuccess={handleMessageSuccess}
        senderId={user?.id}
        senderRole="doctor"
        initialData={messageFormData}
      />

      {/* Message Details Modal */}
      {showMessageDetails && selectedMessage && (
        <>
          {console.log("Rendering message modal with:", selectedMessage)}
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                  <MessageSquare className="h-5 w-5 mr-2" />
                  {selectedMessage.subject || "No Subject"}
                </h2>
                <button
                  onClick={() => {
                    setShowMessageDetails(false);
                    setSelectedMessage(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              {/* Message Content */}
              <div className="p-6 space-y-4">
                {/* Message Info */}
                <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                  <div className="flex items-center">
                    <User className="h-4 w-4 mr-1" />
                    {selectedMessage.sender_id === user?.id ? (
                      <>
                        To: {selectedMessage.recipient?.full_name || "Unknown"}
                        <span className="ml-1 text-xs">
                          ({selectedMessage.recipient_role})
                        </span>
                      </>
                    ) : (
                      <>
                        From: {selectedMessage.sender?.full_name || "Unknown"}
                        <span className="ml-1 text-xs">
                          ({selectedMessage.sender_role})
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    {formatDate(selectedMessage.sent_at)}
                  </div>
                  <div className="flex items-center">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Priority: {selectedMessage.priority}
                  </div>
                </div>

                {/* Message Body */}
                <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-900 dark:text-white rounded-lg whitespace-pre-wrap">
                  {selectedMessage.message ||
                    selectedMessage.content ||
                    "No message content"}
                </div>

                {/* Actions */}
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setShowMessageDetails(false)}
                    className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Close
                  </button>
                  {selectedMessage.sender_id !== user?.id && (
                    <button
                      onClick={() => {
                        handleReplyMessage(selectedMessage);
                      }}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center"
                    >
                      <Reply className="h-4 w-4 mr-2" />
                      Reply
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Messages;
