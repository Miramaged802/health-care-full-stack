import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { prescriptionService } from "../../../../lib/prescriptionService.js";
import PrescriptionForm from "../../../../components/forms/doctors/PrescriptionForm.jsx";
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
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
} from "lucide-react";

const Prescriptions = () => {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    completed: 0,
    expired: 0,
    cancelled: 0,
  });

  // Form state for creating/editing prescriptions
  const [formData, setFormData] = useState({
    patient_id: "",
    appointment_id: "",
    medication_name: "",
    dosage: "",
    frequency: "",
    duration: "",
    instructions: "",
    start_date: "",
    end_date: "",
    status: "active",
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

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    try {
      const prescriptionData = {
        ...formData,
        doctor_id: user.id,
      };

      await prescriptionService.createPrescription(prescriptionData);
      setShowCreateModal(false);
      resetForm();
      loadPrescriptions();
      loadStats();
    } catch (error) {
      console.error("Error creating prescription:", error);
    }
  };

  const handleUpdatePrescription = async (e) => {
    e.preventDefault();
    try {
      await prescriptionService.updatePrescription(
        selectedPrescription.id,
        formData
      );
      setShowEditModal(false);
      resetForm();
      loadPrescriptions();
      loadStats();
    } catch (error) {
      console.error("Error updating prescription:", error);
    }
  };

  const handleDeletePrescription = async (prescriptionId) => {
    if (window.confirm("Are you sure you want to delete this prescription?")) {
      try {
        await prescriptionService.deletePrescription(prescriptionId);
        loadPrescriptions();
        loadStats();
      } catch (error) {
        console.error("Error deleting prescription:", error);
      }
    }
  };

  const handleStatusUpdate = async (prescriptionId, newStatus) => {
    try {
      await prescriptionService.updatePrescriptionStatus(
        prescriptionId,
        newStatus
      );
      loadPrescriptions();
      loadStats();
    } catch (error) {
      console.error("Error updating prescription status:", error);
    }
  };

  const handleDownloadPrescription = (prescription) => {
    // Create a formatted prescription document
    const prescriptionContent = generatePrescriptionDocument(prescription);

    // Create a blob with the prescription content
    const blob = new Blob([prescriptionContent], { type: "text/html" });
    const url = window.URL.createObjectURL(blob);

    // Create a temporary link element and trigger download
    const link = document.createElement("a");
    link.href = url;
    link.download = `prescription-${
      prescription.id
    }-${prescription.patient?.full_name?.replace(/\s+/g, "-")}.html`;
    document.body.appendChild(link);
    link.click();

    // Clean up
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const handlePrintPrescription = (prescription) => {
    // Create a formatted prescription document
    const prescriptionContent = generatePrescriptionDocument(prescription);

    // Create a new window for printing
    const printWindow = window.open("", "_blank");
    printWindow.document.write(prescriptionContent);
    printWindow.document.close();

    // Wait for content to load then print
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  };

  // عربي: تم تعديل الكود ليكون كل المحتوى في صفحة واحدة للطباعة أو التحميل، بدون تقسيم على صفحات متعددة، مع الحفاظ على نفس واجهة المستخدم.
  // English: The code is modified so that all content appears on a single page for printing or download, with no page breaks, while keeping the UI unchanged.

  const generatePrescriptionDocument = (prescription) => {
    const currentDate = new Date().toLocaleDateString();
    const prescriptionDate = new Date(
      prescription.start_date
    ).toLocaleDateString();
    const endDate = prescription.end_date
      ? new Date(prescription.end_date).toLocaleDateString()
      : "Not specified";

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Prescription - ${prescription.medication_name}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            line-height: 1.6;
            color: #333;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #2563eb;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .header h1 {
            color: #2563eb;
            margin: 0;
            font-size: 28px;
          }
          .header p {
            margin: 5px 0;
            color: #666;
          }
          .section {
            margin-bottom: 25px;
            padding: 15px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            background-color: #f9fafb;
          }
          .section h3 {
            color: #2563eb;
            margin-top: 0;
            margin-bottom: 15px;
            font-size: 18px;
            border-bottom: 1px solid #d1d5db;
            padding-bottom: 5px;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
          }
          .info-item {
            margin-bottom: 10px;
          }
          .info-label {
            font-weight: bold;
            color: #374151;
            margin-bottom: 3px;
          }
          .info-value {
            color: #111827;
          }
          .medication-details {
            background-color: #eff6ff;
            border-color: #3b82f6;
          }
          .instructions {
            background-color: #f0fdf4;
            border-color: #22c55e;
          }
          .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
          }
          .status-active {
            background-color: #dcfce7;
            color: #166534;
          }
          .status-completed {
            background-color: #dbeafe;
            color: #1e40af;
          }
          .status-expired {
            background-color: #fee2e2;
            color: #dc2626;
          }
          .status-cancelled {
            background-color: #f3f4f6;
            color: #374151;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
            color: #666;
            font-size: 14px;
          }
          @media print {
            body {
              margin: 0;
              padding: 15px;
            }
            .section {
              /* Remove page breaks to keep everything on one page */
              break-inside: avoid;
              page-break-inside: avoid;
            }
            html, body {
              width: 100%;
              height: auto;
              /* Force all content to print on one page */
              page-break-before: avoid;
              page-break-after: avoid;
              page-break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>MEDICAL PRESCRIPTION</h1>
          <p>Healthcare Management System</p>
          <p>Generated on: ${currentDate}</p>
        </div>

        <div class="section">
          <h3>Patient Information</h3>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Patient Name:</div>
              <div class="info-value">${
                prescription.patient?.full_name || "N/A"
              }</div>
            </div>
            <div class="info-item">
              <div class="info-label">Email:</div>
              <div class="info-value">${
                prescription.patient?.email || "N/A"
              }</div>
            </div>
          </div>
        </div>

        <div class="section medication-details">
          <h3>Medication Information</h3>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Medication Name:</div>
              <div class="info-value">${prescription.medication_name}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Dosage:</div>
              <div class="info-value">${prescription.dosage}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Frequency:</div>
              <div class="info-value">${prescription.frequency}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Duration:</div>
              <div class="info-value">${prescription.duration}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <h3>Prescription Timeline</h3>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Start Date:</div>
              <div class="info-value">${prescriptionDate}</div>
            </div>
            <div class="info-item">
              <div class="info-label">End Date:</div>
              <div class="info-value">${endDate}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Status:</div>
              <div class="info-value">
                <span class="status-badge status-${prescription.status}">
                  ${prescription.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        ${
          prescription.instructions
            ? `
        <div class="section instructions">
          <h3>Special Instructions</h3>
          <div class="info-value">${prescription.instructions}</div>
        </div>
        `
            : ""
        }
      </body>
      </html>
    `;
  };

  const resetForm = () => {
    setFormData({
      patient_id: "",
      appointment_id: "",
      medication_name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: "",
      start_date: "",
      end_date: "",
      status: "active",
    });
  };

  const openEditModal = (prescription) => {
    setSelectedPrescription(prescription);
    setFormData({
      patient_id: prescription.patient_id,
      appointment_id: prescription.appointment_id,
      medication_name: prescription.medication_name,
      dosage: prescription.dosage,
      frequency: prescription.frequency,
      duration: prescription.duration,
      instructions: prescription.instructions || "",
      start_date: prescription.start_date,
      end_date: prescription.end_date || "",
      status: prescription.status,
    });
    setShowEditModal(true);
  };

  const openViewModal = (prescription) => {
    setSelectedPrescription(prescription);
    setShowViewModal(true);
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
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "completed":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "expired":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "cancelled":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const filteredPrescriptions = prescriptions.filter((prescription) => {
    const matchesSearch =
      prescription.medication_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      prescription.patient?.full_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || prescription.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Prescriptions
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Manage patient prescriptions and medication orders
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Prescription
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
          <div className="flex items-center">
            <FileText className="h-8 w-8 text-primary" />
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
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-green-500" />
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
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-blue-500" />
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
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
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
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
          <div className="flex items-center">
            <XCircle className="h-8 w-8 text-gray-500" />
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
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search prescriptions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
          <div className="sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-700 dark:text-white"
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

      {/* Prescriptions List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Patient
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
              {filteredPrescriptions.map((prescription) => (
                <tr
                  key={prescription.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="h-5 w-5 text-gray-400 mr-2" />
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {prescription.patient?.full_name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {prescription.patient?.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Pill className="h-5 w-5 text-gray-400 mr-2" />
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {prescription.medication_name}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {prescription.dosage} - {prescription.frequency}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                        prescription.status
                      )}`}
                    >
                      {getStatusIcon(prescription.status)}
                      <span className="ml-1">{prescription.status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {new Date(prescription.start_date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => openViewModal(prescription)}
                        className="text-primary hover:text-primary-dark"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => openEditModal(prescription)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() =>
                          handleDeletePrescription(prescription.id)
                        }
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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
              Get started by creating a new prescription.
            </p>
          </div>
        )}
      </div>

      {/* Create Prescription Modal */}
      {showCreateModal && (
        <PrescriptionForm
          title="Create New Prescription"
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleCreatePrescription}
          onClose={() => {
            setShowCreateModal(false);
            resetForm();
          }}
          isEdit={false}
        />
      )}

      {/* Edit Prescription Modal */}
      {showEditModal && (
        <PrescriptionForm
          title="Edit Prescription"
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleUpdatePrescription}
          onClose={() => {
            setShowEditModal(false);
            resetForm();
          }}
          isEdit={true}
        />
      )}

      {/* View Prescription Modal */}
      {showViewModal && selectedPrescription && (
        <ViewPrescriptionModal
          prescription={selectedPrescription}
          onClose={() => setShowViewModal(false)}
          onStatusUpdate={handleStatusUpdate}
          onDownload={handleDownloadPrescription}
          onPrint={handlePrintPrescription}
        />
      )}
    </div>
  );
};

// View Prescription Modal Component
const ViewPrescriptionModal = ({
  prescription,
  onClose,
  onStatusUpdate,
  onDownload,
  onPrint,
}) => {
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
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "completed":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "expired":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "cancelled":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Prescription Details
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <XCircle className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Patient Information */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
              Patient Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Name</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.patient?.full_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Email
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {prescription.patient?.email}
                </p>
              </div>
            </div>
          </div>

          {/* Medication Information */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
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

          {/* Dates and Status */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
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
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                    prescription.status
                  )}`}
                >
                  {getStatusIcon(prescription.status)}
                  <span className="ml-1">{prescription.status}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          {prescription.instructions && (
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                Instructions
              </h3>
              <p className="text-sm text-gray-900 dark:text-white">
                {prescription.instructions}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex space-x-2">
              <button
                onClick={() => onDownload(prescription)}
                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Download className="h-4 w-4 mr-2" />
                Download
              </button>
              <button
                onClick={() => onPrint(prescription)}
                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Printer className="h-4 w-4 mr-2" />
                Print
              </button>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => onStatusUpdate(prescription.id, "completed")}
                disabled={prescription.status === "completed"}
                className="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Mark Complete
              </button>
              <button
                onClick={() => onStatusUpdate(prescription.id, "cancelled")}
                disabled={prescription.status === "cancelled"}
                className="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Prescriptions;
