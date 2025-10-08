import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  MessageSquare,
  Plus,
  Eye,
  Clock,
  Send,
  Download,
  AlertCircle,
  Reply,
  Trash2,
} from "lucide-react";

const Messages = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showMessageDetails, setShowMessageDetails] = useState(false);
  const [showComposeMessage, setShowComposeMessage] = useState(false);
  const [messageLoading, setMessageLoading] = useState(false);
  const [activeMessageTab, setActiveMessageTab] = useState("received");
  const [markingAsRead, setMarkingAsRead] = useState(null);
  const [messageFormData, setMessageFormData] = useState({
    recipient_id: "",
    recipient_role: "",
    subject: "",
    message: "",
    priority: "normal",
  });

  useEffect(() => {
    if (user?.id) {
      loadMessagesData();
    }
  }, [user]);

  const loadMessagesData = async () => {
    setLoading(true);
    try {
      const [messagesData, doctorsData, nursesData] = await Promise.all([
        dbService.getMessages(user.id),
        dbService.getAllDoctors(),
        dbService.getAllNurses(),
      ]);

      setMessages(messagesData || []);
      setDoctors(doctorsData || []);
      setNurses(nursesData || []);
    } catch (error) {
      console.error("Failed to load messages data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleMessageFormChange = (field, value) => {
    setMessageFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (
      !messageFormData.recipient_id ||
      !messageFormData.subject ||
      !messageFormData.message
    ) {
      alert("Please fill in all required fields");
      return;
    }

    setMessageLoading(true);

    try {
      const messageData = {
        sender_id: user.id,
        sender_role: "patient",
        recipient_id: messageFormData.recipient_id,
        recipient_role: messageFormData.recipient_role,
        subject: messageFormData.subject,
        message: messageFormData.message,
        priority: messageFormData.priority,
        status: "sent",
        sent_at: new Date().toISOString(),
        is_read: false,
      };

      const result = await dbService.createMessage(messageData);

      if (result && result.id) {
        setMessageFormData({
          recipient_id: "",
          recipient_role: "",
          subject: "",
          message: "",
          priority: "normal",
        });

        setShowComposeMessage(false);
        await loadMessagesData();
        alert("✅ Message sent successfully!");
      } else {
        throw new Error("Message creation returned no result");
      }
    } catch (error) {
      console.error("❌ Error sending message:", error);
      alert(
        `❌ Failed to send message: ${
          error.message || "Unknown error occurred"
        }`
      );
    } finally {
      setMessageLoading(false);
    }
  };

  const handleMarkAsRead = async (messageId) => {
    try {
      setMarkingAsRead(messageId);

      const result = await dbService.markMessageAsRead(messageId, user.id);

      if (result) {
        setMessages((prevMessages) =>
          prevMessages.map((msg) =>
            msg.id === messageId
              ? {
                  ...msg,
                  is_read: true,
                  read_at: result.read_at || new Date().toISOString(),
                  updated_at: result.updated_at || new Date().toISOString(),
                }
              : msg
          )
        );

        if (selectedMessage && selectedMessage.id === messageId) {
          setSelectedMessage({
            ...selectedMessage,
            is_read: true,
            read_at: result.read_at || new Date().toISOString(),
            updated_at: result.updated_at || new Date().toISOString(),
          });
        }
      }
    } catch (error) {
      console.error("❌ Failed to mark message as read:", error);
      alert(
        `Failed to mark message as read: ${
          error.message || "Please try again."
        }`
      );
    } finally {
      setMarkingAsRead(null);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (window.confirm("Are you sure you want to delete this message?")) {
      try {
        await dbService.deleteMessage(messageId);
        await loadMessagesData();
        setShowMessageDetails(false);
        setSelectedMessage(null);
      } catch (error) {
        console.error("Error deleting message:", error);
        alert("Failed to delete message");
      }
    }
  };

  const handleReplyToMessage = (message) => {
    // Set up reply message with proper formatting
    const replySubject = message.subject.startsWith("Re: ")
      ? message.subject
      : `Re: ${message.subject}`;

    const senderId = message.sender_id;

    // Priority 1: Check if sender exists in doctors or nurses arrays (most reliable)
    let senderRole = null;
    if (senderId && doctors.length > 0 && nurses.length > 0) {
      const isDoctor = doctors.some((doctor) => doctor.id === senderId);
      const isNurse = nurses.some((nurse) => nurse.id === senderId);

      if (isDoctor) {
        senderRole = "doctor";
      } else if (isNurse) {
        senderRole = "nurse";
      }
    }

    // Priority 2: Check message data if array check didn't work
    if (!senderRole) {
      senderRole = message.sender_role;
      if (!senderRole && message.sender) {
        senderRole = message.sender.role;
      }
    }

    // Priority 3: Try to determine from sender name
    if (!senderRole && message.sender?.full_name) {
      if (
        message.sender.full_name.toLowerCase().includes("dr.") ||
        message.sender.full_name.toLowerCase().includes("doctor")
      ) {
        senderRole = "doctor";
      } else {
        senderRole = "nurse";
      }
    }

    // Final fallback: default to doctor if we still don't have a role
    if (!senderRole) {
      senderRole = "doctor";
    }

    setMessageFormData({
      recipient_id: senderId,
      recipient_role: senderRole,
      subject: replySubject,
      message: `\n\n--- Original Message ---\nFrom: ${
        message.sender?.full_name || "Unknown"
      }\nDate: ${formatDate(message.created_at)}\nSubject: ${
        message.subject
      }\n\n${message.message || message.content}\n---\n\n`,
      priority: message.priority === "urgent" ? "high" : "normal",
    });

    // Small delay to ensure form data is set before opening modal
    setTimeout(() => {
      setShowComposeMessage(true);
    }, 100);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const receivedMessages = messages.filter(
    (msg) => msg.recipient_id === user.id
  );
  const sentMessages = messages.filter((msg) => msg.sender_id === user.id);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Messages
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Communicate with doctors and nurses
          </p>
        </div>
        <button
          onClick={() => setShowComposeMessage(true)}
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
                onClick={async () => {
                  setSelectedMessage(message);
                  setShowMessageDetails(true);

                  if (activeMessageTab === "received" && !message.is_read) {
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

                    setSelectedMessage({
                      ...message,
                      is_read: true,
                      read_at: new Date().toISOString(),
                    });

                    await handleMarkAsRead(message.id);
                  }
                }}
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
                      <>
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            setSelectedMessage(message);
                            setShowMessageDetails(true);

                            if (
                              activeMessageTab === "received" &&
                              !message.is_read
                            ) {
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

                              setSelectedMessage({
                                ...message,
                                is_read: true,
                                read_at: new Date().toISOString(),
                              });

                              await handleMarkAsRead(message.id);
                            }
                          }}
                          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                          title="View Message"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReplyToMessage(message);
                          }}
                          className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                          title="Reply to Message"
                        >
                          <Reply className="h-4 w-4" />
                        </button>
                      </>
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
                  onClick={() => setShowComposeMessage(true)}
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

      {/* Message Details Modal */}
      {showMessageDetails && selectedMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {selectedMessage.subject}
                </h3>
                <button
                  onClick={() => {
                    setShowMessageDetails(false);
                    setSelectedMessage(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {selectedMessage.sender_id === user.id
                      ? `To: ${
                          selectedMessage.recipient?.full_name || "Unknown"
                        } (${selectedMessage.recipient_role})`
                      : `From: ${
                          selectedMessage.sender?.full_name || "Unknown"
                        } (${selectedMessage.sender_role})`}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {formatDate(selectedMessage.created_at)}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      selectedMessage.priority === "urgent"
                        ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        : selectedMessage.priority === "high"
                        ? "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
                        : selectedMessage.priority === "medium"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    }`}
                  >
                    Priority: {selectedMessage.priority}
                  </span>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      selectedMessage.sender_id === user.id
                        ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                        : selectedMessage.is_read
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    }`}
                  >
                    {selectedMessage.sender_id === user.id
                      ? "Sent"
                      : selectedMessage.is_read
                      ? "Read"
                      : "Unread"}
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-gray-900 dark:text-white whitespace-pre-wrap">
                  {selectedMessage.message || selectedMessage.content}
                </p>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => handleDeleteMessage(selectedMessage.id)}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </button>
                {selectedMessage.sender_id !== user.id && (
                  <button
                    onClick={() => {
                      const replySubject = selectedMessage.subject.startsWith(
                        "Re: "
                      )
                        ? selectedMessage.subject
                        : `Re: ${selectedMessage.subject}`;

                      const senderId = selectedMessage.sender_id;

                      // Priority 1: Check if sender exists in doctors or nurses arrays (most reliable)
                      let senderRole = null;
                      if (senderId && doctors.length > 0 && nurses.length > 0) {
                        const isDoctor = doctors.some(
                          (doctor) => doctor.id === senderId
                        );
                        const isNurse = nurses.some(
                          (nurse) => nurse.id === senderId
                        );

                        if (isDoctor) {
                          senderRole = "doctor";
                        } else if (isNurse) {
                          senderRole = "nurse";
                        }
                      }

                      // Priority 2: Check message data if array check didn't work
                      if (!senderRole) {
                        senderRole = selectedMessage.sender_role;
                        if (!senderRole && selectedMessage.sender) {
                          senderRole = selectedMessage.sender.role;
                        }
                      }

                      // Priority 3: Try to determine from sender name
                      if (!senderRole && selectedMessage.sender?.full_name) {
                        if (
                          selectedMessage.sender.full_name
                            .toLowerCase()
                            .includes("dr.") ||
                          selectedMessage.sender.full_name
                            .toLowerCase()
                            .includes("doctor")
                        ) {
                          senderRole = "doctor";
                        } else {
                          senderRole = "nurse";
                        }
                      }

                      // Final fallback: default to doctor if we still don't have a role
                      if (!senderRole) {
                        senderRole = "doctor";
                      }

                      setMessageFormData({
                        recipient_id: senderId,
                        recipient_role: senderRole,
                        subject: replySubject,
                        message: `\n\n--- Original Message ---\nFrom: ${
                          selectedMessage.sender?.full_name || "Unknown"
                        }\nDate: ${formatDate(
                          selectedMessage.created_at
                        )}\nSubject: ${selectedMessage.subject}\n\n${
                          selectedMessage.message || selectedMessage.content
                        }\n---\n\n`,
                        priority:
                          selectedMessage.priority === "urgent"
                            ? "high"
                            : "normal",
                      });
                      setShowMessageDetails(false);
                      // Small delay to ensure form data is set before opening modal
                      setTimeout(() => {
                        setShowComposeMessage(true);
                      }, 100);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center"
                  >
                    <Reply className="h-4 w-4 mr-2" />
                    Reply
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compose Message Modal */}
      {showComposeMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    {messageFormData.subject.startsWith("Re: ")
                      ? "Reply to Message"
                      : "Compose Message"}
                  </h3>
                  {messageFormData.subject.startsWith("Re: ") && (
                    <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                      Replying to: {messageFormData.subject.replace("Re: ", "")}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => {
                    setShowComposeMessage(false);
                    setMessageFormData({
                      recipient_id: "",
                      recipient_role: "",
                      subject: "",
                      message: "",
                      priority: "normal",
                    });
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleSendMessage} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Send To *
                    </label>
                    <select
                      value={messageFormData.recipient_role}
                      onChange={(e) => {
                        handleMessageFormChange(
                          "recipient_role",
                          e.target.value
                        );
                        handleMessageFormChange("recipient_id", "");
                      }}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    >
                      <option value="">Choose recipient type...</option>
                      <option value="doctor">🩺 Doctor</option>
                      <option value="nurse">👩‍⚕️ Nurse</option>
                    </select>
                    {messageFormData.recipient_role && (
                      <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                        ✓ Selected:{" "}
                        {messageFormData.recipient_role === "doctor"
                          ? "🩺 Doctor"
                          : "👩‍⚕️ Nurse"}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Recipient *
                    </label>
                    <select
                      value={messageFormData.recipient_id}
                      onChange={(e) =>
                        handleMessageFormChange("recipient_id", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                      disabled={!messageFormData.recipient_role}
                    >
                      <option value="">
                        {!messageFormData.recipient_role
                          ? "First select 'Send To' type..."
                          : messageFormData.recipient_role === "doctor" &&
                            doctors.length === 0
                          ? "No doctors available"
                          : messageFormData.recipient_role === "nurse" &&
                            nurses.length === 0
                          ? "No nurses available"
                          : `Select ${messageFormData.recipient_role}...`}
                      </option>
                      {messageFormData.recipient_role === "doctor" &&
                        doctors.length > 0 &&
                        doctors.map((doctor) => (
                          <option key={doctor.id} value={doctor.id}>
                            Dr. {doctor.full_name} -{" "}
                            {doctor.specialization || "General Practice"}
                          </option>
                        ))}
                      {messageFormData.recipient_role === "nurse" &&
                        nurses.length > 0 &&
                        nurses.map((nurse) => (
                          <option key={nurse.id} value={nurse.id}>
                            {nurse.full_name} -{" "}
                            {nurse.department || "General Ward"}
                          </option>
                        ))}
                    </select>
                    {messageFormData.recipient_id &&
                      messageFormData.recipient_role && (
                        <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                          ✓ Selected:{" "}
                          {messageFormData.recipient_role === "doctor"
                            ? doctors.find(
                                (d) => d.id === messageFormData.recipient_id
                              )?.full_name || "Unknown Doctor"
                            : nurses.find(
                                (n) => n.id === messageFormData.recipient_id
                              )?.full_name || "Unknown Nurse"}
                        </p>
                      )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Priority
                    </label>
                    <select
                      value={messageFormData.priority}
                      onChange={(e) =>
                        handleMessageFormChange("priority", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Subject *
                  </label>
                  <input
                    type="text"
                    value={messageFormData.subject}
                    onChange={(e) =>
                      handleMessageFormChange("subject", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Enter message subject"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Message *
                  </label>
                  <textarea
                    rows={6}
                    value={messageFormData.message}
                    onChange={(e) =>
                      handleMessageFormChange("message", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    placeholder="Enter your message"
                    required
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowComposeMessage(false);
                      setMessageFormData({
                        recipient_id: "",
                        recipient_role: "",
                        subject: "",
                        message: "",
                        priority: "normal",
                      });
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={messageLoading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
                  >
                    {messageLoading ? (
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
        </div>
      )}
    </div>
  );
};

export default Messages;
