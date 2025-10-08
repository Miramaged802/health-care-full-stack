import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import { formIntegrationService } from "../../../../lib/formIntegrationService.js";
import PaymentForm from "../../../../components/forms/patients/PaymentForm.jsx";
import {
  CreditCard,
  Plus,
  Eye,
  Download,
  CheckCircle,
  AlertCircle,
  XCircle,
} from "lucide-react";

const Payments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [selectedPaymentDetails, setSelectedPaymentDetails] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadPayments();
    }
  }, [user]);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const paymentsData = await dbService.getPayments(user.id, "patient");

      // Remove duplicates on frontend as additional safety measure
      const uniquePayments = paymentsData
        ? paymentsData.filter((payment, index, self) => {
            // Create a unique key for each payment
            const key = `${payment.patient_id}-${
              payment.nurse_request_id || "null"
            }-${payment.appointment_id || "null"}-${
              payment.room_booking_id || "null"
            }-${payment.amount}-${payment.description}`;

            // Keep only the first occurrence of each unique payment
            return (
              self.findIndex((p) => {
                const pKey = `${p.patient_id}-${p.nurse_request_id || "null"}-${
                  p.appointment_id || "null"
                }-${p.room_booking_id || "null"}-${p.amount}-${p.description}`;
                return pKey === key;
              }) === index
            );
          })
        : [];

      // Log if duplicates were found and removed
      if (paymentsData && paymentsData.length !== uniquePayments.length) {
        console.log(
          `Removed ${
            paymentsData.length - uniquePayments.length
          } duplicate payments`
        );
      }

      setPayments(uniquePayments);
    } catch (error) {
      console.error("Failed to load payments:", error);
    } finally {
      setLoading(false);
    }
  };

  const openPaymentModal = (payment = null) => {
    setSelectedPayment(payment);
    setShowPaymentModal(true);
    setPaymentMessage("");
  };

  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setSelectedPayment(null);
    setPaymentMessage("");
  };

  const handlePayment = async (paymentData) => {
    setPaymentLoading(true);
    setPaymentMessage("");

    try {
      const result = await formIntegrationService.submitPaymentForm(
        paymentData,
        user.id,
        selectedPayment
      );

      if (result.success) {
        setPaymentMessage(result.message);
        await loadPayments();
        setTimeout(() => {
          closePaymentModal();
        }, 2000);
      } else {
        setPaymentMessage(result.message);
        console.error("Payment failed:", result.error);
      }
    } catch (error) {
      console.error("Payment error:", error);
      setPaymentMessage("Payment failed. Please try again.");
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleViewPayment = (payment) => {
    setSelectedPaymentDetails(payment);
    setShowPaymentDetails(true);
  };

  const closePaymentDetails = () => {
    setShowPaymentDetails(false);
    setSelectedPaymentDetails(null);
  };

  const handleDownloadInvoices = async () => {
    try {
      const paidPayments = payments.filter((p) => p.status === "paid");

      if (paidPayments.length === 0) {
        alert("No paid invoices to download");
        return;
      }

      const invoiceData = paidPayments.map((payment) => ({
        invoiceNumber: payment.invoice_number,
        patientName: user?.full_name,
        patientEmail: user?.email,
        amount: payment.amount,
        description: payment.description,
        paymentMethod: payment.payment_method,
        paymentDate: payment.paid_date
          ? new Date(payment.paid_date).toLocaleDateString()
          : "N/A",
        dueDate: payment.due_date
          ? new Date(payment.due_date).toLocaleDateString()
          : "N/A",
        createdDate: new Date(payment.created_at).toLocaleDateString(),
      }));

      const csvHeaders = [
        "Invoice Number",
        "Patient Name",
        "Patient Email",
        "Amount",
        "Description",
        "Payment Method",
        "Payment Date",
        "Due Date",
        "Created Date",
      ];

      const csvContent = [
        csvHeaders.join(","),
        ...invoiceData.map((invoice) =>
          [
            invoice.invoiceNumber || "N/A",
            `"${invoice.patientName || "N/A"}"`,
            invoice.patientEmail || "N/A",
            `$${invoice.amount}`,
            `"${invoice.description || "N/A"}"`,
            invoice.paymentMethod || "N/A",
            invoice.paymentDate,
            invoice.dueDate,
            invoice.createdDate,
          ].join(",")
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `invoices_${user?.full_name?.replace(/\s+/g, "_")}_${
          new Date().toISOString().split("T")[0]
        }.csv`
      );
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setPaymentMessage("Invoices downloaded successfully!");
      setTimeout(() => setPaymentMessage(""), 3000);
    } catch (error) {
      console.error("Error downloading invoices:", error);
      alert("Failed to download invoices");
    }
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

  const pendingPayments = payments.filter((p) => p.status === "pending");
  const overduePayments = payments.filter(
    (p) => p.status === "pending" && new Date(p.due_date) < new Date()
  );
  const paidPayments = payments.filter((p) => p.status === "paid");
  const totalPending = pendingPayments.reduce(
    (sum, p) => sum + parseFloat(p.amount),
    0
  );
  const totalPaid = paidPayments.reduce(
    (sum, p) => sum + parseFloat(p.amount),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Payments & Billing
        </h2>
        <div className="flex space-x-3">
          <button
            onClick={() => openPaymentModal()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Make Payment
          </button>
          <button
            onClick={handleDownloadInvoices}
            className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg flex items-center hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            <Download className="h-4 w-4 mr-2" />
            Download Invoices
          </button>
        </div>
      </div>

      {/* Payment Message */}
      {paymentMessage && (
        <div
          className={`p-4 rounded-lg flex items-center ${
            paymentMessage.includes("successfully")
              ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
              : "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-800"
          }`}
        >
          {paymentMessage.includes("successfully") ? (
            <CheckCircle className="h-5 w-5 mr-2" />
          ) : (
            <AlertCircle className="h-5 w-5 mr-2" />
          )}
          <span>{paymentMessage}</span>
        </div>
      )}

      {/* Payment Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-yellow-600 dark:text-yellow-400">
                Pending Payments
              </p>
              <p className="text-xl font-bold text-yellow-700 dark:text-yellow-300">
                {pendingPayments.length}
              </p>
            </div>
            <AlertCircle className="h-8 w-8 text-yellow-500" />
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-600 dark:text-red-400">
                Overdue Payments
              </p>
              <p className="text-xl font-bold text-red-700 dark:text-red-300">
                {overduePayments.length}
              </p>
            </div>
            <XCircle className="h-8 w-8 text-red-500" />
          </div>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-600 dark:text-green-400">
                Paid Payments
              </p>
              <p className="text-xl font-bold text-green-700 dark:text-green-300">
                {paidPayments.length}
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-600 dark:text-blue-400">
                Total Amount
              </p>
              <p className="text-xl font-bold text-blue-700 dark:text-blue-300">
                ${(totalPending + totalPaid).toFixed(2)}
              </p>
            </div>
            <CreditCard className="h-8 w-8 text-blue-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className={`border rounded-lg p-4 transition-all duration-200 ${
                  payment.status === "pending" &&
                  new Date(payment.due_date) < new Date()
                    ? "border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10"
                    : payment.status === "pending"
                    ? "border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/10"
                    : "border-gray-200 dark:border-gray-700"
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {payment.enhanced_description || payment.description}
                      </h3>
                      {payment.payment_type && (
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            payment.payment_type === "nurse_request"
                              ? "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200"
                              : payment.payment_type === "appointment"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                              : payment.payment_type === "room_booking"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                          }`}
                        >
                          {payment.payment_type === "nurse_request"
                            ? "Nurse Service"
                            : payment.payment_type === "appointment"
                            ? "Appointment"
                            : payment.payment_type === "room_booking"
                            ? "Room Booking"
                            : "General"}
                        </span>
                      )}
                      {payment.invoice_number && (
                        <span className="text-sm text-blue-600 dark:text-blue-400">
                          {payment.invoice_number}
                        </span>
                      )}
                      {payment.status === "pending" &&
                        new Date(payment.due_date) < new Date() && (
                          <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 text-xs font-medium rounded-full">
                            Overdue
                          </span>
                        )}
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                      <span className="font-semibold">
                        Amount: ${payment.amount}
                      </span>
                      {payment.payment_method && (
                        <span>• {payment.payment_method}</span>
                      )}
                      <span>• Created: {formatDate(payment.created_at)}</span>
                      {payment.due_date && (
                        <span>• Due: {formatDate(payment.due_date)}</span>
                      )}
                      {payment.paid_date && (
                        <span className="text-green-600 dark:text-green-400">
                          • Paid: {formatDate(payment.paid_date)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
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
                    {payment.status === "pending" && (
                      <button
                        onClick={() => openPaymentModal(payment)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs font-medium"
                      >
                        Pay Now
                      </button>
                    )}
                    <button
                      onClick={() => handleViewPayment(payment)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                      title="View Payment Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {payments.length === 0 && (
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No payment records
                </p>
                <button
                  onClick={() => openPaymentModal()}
                  className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center mx-auto"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Make First Payment
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Payment Form Modal */}
      {showPaymentModal && (
        <PaymentForm
          onSubmit={handlePayment}
          onClose={closePaymentModal}
          loading={paymentLoading}
          selectedPayment={selectedPayment}
          message={paymentMessage}
        />
      )}

      {/* Payment Details Modal */}
      {showPaymentDetails && selectedPaymentDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Payment Details
                </h3>
                <button
                  onClick={closePaymentDetails}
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

              <div className="space-y-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    {selectedPaymentDetails.enhanced_description ||
                      selectedPaymentDetails.description}
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Amount:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        ${selectedPaymentDetails.amount}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Status:
                      </span>
                      <span
                        className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                          selectedPaymentDetails.status === "paid"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : selectedPaymentDetails.status === "pending"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        }`}
                      >
                        {selectedPaymentDetails.status}
                      </span>
                    </div>
                    {selectedPaymentDetails.payment_method && (
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Method:
                        </span>
                        <span className="ml-2 text-gray-600 dark:text-gray-400">
                          {selectedPaymentDetails.payment_method}
                        </span>
                      </div>
                    )}
                    {selectedPaymentDetails.invoice_number && (
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Invoice:
                        </span>
                        <span className="ml-2 text-gray-600 dark:text-gray-400">
                          {selectedPaymentDetails.invoice_number}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        Created:
                      </span>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">
                        {formatDate(selectedPaymentDetails.created_at)}
                      </span>
                    </div>
                    {selectedPaymentDetails.due_date && (
                      <div>
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Due Date:
                        </span>
                        <span className="ml-2 text-gray-600 dark:text-gray-400">
                          {formatDate(selectedPaymentDetails.due_date)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700 mt-6">
                <button
                  onClick={closePaymentDetails}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg"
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

export default Payments;
