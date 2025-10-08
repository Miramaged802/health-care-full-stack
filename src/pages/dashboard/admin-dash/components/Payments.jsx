import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  CreditCard,
  Download,
  Users,
  Calendar,
  Activity,
  Eye,
} from "lucide-react";

const Payments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    if (user?.id) {
      loadPayments();
    }
  }, [user]);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const paymentsData = await dbService.getPayments(user?.id, "admin");
      setPayments(paymentsData || []);
    } catch (error) {
      console.error("Error loading payments:", error);
      setActionMessage("Error loading payments. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentStatusUpdate = async (paymentId, newStatus) => {
    setActionLoading(true);
    setActionMessage("");

    try {
      const updateData = { status: newStatus };
      if (newStatus === "paid") {
        updateData.paid_date = new Date().toISOString();
      }

      await dbService.updatePayment(paymentId, updateData);

      // Update local state
      setPayments((prev) =>
        prev.map((payment) =>
          payment.id === paymentId ? { ...payment, ...updateData } : payment
        )
      );

      setActionMessage(`Payment status updated to ${newStatus}!`);
      setTimeout(() => setActionMessage(""), 3000);
    } catch (error) {
      console.error("Error updating payment status:", error);
      setActionMessage("Failed to update payment status. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  // Check if payments failed to load or are empty
  if (!payments || payments.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Payment Management
          </h2>
          <button className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg flex items-center">
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
        </div>

        {actionMessage && (
          <div
            className={`p-4 rounded-lg ${
              actionMessage.includes("Error") ||
              actionMessage.includes("Failed")
                ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
                : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
            }`}
          >
            {actionMessage}
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 text-center">
            <CreditCard className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {payments === null
                ? "Failed to load payments"
                : "No payments found"}
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              {payments === null
                ? "There was an error loading payment data. Please check your connection and refresh the page."
                : "No payment records are currently available."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Payment Management
        </h2>
        <button className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg flex items-center">
          <Download className="h-4 w-4 mr-2" />
          Export
        </button>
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
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {payment.description}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          payment.status === "paid"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : payment.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : payment.status === "overdue"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {payment.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        {payment.patient?.full_name || "Unknown Patient"}
                      </div>
                      <div className="flex items-center">
                        <CreditCard className="h-4 w-4 mr-1" />${payment.amount}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {payment.due_date
                          ? formatDate(payment.due_date)
                          : "No due date"}
                      </div>
                      <div className="flex items-center">
                        <Activity className="h-4 w-4 mr-1" />
                        {payment.invoice_number || "No invoice"}
                      </div>
                    </div>
                    {payment.appointment && (
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                        Related to: {payment.appointment.appointment_type} on{" "}
                        {formatDate(payment.appointment.appointment_date)}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={payment.status}
                      onChange={(e) =>
                        handlePaymentStatusUpdate(payment.id, e.target.value)
                      }
                      disabled={actionLoading}
                      className="px-3 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payments;
