import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import MedicalRecordForm from "../../../../components/forms/doctors/MedicalRecordForm.jsx";
import {
  FileText,
  Download,
  Eye,
  Calendar,
  User,
  AlertCircle,
  TestTube,
  Paperclip,
  Clock,
  Tag,
  Plus,
  Pill,
  Activity,
  Shield,
  Stethoscope,
  Heart,
  Brain,
  Eye as EyeIcon,
  Bone,
} from "lucide-react";

const MedicalRecords = () => {
  const { user } = useAuth();
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showMedicalRecordDetails, setShowMedicalRecordDetails] =
    useState(false);
  const [selectedMedicalRecord, setSelectedMedicalRecord] = useState(null);
  const [showAddRecord, setShowAddRecord] = useState(false);
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    if (user?.id) {
      loadMedicalRecords();
      loadPatients();
    }
  }, [user]);

  const loadMedicalRecords = async () => {
    setLoading(true);
    try {
      const recordsData = await dbService.getMedicalRecords({
        patientId: user.id,
      });
      setMedicalRecords(recordsData || []);
    } catch (error) {
      console.error("Failed to load medical records:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      // For patients, we only need their own data
      setPatients([user]);
    } catch (error) {
      console.error("Failed to load patients:", error);
      setPatients([]);
    }
  };

  const handleViewMedicalRecord = (record) => {
    setSelectedMedicalRecord(record);
    setShowMedicalRecordDetails(true);
  };

  const closeMedicalRecordDetails = () => {
    setShowMedicalRecordDetails(false);
    setSelectedMedicalRecord(null);
  };

  const handleAddRecord = () => {
    setShowAddRecord(true);
  };

  const handleRecordSuccess = (newRecord) => {
    setMedicalRecords((prev) => [newRecord, ...prev]);
    setShowAddRecord(false);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getRecordTypeIcon = (recordType) => {
    switch (recordType?.toLowerCase()) {
      case "blood test":
      case "lab test":
        return <TestTube className="h-4 w-4" />;
      case "x-ray":
      case "mri":
      case "ct scan":
      case "imaging":
        return <FileText className="h-4 w-4" />;
      case "consultation":
      case "examination":
      case "follow-up":
        return <User className="h-4 w-4" />;
      case "prescription":
      case "medication":
        return <Pill className="h-4 w-4" />;
      case "surgery":
      case "procedure":
        return <Activity className="h-4 w-4" />;
      case "vaccination":
      case "immunization":
        return <Shield className="h-4 w-4" />;
      case "diagnosis":
        return <Stethoscope className="h-4 w-4" />;
      case "treatment":
        return <Heart className="h-4 w-4" />;
      case "emergency":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getRecordTypeColor = (recordType) => {
    switch (recordType?.toLowerCase()) {
      case "blood test":
      case "lab test":
        return "bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800";
      case "x-ray":
      case "mri":
      case "ct scan":
      case "imaging":
        return "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800";
      case "consultation":
      case "examination":
      case "follow-up":
        return "bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800";
      case "prescription":
      case "medication":
        return "bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800";
      case "surgery":
      case "procedure":
        return "bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800";
      case "vaccination":
      case "immunization":
        return "bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-900/20 dark:text-teal-300 dark:border-teal-800";
      case "diagnosis":
        return "bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-300 dark:border-indigo-800";
      case "treatment":
        return "bg-pink-50 text-pink-700 border border-pink-200 dark:bg-pink-900/20 dark:text-pink-300 dark:border-pink-800";
      case "emergency":
        return "bg-red-100 text-red-800 border border-red-300 dark:bg-red-900/30 dark:text-red-200 dark:border-red-700";
      default:
        return "bg-gray-50 text-gray-700 border border-gray-200 dark:bg-gray-900/20 dark:text-gray-300 dark:border-gray-800";
    }
  };

  const renderTestResults = (testResults) => {
    if (!testResults) return null;

    try {
      const results =
        typeof testResults === "string" ? JSON.parse(testResults) : testResults;

      return (
        <div className="space-y-3">
          {Object.entries(results).map(([key, value]) => (
            <div
              key={key}
              className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-700 rounded"
            >
              <span className="font-medium text-gray-700 dark:text-gray-300 capitalize">
                {key.replace(/_/g, " ")}:
              </span>
              <span className="text-gray-900 dark:text-white">
                {typeof value === "object"
                  ? JSON.stringify(value)
                  : String(value)}
              </span>
            </div>
          ))}
        </div>
      );
    } catch (error) {
      return (
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded">
          <pre className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
            {JSON.stringify(testResults, null, 2)}
          </pre>
        </div>
      );
    }
  };

  const renderAttachments = (attachments) => {
    if (!attachments || attachments.length === 0) return null;

    return (
      <div className="space-y-2">
        {attachments.map((attachment, index) => (
          <div
            key={index}
            className="flex items-center space-x-2 p-2 bg-gray-50 dark:bg-gray-700 rounded"
          >
            <Paperclip className="h-4 w-4 text-gray-500" />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {attachment}
            </span>
            <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm">
              Download
            </button>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Medical Records
        </h2>
        <div className="flex space-x-3">
          <button className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg flex items-center">
            <Download className="h-4 w-4 mr-2" />
            Export Records
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {medicalRecords.map((record) => (
              <div
                key={record.id}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {record.title}
                      </h3>
                      <span
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-2 shadow-sm ${getRecordTypeColor(
                          record.record_type
                        )}`}
                      >
                        {getRecordTypeIcon(record.record_type)}
                        <span className="capitalize">{record.record_type}</span>
                      </span>
                      {record.is_critical && (
                        <span className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800 text-xs font-semibold rounded-lg flex items-center space-x-2 shadow-sm">
                          <AlertCircle className="h-3 w-3" />
                          <span>Critical</span>
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {record.description}
                    </p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-500">
                      <span className="flex items-center space-x-1">
                        <User className="h-3 w-3" />
                        <span>Dr. {record.doctor?.full_name}</span>
                      </span>
                      <span>•</span>
                      <span className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(record.record_date)}</span>
                      </span>
                      {record.attachments && record.attachments.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="flex items-center space-x-1">
                            <Paperclip className="h-3 w-3" />
                            <span>
                              {record.attachments.length} attachment(s)
                            </span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleViewMedicalRecord(record)}
                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    title="View Medical Record Details"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {medicalRecords.length === 0 && (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No medical records available
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Enhanced Medical Record Details Modal */}
      {showMedicalRecordDetails && selectedMedicalRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {selectedMedicalRecord.title}
                  </h3>
                  <div className="flex items-center space-x-3">
                    <span
                      className={`px-4 py-2 text-sm font-semibold rounded-lg flex items-center space-x-2 shadow-sm ${getRecordTypeColor(
                        selectedMedicalRecord.record_type
                      )}`}
                    >
                      {getRecordTypeIcon(selectedMedicalRecord.record_type)}
                      <span className="capitalize">
                        {selectedMedicalRecord.record_type}
                      </span>
                    </span>
                    {selectedMedicalRecord.is_critical && (
                      <span className="px-4 py-2 bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800 text-sm font-semibold rounded-lg flex items-center space-x-2 shadow-sm">
                        <AlertCircle className="h-4 w-4" />
                        <span>Critical</span>
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={closeMedicalRecordDetails}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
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

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center space-x-2">
                      <Tag className="h-4 w-4" />
                      <span>Basic Information</span>
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Record Type:
                        </span>
                        <span className="text-gray-900 dark:text-white">
                          {selectedMedicalRecord.record_type}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Doctor:
                        </span>
                        <span className="text-gray-900 dark:text-white">
                          Dr. {selectedMedicalRecord.doctor?.full_name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Record Date:
                        </span>
                        <span className="text-gray-900 dark:text-white">
                          {formatDate(selectedMedicalRecord.record_date)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Created:
                        </span>
                        <span className="text-gray-900 dark:text-white">
                          {formatDateTime(selectedMedicalRecord.created_at)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          Last Updated:
                        </span>
                        <span className="text-gray-900 dark:text-white">
                          {formatDateTime(selectedMedicalRecord.updated_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                      Description
                    </h4>
                    <p className="text-gray-900 dark:text-white break-words whitespace-pre-wrap">
                      {selectedMedicalRecord.description ||
                        "No description provided"}
                    </p>
                  </div>
                </div>

                {/* Test Results and Attachments */}
                <div className="space-y-4">
                  {/* Test Results */}
                  {selectedMedicalRecord.test_results && (
                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center space-x-2">
                        <TestTube className="h-4 w-4" />
                        <span>Test Results</span>
                      </h4>
                      {renderTestResults(selectedMedicalRecord.test_results)}
                    </div>
                  )}

                  {/* Attachments */}
                  {selectedMedicalRecord.attachments &&
                    selectedMedicalRecord.attachments.length > 0 && (
                      <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center space-x-2">
                          <Paperclip className="h-4 w-4" />
                          <span>
                            Attachments (
                            {selectedMedicalRecord.attachments.length})
                          </span>
                        </h4>
                        {renderAttachments(selectedMedicalRecord.attachments)}
                      </div>
                    )}
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t border-gray-200 dark:border-gray-700 mt-6">
                <button
                  onClick={closeMedicalRecordDetails}
                  className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Medical Record Form Modal */}
      <MedicalRecordForm
        isOpen={showAddRecord}
        onClose={() => setShowAddRecord(false)}
        onSuccess={handleRecordSuccess}
        patient={user}
        doctorId={user?.id}
        patients={patients}
      />
    </div>
  );
};

export default MedicalRecords;
