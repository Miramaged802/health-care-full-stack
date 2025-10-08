import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";

import NewNurseMessageForm from "../../../../components/forms/nurses/NewNurseMessageForm.jsx";
import {
  MessageSquare,
  Download,
  Send,
  AlertCircle,
  Plus,
  Clock,
  Eye,
  User,
} from "lucide-react";

const Messages = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeMessageTab, setActiveMessageTab] = useState("received");

  useEffect(() => {
    if (user?.id) {
      loadMessages();
    }
  }, [user]);

  const loadMessages = async () => {
    setLoading(true);
    setError(null);

    try {
      const messagesData = await dbService.getNurseMessages(user.id);
      setMessages(messagesData || []);
    } catch (error) {
      setError("Failed to load messages");
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMessageSuccess = async (message) => {
    await loadMessages();
    setShowNewMessage(false);
    setReplyingTo(null);
    localStorage.removeItem("replyData");

    // Notification service removed
  };

  const handleViewMessage = (message) => {
    setSelectedMessage(message);
    if (message.recipient_id === user.id && !message.is_read) {
      dbService.markMessageAsRead(message.id, user.id).then(() => {
        loadMessages();
      });
    }
  };

  const handleReplyMessage = (message) => {
    setReplyingTo(message);
    setShowNewMessage(true);
    const replyData = {
      subject: `Re: ${message.subject}`,
      recipient_id: message.sender_id,
      recipient_role: message.sender?.role || message.sender_role,
      message: `\n\n--- Original Message ---\nFrom: ${
        message.sender?.full_name || "Unknown"
      }\nDate: ${formatDate(message.sent_at || message.created_at)}\nSubject: ${
        message.subject
      }\n\n${message.message}`,
      priority: message.priority === "urgent" ? "high" : "normal",
    };
    localStorage.setItem("replyData", JSON.stringify(replyData));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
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
            Communicate with doctors, patients, and other nurses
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

                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          activeMessageTab === "received"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                        }`}
                      >
                        {activeMessageTab === "received" ? "Received" : "Sent"}
                      </span>

                      {message.priority === "urgent" && (
                        <span className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded">
                          URGENT
                        </span>
                      )}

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
                        <Clock className="h-4 w-4 mr-1" />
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

      {/* New Message Form Modal */}
      <NewNurseMessageForm
        isOpen={showNewMessage}
        onClose={() => setShowNewMessage(false)}
        onSuccess={handleMessageSuccess}
        senderId={user?.id}
        senderRole="nurse"
      />

      {/* Message Detail Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Message Details
              </h3>
              <button
                onClick={() => setSelectedMessage(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <Eye className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Subject
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedMessage.subject}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  {selectedMessage.recipient_id === user?.id ? "From" : "To"}
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedMessage.recipient_id === user?.id
                    ? selectedMessage.sender?.full_name || "Unknown"
                    : selectedMessage.recipient?.full_name || "Unknown"}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Date
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {formatDate(
                    selectedMessage.sent_at || selectedMessage.created_at
                  )}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Priority
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {selectedMessage.priority}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  Message
                </h4>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                    {selectedMessage.message}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              {selectedMessage.recipient_id === user?.id && (
                <button
                  onClick={() => {
                    setSelectedMessage(null);
                    handleReplyMessage(selectedMessage);
                  }}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                >
                  Reply
                </button>
              )}
              <button
                onClick={() => setSelectedMessage(null)}
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages;
