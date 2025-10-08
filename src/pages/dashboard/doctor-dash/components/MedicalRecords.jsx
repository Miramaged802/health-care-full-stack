import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import MedicalRecordForm from "../../../../components/forms/doctors/MedicalRecordForm.jsx";
import {
  ClipboardPlus,
  Plus,
  Eye,
  Calendar,
  User,
  AlertCircle,
  XCircle,
  FileText,
  Search,
  Download,
  TestTube,
  Activity,
  Heart,
  Brain,
  Pill,
  Edit,
} from "lucide-react";

const MedicalRecords = () => {
  const auth = useAuth();
  const { user } = auth || {};
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [showAddRecord, setShowAddRecord] = useState(false);
  const [showRecordDetails, setShowRecordDetails] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [recordToEdit, setRecordToEdit] = useState(null);

  // Check if user is authenticated
  if (!auth || !user) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Loading...
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Please wait while we load your medical records.
          </p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (user?.id) {
      loadMedicalRecordsData();
      loadPatientsData();
    }
  }, [user]);

  const loadMedicalRecordsData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Use the correct service method to get medical records for this doctor
      const recordsData = await dbService.getMedicalRecords({
        doctorId: user.id,
      });

      setMedicalRecords(recordsData || []);
    } catch (error) {
      console.error("Error loading medical records data:", error);
      setError("Failed to load medical records data");
    } finally {
      setLoading(false);
    }
  };

  const loadPatientsData = async () => {
    try {
      // Get patients from appointments for this doctor
      const appointments = await dbService.getAppointments(user.id, "doctor");
      const uniquePatients =
        appointments?.reduce((acc, appointment) => {
          if (
            appointment.patient &&
            !acc.find((p) => p.id === appointment.patient_id)
          ) {
            acc.push({
              id: appointment.patient_id,
              ...appointment.patient,
            });
          }
          return acc;
        }, []) || [];

      setPatients(uniquePatients);
    } catch (error) {
      console.error("Error loading patients data:", error);
      setPatients([]);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatTime = (timeString) => {
    return new Date(timeString).toLocaleTimeString();
  };

  const handleViewRecord = (record) => {
    setSelectedRecord(record);
    setShowRecordDetails(true);
  };

  const closeRecordDetails = () => {
    setShowRecordDetails(false);
    setSelectedRecord(null);
  };

  const handleAddRecord = () => {
    setRecordToEdit(null);
    setShowAddRecord(true);
  };

  const handleEditRecord = (record) => {
    setRecordToEdit(record);
    setShowAddRecord(true);
  };

  const handleRecordSuccess = (newRecord) => {
    if (recordToEdit) {
      // Update existing record in the list
      setMedicalRecords((prev) =>
        prev.map((record) => (record.id === newRecord.id ? newRecord : record))
      );
    } else {
      // Add new record to the list
      setMedicalRecords((prev) => [newRecord, ...prev]);
    }
    setShowAddRecord(false);
    setRecordToEdit(null);
  };

  const filteredRecords = medicalRecords.filter((record) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      record.patient?.full_name?.toLowerCase().includes(searchLower) ||
      record.record_type?.toLowerCase().includes(searchLower) ||
      record.description?.toLowerCase().includes(searchLower) ||
      record.diagnosis?.toLowerCase().includes(searchLower)
    );
  });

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
            Error Loading Medical Records
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadMedicalRecordsData}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Medical Records
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Manage comprehensive patient medical records and documentation
          </p>
        </div>
        <button
          onClick={handleAddRecord}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Record
        </button>
      </div>

      {/* Medical Records Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Records
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {medicalRecords.length}
              </p>
            </div>
            <ClipboardPlus className="h-6 w-6 text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                This Month
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {
                  medicalRecords.filter((record) => {
                    const recordDate = new Date(record.created_at);
                    const currentMonth = new Date();
                    return (
                      recordDate.getMonth() === currentMonth.getMonth() &&
                      recordDate.getFullYear() === currentMonth.getFullYear()
                    );
                  }).length
                }
              </p>
            </div>
            <Calendar className="h-6 w-6 text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Unique Patients
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {
                  new Set(medicalRecords.map((record) => record.patient_id))
                    .size
                }
              </p>
            </div>
            <User className="h-6 w-6 text-purple-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Record Types
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {
                  new Set(medicalRecords.map((record) => record.record_type))
                    .size
                }
              </p>
            </div>
            <FileText className="h-6 w-6 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search records by patient name, type, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
      </div>

      {/* Medical Records List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            All Medical Records ({filteredRecords.length})
          </h3>
        </div>

        <div className="p-6">
          {filteredRecords.length > 0 ? (
            <div className="space-y-4">
              {filteredRecords.map((record) => (
                <div
                  key={record.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                  onClick={() => handleViewRecord(record)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {record.patient?.full_name || "Unknown Patient"}
                        </h4>
                        <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs rounded-full">
                          {record.record_type || "Medical Record"}
                        </span>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400 mb-2">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {formatDate(record.created_at)}
                        </div>
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          Dr. {user?.full_name || "Unknown"}
                        </div>
                      </div>

                      {record.diagnosis && (
                        <div className="mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Diagnosis:
                          </span>{" "}
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {record.diagnosis}
                          </span>
                        </div>
                      )}

                      {record.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {record.description.substring(0, 150)}
                          {record.description.length > 150 ? "..." : ""}
                        </p>
                      )}

                      {record.treatment && (
                        <div className="mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Treatment:
                          </span>{" "}
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {record.treatment.substring(0, 100)}
                            {record.treatment.length > 100 ? "..." : ""}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewRecord(record);
                        }}
                        className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                        title="View Record Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditRecord(record);
                        }}
                        className="text-orange-600 hover:text-orange-800 dark:text-orange-400 dark:hover:text-orange-300"
                        title="Edit Record"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      {record.file_url && (
                        <a
                          href={record.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                          title="Download File"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <ClipboardPlus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {searchTerm ? "No Records Found" : "No Medical Records Yet"}
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                {searchTerm
                  ? "Try adjusting your search terms"
                  : "Start by adding your first medical record"}
              </p>
              {!searchTerm && (
                <button
                  onClick={handleAddRecord}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center mx-auto"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Record
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Form Modals */}
      <MedicalRecordForm
        isOpen={showAddRecord}
        onClose={() => {
          setShowAddRecord(false);
          setRecordToEdit(null);
        }}
        onSuccess={handleRecordSuccess}
        doctorId={user?.id}
        patients={patients}
        recordToEdit={recordToEdit}
      />

      {/* Record Details Modal */}
      {showRecordDetails && selectedRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                <ClipboardPlus className="h-5 w-5 mr-2" />
                Medical Record Details
              </h2>
              <button
                onClick={closeRecordDetails}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>

            {/* Record Content */}
            <div className="p-6 space-y-6">
              {/* Patient Information */}
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                  Patient Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Patient Name
                    </p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedRecord.patient?.full_name || "Unknown"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Date Created
                    </p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {formatDate(selectedRecord.created_at)} at{" "}
                      {formatTime(selectedRecord.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Record Type
                    </p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedRecord.record_type || "Medical Record"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Status
                    </p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedRecord.status || "Active"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Diagnosis */}
              {selectedRecord.diagnosis && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Diagnosis
                  </h3>
                  <div className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    <p className="text-gray-700 dark:text-gray-300">
                      {selectedRecord.diagnosis}
                    </p>
                  </div>
                </div>
              )}

              {/* Description */}
              {selectedRecord.description && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Description
                  </h3>
                  <div className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {selectedRecord.description}
                    </p>
                  </div>
                </div>
              )}

              {/* Treatment */}
              {selectedRecord.treatment && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Treatment
                  </h3>
                  <div className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {selectedRecord.treatment}
                    </p>
                  </div>
                </div>
              )}

              {/* Test Results */}
              {selectedRecord.test_results && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <TestTube className="h-5 w-5 mr-2 text-purple-500" />
                    Test Results
                  </h3>
                  <div className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    {typeof selectedRecord.test_results === "string" ? (
                      <div className="space-y-2">
                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                          {selectedRecord.test_results}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {Object.entries(selectedRecord.test_results).map(
                          ([key, value]) => (
                            <div
                              key={key}
                              className="border-b border-gray-200 dark:border-gray-600 pb-3 last:border-b-0"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 capitalize">
                                  {key.replace(/_/g, " ")}
                                </span>
                              </div>
                              <div className="bg-gray-50 dark:bg-gray-800 rounded p-3">
                                {typeof value === "object" && value !== null ? (
                                  <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                                    {JSON.stringify(value, null, 2)}
                                  </pre>
                                ) : (
                                  <span className="text-sm text-gray-700 dark:text-gray-300">
                                    {String(value)}
                                  </span>
                                )}
                              </div>
                            </div>
                          )
                        )}
                        <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                            <span>
                              Total Results:{" "}
                              {Object.keys(selectedRecord.test_results).length}
                            </span>
                            <span>
                              Last Updated:{" "}
                              {selectedRecord.updated_at
                                ? new Date(
                                    selectedRecord.updated_at
                                  ).toLocaleDateString()
                                : "N/A"}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Medications */}
              {selectedRecord.medications &&
                selectedRecord.medications.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                      Medications
                    </h3>
                    <div className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                      <ul className="space-y-2">
                        {selectedRecord.medications.map((medication, index) => (
                          <li
                            key={index}
                            className="text-gray-700 dark:text-gray-300"
                          >
                            • {medication}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

              {/* Attachments */}
              {selectedRecord.file_url && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                    Attachments
                  </h3>
                  <div className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    <a
                      href={selectedRecord.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download File
                    </a>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  onClick={() => {
                    closeRecordDetails();
                    handleEditRecord(selectedRecord);
                  }}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors flex items-center"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Record
                </button>
                <button
                  onClick={closeRecordDetails}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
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

export default MedicalRecords;
