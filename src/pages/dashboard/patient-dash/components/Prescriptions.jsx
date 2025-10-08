import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { prescriptionService } from "../../../../lib/prescriptionService.js";
import {
  Search,
  Eye,
  Calendar,
  User,
  Pill,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  FileText,
  Download,
  Printer,
  Filter,
  X,
  Activity,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

const Prescriptions = () => {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    completed: 0,
    expired: 0,
    cancelled: 0,
  });

  useEffect(() => {
    if (user) {
      loadPrescriptions();
      loadStats();
    }
  }, [user]);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      const data = await prescriptionService.getPrescriptions(
        user.id,
        user.role
      );
      setPrescriptions(data);
    } catch (error) {
      console.error("Error loading prescriptions:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const data = await prescriptionService.getPrescriptionStats(
        user.id,
        user.role
      );
      setStats(data);
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const openViewModal = (prescription) => {
    setSelectedPrescription(prescription);
    setShowViewModal(true);
  };

  const closeViewModal = () => {
    setShowViewModal(false);
    setSelectedPrescription(null);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "completed":
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case "expired":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case "cancelled":
        return <XCircle className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200 border border-green-200 dark:border-green-800";
      case "completed":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200 border border-blue-200 dark:border-blue-800";
      case "expired":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200 border border-red-200 dark:border-red-800";
      case "cancelled":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const getDaysRemaining = (endDate) => {
    if (!endDate) return null;
    const today = new Date();
    const end = new Date(endDate);
    const diffTime = end - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const filteredPrescriptions = prescriptions.filter((prescription) => {
    const matchesSearch =
      prescription.medication_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      prescription.doctor?.full_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || prescription.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            My Prescriptions
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            View and manage your medication prescriptions
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <FileText className="h-8 w-8 text-blue-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Total
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.total}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <Activity className="h-8 w-8 text-green-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Active
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.active}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-blue-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Completed
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.completed}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Expired
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.expired}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <TrendingDown className="h-8 w-8 text-gray-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Cancelled
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.cancelled}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search prescriptions by medication or doctor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
          <div className="sm:w-48">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="expired">Expired</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Prescriptions List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Doctor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Medication
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Dosage
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Start Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredPrescriptions.map((prescription) => {
                const daysRemaining = getDaysRemaining(prescription.end_date);

                return (
                  <tr
                    key={prescription.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                            <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            Dr. {prescription.doctor?.full_name}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {prescription.doctor?.specialization}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                            <Pill className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {prescription.medication_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {prescription.dosage}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400">
                          {prescription.frequency}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                            prescription.status
                          )}`}
                        >
                          {getStatusIcon(prescription.status)}
                          <span className="ml-1">{prescription.status}</span>
                        </span>
                        {prescription.status === "active" &&
                          daysRemaining !== null && (
                            <span
                              className={`text-xs mt-1 ${
                                daysRemaining <= 3
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-gray-500 dark:text-gray-400"
                              }`}
                            >
                              {daysRemaining > 0
                                ? `${daysRemaining} days left`
                                : "Expires today"}
                            </span>
                          )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                        {new Date(prescription.start_date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => openViewModal(prescription)}
                        className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300 transition-colors"
                        title="View Prescription Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredPrescriptions.length === 0 && (
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">
              No prescriptions found
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {searchTerm || statusFilter !== "all"
                ? "No prescriptions match your search criteria"
                : "You don't have any prescriptions yet"}
            </p>
          </div>
        )}
      </div>

      {/* View Prescription Modal */}
      {showViewModal && selectedPrescription && (
        <ViewPrescriptionModal
          prescription={selectedPrescription}
          onClose={closeViewModal}
        />
      )}
    </div>
  );
};

// View Prescription Modal Component
const ViewPrescriptionModal = ({ prescription, onClose }) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "completed":
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case "expired":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case "cancelled":
        return <XCircle className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200 border border-green-200 dark:border-green-800";
      case "completed":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200 border border-blue-200 dark:border-blue-800";
      case "expired":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200 border border-red-200 dark:border-red-800";
      case "cancelled":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const getDaysRemaining = (endDate) => {
    if (!endDate) return null;
    const today = new Date();
    const end = new Date(endDate);
    const diffTime = end - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const daysRemaining = getDaysRemaining(prescription.end_date);

  // Function to generate prescription content for download/print
  const generatePrescriptionContent = () => {
    const content = `
PRESCRIPTION

Patient Information:
Name: ${prescription.patient?.full_name || "N/A"}
Email: ${prescription.patient?.email || "N/A"}

Prescribing Doctor:
Name: Dr. ${prescription.doctor?.full_name || "N/A"}
Specialization: ${prescription.doctor?.specialization || "N/A"}

Medication Information:
Medication: ${prescription.medication_name}
Dosage: ${prescription.dosage}
Frequency: ${prescription.frequency}
Duration: ${prescription.duration}

Timeline:
Start Date: ${new Date(prescription.start_date).toLocaleDateString()}
End Date: ${
      prescription.end_date
        ? new Date(prescription.end_date).toLocaleDateString()
        : "Not specified"
    }
Status: ${prescription.status}

${prescription.instructions ? `Instructions: ${prescription.instructions}` : ""}

${
  prescription.appointment
    ? `
Related Appointment:
Date: ${new Date(
        prescription.appointment.appointment_date
      ).toLocaleDateString()}
Type: ${prescription.appointment.appointment_type}
`
    : ""
}

Prescription ID: ${prescription.id}
Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}
    `;
    return content.trim();
  };

  // Function to handle download
  const handleDownload = () => {
    const content = generatePrescriptionContent();
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prescription-${prescription.id}-${
      new Date().toISOString().split("T")[0]
    }.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Function to handle print
  const handlePrint = () => {
    const printWindow = window.open("", "_blank");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Prescription - ${prescription.medication_name}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.4;
              margin: 15px;
              color: #333;
              font-size: 12px;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #333;
              padding-bottom: 8px;
              margin-bottom: 15px;
            }
            .header h1 {
              margin: 0;
              font-size: 18px;
              font-weight: bold;
            }
            .patient-name {
              font-size: 14px;
              font-weight: bold;
              margin-top: 5px;
            }
            .section {
              margin-bottom: 12px;
            }
            .section h3 {
              background-color: #f5f5f5;
              padding: 4px 8px;
              margin: 0 0 6px 0;
              border-left: 3px solid #007bff;
              font-size: 11px;
              font-weight: bold;
            }
            .info-row {
              margin-bottom: 3px;
              display: flex;
            }
            .label {
              font-weight: bold;
              min-width: 80px;
              flex-shrink: 0;
            }
            .value {
              flex: 1;
            }
            .footer {
              margin-top: 15px;
              padding-top: 8px;
              border-top: 1px solid #ccc;
              font-size: 10px;
              color: #666;
              text-align: center;
            }
            .two-column {
              display: flex;
              gap: 20px;
            }
            .column {
              flex: 1;
            }
            @media print {
              body { 
                margin: 10px; 
                font-size: 11px;
              }
              .no-print { display: none; }
              .section { margin-bottom: 10px; }
              .section h3 { font-size: 10px; padding: 3px 6px; }
              .info-row { margin-bottom: 2px; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>PRESCRIPTION</h1>
            <div class="patient-name">Patient: ${
              prescription.patient?.full_name || "N/A"
            }</div>
          </div>
          
          <div class="two-column">
            <div class="column">
              <div class="section">
                <h3>Prescribing Doctor</h3>
                <div class="info-row">
                  <span class="label">Name:</span>
                  <span class="value">Dr. ${
                    prescription.doctor?.full_name || "N/A"
                  }</span>
                </div>
                <div class="info-row">
                  <span class="label">Specialization:</span>
                  <span class="value">${
                    prescription.doctor?.specialization || "N/A"
                  }</span>
                </div>
              </div>
              
              <div class="section">
                <h3>Medication Information</h3>
                <div class="info-row">
                  <span class="label">Medication:</span>
                  <span class="value">${prescription.medication_name}</span>
                </div>
                <div class="info-row">
                  <span class="label">Dosage:</span>
                  <span class="value">${prescription.dosage}</span>
                </div>
                <div class="info-row">
                  <span class="label">Frequency:</span>
                  <span class="value">${prescription.frequency}</span>
                </div>
                <div class="info-row">
                  <span class="label">Duration:</span>
                  <span class="value">${prescription.duration}</span>
                </div>
              </div>
            </div>
            
            <div class="column">
              <div class="section">
                <h3>Timeline</h3>
                <div class="info-row">
                  <span class="label">Start Date:</span>
                  <span class="value">${new Date(
                    prescription.start_date
                  ).toLocaleDateString()}</span>
                </div>
                <div class="info-row">
                  <span class="label">End Date:</span>
                  <span class="value">${
                    prescription.end_date
                      ? new Date(prescription.end_date).toLocaleDateString()
                      : "Not specified"
                  }</span>
                </div>
                <div class="info-row">
                  <span class="label">Status:</span>
                  <span class="value">${prescription.status}</span>
                </div>
              </div>
              
              ${
                prescription.appointment
                  ? `
              <div class="section">
                <h3>Related Appointment</h3>
                <div class="info-row">
                  <span class="label">Date:</span>
                  <span class="value">${new Date(
                    prescription.appointment.appointment_date
                  ).toLocaleDateString()}</span>
                </div>
                <div class="info-row">
                  <span class="label">Type:</span>
                  <span class="value">${
                    prescription.appointment.appointment_type
                  }</span>
                </div>
              </div>
              `
                  : ""
              }
            </div>
          </div>
          
          ${
            prescription.instructions
              ? `
          <div class="section">
            <h3>Instructions</h3>
            <div class="info-row">
              <span class="value">${prescription.instructions}</span>
            </div>
          </div>
          `
              : ""
          }
          
          <div class="footer">
            <div>Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</div>
          </div>
          
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() {
                window.close();
              };
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 rounded-t-xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Pill className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Prescription Details
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {prescription.medication_name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Doctor Information */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
              <User className="h-5 w-5 mr-2 text-blue-500" />
              Prescribing Doctor
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Name</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Dr. {prescription.doctor?.full_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Specialization
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.doctor?.specialization}
                </p>
              </div>
            </div>
          </div>

          {/* Medication Information */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
              <Pill className="h-5 w-5 mr-2 text-purple-500" />
              Medication Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Medication
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.medication_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Dosage
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.dosage}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Frequency
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.frequency}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Duration
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.duration}
                </p>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-green-500" />
              Timeline
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Start Date
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {new Date(prescription.start_date).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  End Date
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.end_date
                    ? new Date(prescription.end_date).toLocaleDateString()
                    : "Not specified"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Status
                </p>
                <div className="flex flex-col">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                      prescription.status
                    )}`}
                  >
                    {getStatusIcon(prescription.status)}
                    <span className="ml-1">{prescription.status}</span>
                  </span>
                  {prescription.status === "active" &&
                    daysRemaining !== null && (
                      <span
                        className={`text-xs mt-1 ${
                          daysRemaining <= 3
                            ? "text-red-600 dark:text-red-400"
                            : "text-gray-500 dark:text-gray-400"
                        }`}
                      >
                        {daysRemaining > 0
                          ? `${daysRemaining} days left`
                          : "Expires today"}
                      </span>
                    )}
                </div>
              </div>
            </div>
          </div>

          {/* Instructions */}
          {prescription.instructions && (
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                <FileText className="h-5 w-5 mr-2 text-orange-500" />
                Instructions
              </h3>
              <p className="text-sm text-gray-900 dark:text-white">
                {prescription.instructions}
              </p>
            </div>
          )}

          {/* Appointment Information */}
          {prescription.appointment && (
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-indigo-500" />
                Related Appointment
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Date
                  </p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {new Date(
                      prescription.appointment.appointment_date
                    ).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Type
                  </p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {prescription.appointment.appointment_type}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-6 rounded-b-xl">
          <div className="flex justify-between items-center">
            <div className="flex space-x-3">
              <button
                onClick={handleDownload}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </button>
              <button
                onClick={handlePrint}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Printer className="h-4 w-4 mr-2" />
                Print
              </button>
            </div>
            <button
              onClick={onClose}
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors duration-200 flex items-center"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Prescriptions;
