import React, { useState } from "react";
import {
  CreditCard,
  DollarSign,
  Calendar,
  FileText,
  AlertCircle,
  CheckCircle,
  X,
  Loader,
} from "lucide-react";

const PaymentForm = ({
  onSubmit,
  onClose,
  loading = false,
  selectedPayment = null,
  message = "",
  relatedData = null, // For nurse requests or appointments
}) => {
  const [formData, setFormData] = useState({
    amount: selectedPayment?.amount || "",
    description: selectedPayment?.description || "",
    payment_method: selectedPayment?.payment_method || "credit_card",
    due_date: selectedPayment?.due_date
      ? selectedPayment.due_date.split("T")[0]
      : "",
    card_number: "",
    card_holder: "",
    expiry_month: "",
    expiry_year: "",
    cvv: "",
    bank_account: "",
    routing_number: "",
    insurance_provider: "",
    policy_number: "",
  });

  const [errors, setErrors] = useState({});
  const [showCardDetails, setShowCardDetails] = useState(false);

  const paymentMethods = [
    {
      value: "credit_card",
      label: "Credit Card",
      icon: CreditCard,
    },
    { value: "debit_card", label: "Debit Card", icon: CreditCard },
    {
      value: "bank_transfer",
      label: "Bank Transfer",
      icon: DollarSign,
    },
    { value: "insurance", label: "Insurance", icon: FileText },
  ];

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }

    // Show/hide card details based on payment method
    if (field === "payment_method") {
      setShowCardDetails(value === "credit_card" || value === "debit_card");
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Amount validation
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = "Please enter a valid amount / يرجى إدخال مبلغ صحيح";
    }

    // Description validation
    if (!formData.description.trim()) {
      newErrors.description = "Please enter a description / يرجى إدخال وصف";
    }

    // Payment method specific validations
    if (
      formData.payment_method === "credit_card" ||
      formData.payment_method === "debit_card"
    ) {
      if (!formData.card_number || formData.card_number.length < 16) {
        newErrors.card_number = "Please enter a valid card number";
      }
      if (!formData.card_holder.trim()) {
        newErrors.card_holder = "Please enter card holder name";
      }
      if (!formData.expiry_month || !formData.expiry_year) {
        newErrors.expiry = "Please enter expiry date";
      }
      if (!formData.cvv || formData.cvv.length < 3) {
        newErrors.cvv = "Please enter a valid CVV";
      }
    }

    if (formData.payment_method === "bank_transfer") {
      if (!formData.bank_account.trim()) {
        newErrors.bank_account = "Please enter bank account number";
      }
      if (!formData.routing_number.trim()) {
        newErrors.routing_number = "Please enter routing number";
      }
    }

    if (formData.payment_method === "insurance") {
      if (!formData.insurance_provider.trim()) {
        newErrors.insurance_provider = "Please enter insurance provider";
      }
      if (!formData.policy_number.trim()) {
        newErrors.policy_number = "Please enter policy number";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    // Prepare payment data
    const paymentData = {
      amount: parseFloat(formData.amount),
      description: formData.description,
      payment_method: formData.payment_method,
      due_date: formData.due_date || new Date().toISOString().split("T")[0],
    };

    // Add payment method specific data
    if (
      formData.payment_method === "credit_card" ||
      formData.payment_method === "debit_card"
    ) {
      paymentData.card_details = {
        card_number: formData.card_number.slice(-4), // Only store last 4 digits
        card_holder: formData.card_holder,
        expiry: `${formData.expiry_month}/${formData.expiry_year}`,
      };
    }

    onSubmit(paymentData);
  };

  const formatCardNumber = (value) => {
    // Remove all non-digit characters
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    // Add spaces every 4 digits
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(" ");
    } else {
      return v;
    }
  };

  const handleCardNumberChange = (value) => {
    const formatted = formatCardNumber(value);
    handleInputChange("card_number", formatted.replace(/\s/g, ""));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {selectedPayment ? "Process Payment" : "Make Payment"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Message */}
        {message && (
          <div
            className={`mx-6 mt-4 p-4 rounded-lg flex items-center ${
              message.includes("successfully") || message.includes("بنجاح")
                ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-800"
                : message.includes("Error") ||
                  message.includes("failed") ||
                  message.includes("فشل")
                ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-800"
                : "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-800"
            }`}
          >
            {message.includes("successfully") || message.includes("بنجاح") ? (
              <CheckCircle className="h-5 w-5 mr-2" />
            ) : (
              <AlertCircle className="h-5 w-5 mr-2" />
            )}
            <span>{message}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Payment Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Amount *
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => handleInputChange("amount", e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                    errors.amount ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="0.00"
                  disabled={selectedPayment}
                />
              </div>
              {errors.amount && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  {errors.amount}
                </p>
              )}
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Due Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) =>
                    handleInputChange("due_date", e.target.value)
                  }
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description *
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <textarea
                value={formData.description}
                onChange={(e) =>
                  handleInputChange("description", e.target.value)
                }
                className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white resize-none ${
                  errors.description ? "border-red-500" : "border-gray-300"
                }`}
                rows="3"
                placeholder="Enter payment description"
                disabled={selectedPayment}
              />
            </div>
            {errors.description && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {errors.description}
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Payment Method *
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {paymentMethods.map((method) => {
                const Icon = method.icon;
                return (
                  <label
                    key={method.value}
                    className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${
                      formData.payment_method === method.value
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-300 dark:border-gray-600 hover:border-gray-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={method.value}
                      checked={formData.payment_method === method.value}
                      onChange={(e) =>
                        handleInputChange("payment_method", e.target.value)
                      }
                      className="sr-only"
                    />
                    <Icon className="h-5 w-5 mr-3 text-gray-600 dark:text-gray-400" />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {method.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Card Details */}
          {showCardDetails && (
            <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Card Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Card Number */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Card Number *
                  </label>
                  <input
                    type="text"
                    value={formatCardNumber(formData.card_number)}
                    onChange={(e) => handleCardNumberChange(e.target.value)}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.card_number ? "border-red-500" : "border-gray-300"
                    }`}
                    placeholder="1234 5678 9012 3456"
                    maxLength="19"
                  />
                  {errors.card_number && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.card_number}
                    </p>
                  )}
                </div>

                {/* Card Holder */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Card Holder Name *
                  </label>
                  <input
                    type="text"
                    value={formData.card_holder}
                    onChange={(e) =>
                      handleInputChange("card_holder", e.target.value)
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.card_holder ? "border-red-500" : "border-gray-300"
                    }`}
                    placeholder="John Doe"
                  />
                  {errors.card_holder && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.card_holder}
                    </p>
                  )}
                </div>

                {/* Expiry Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Expiry Date *
                  </label>
                  <div className="flex space-x-2">
                    <select
                      value={formData.expiry_month}
                      onChange={(e) =>
                        handleInputChange("expiry_month", e.target.value)
                      }
                      className={`flex-1 px-3 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                        errors.expiry ? "border-red-500" : "border-gray-300"
                      }`}
                    >
                      <option value="">MM</option>
                      {Array.from({ length: 12 }, (_, i) => (
                        <option
                          key={i + 1}
                          value={String(i + 1).padStart(2, "0")}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </option>
                      ))}
                    </select>
                    <select
                      value={formData.expiry_year}
                      onChange={(e) =>
                        handleInputChange("expiry_year", e.target.value)
                      }
                      className={`flex-1 px-3 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                        errors.expiry ? "border-red-500" : "border-gray-300"
                      }`}
                    >
                      <option value="">YY</option>
                      {Array.from({ length: 10 }, (_, i) => (
                        <option
                          key={i}
                          value={String(new Date().getFullYear() + i).slice(-2)}
                        >
                          {String(new Date().getFullYear() + i).slice(-2)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {errors.expiry && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.expiry}
                    </p>
                  )}
                </div>

                {/* CVV */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    CVV *
                  </label>
                  <input
                    type="text"
                    value={formData.cvv}
                    onChange={(e) =>
                      handleInputChange(
                        "cvv",
                        e.target.value.replace(/\D/g, "")
                      )
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.cvv ? "border-red-500" : "border-gray-300"
                    }`}
                    placeholder="123"
                    maxLength="4"
                  />
                  {errors.cvv && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.cvv}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Bank Transfer Details */}
          {formData.payment_method === "bank_transfer" && (
            <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Bank Transfer Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Bank Account Number *
                  </label>
                  <input
                    type="text"
                    value={formData.bank_account}
                    onChange={(e) =>
                      handleInputChange("bank_account", e.target.value)
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.bank_account ? "border-red-500" : "border-gray-300"
                    }`}
                    placeholder="1234567890"
                  />
                  {errors.bank_account && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.bank_account}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Routing Number *
                  </label>
                  <input
                    type="text"
                    value={formData.routing_number}
                    onChange={(e) =>
                      handleInputChange("routing_number", e.target.value)
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.routing_number
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                    placeholder="123456789"
                  />
                  {errors.routing_number && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.routing_number}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Insurance Details */}
          {formData.payment_method === "insurance" && (
            <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Insurance Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Insurance Provider *
                  </label>
                  <input
                    type="text"
                    value={formData.insurance_provider}
                    onChange={(e) =>
                      handleInputChange("insurance_provider", e.target.value)
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.insurance_provider
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                    placeholder="Insurance Company Name"
                  />
                  {errors.insurance_provider && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.insurance_provider}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Policy Number *
                  </label>
                  <input
                    type="text"
                    value={formData.policy_number}
                    onChange={(e) =>
                      handleInputChange("policy_number", e.target.value)
                    }
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                      errors.policy_number
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                    placeholder="POL123456789"
                  />
                  {errors.policy_number && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {errors.policy_number}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader className="animate-spin h-5 w-5 mr-2" />
                  Processing...
                </>
              ) : selectedPayment ? (
                "Process Payment"
              ) : (
                "Make Payment"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentForm;
