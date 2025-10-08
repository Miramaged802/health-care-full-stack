import { useState, useEffect } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import MedicalNoteForm from "../../../../components/forms/doctors/MedicalNoteForm.jsx";
import {
  NotebookPen,
  Plus,
  Eye,
  Calendar,
  User,
  AlertCircle,
  XCircle,
  FileText,
  Search,
} from "lucide-react";

const MedicalNotes = () => {
  const { user } = useAuth();
  const [medicalNotes, setMedicalNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [showAddNote, setShowAddNote] = useState(false);
  const [showNoteDetails, setShowNoteDetails] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);

  useEffect(() => {
    if (user?.id) {
      loadMedicalNotesData();
    }
  }, [user]);

  const loadMedicalNotesData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Use the correct service method to get medical notes for this doctor
      const notesData = await dbService.getMedicalNotes({ doctorId: user.id });
      setMedicalNotes(notesData || []);
    } catch (error) {
      console.error("Error loading medical notes data:", error);
      setError("Failed to load medical notes data");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatTime = (timeString) => {
    return new Date(timeString).toLocaleTimeString();
  };

  const handleViewNote = (note) => {
    setSelectedNote(note);
    setShowNoteDetails(true);
  };

  const closeNoteDetails = () => {
    setShowNoteDetails(false);
    setSelectedNote(null);
  };

  const handleAddNote = () => {
    setShowAddNote(true);
  };

  const handleNoteSuccess = (newNote) => {
    setMedicalNotes((prev) => [newNote, ...prev]);
    setShowAddNote(false);
  };

  const filteredNotes = medicalNotes.filter((note) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      note.patient?.full_name?.toLowerCase().includes(searchLower) ||
      note.content?.toLowerCase().includes(searchLower)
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
            Error Loading Medical Notes
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={loadMedicalNotesData}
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
            Medical Notes
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Manage patient medical notes and treatment records
          </p>
        </div>
      </div>

      {/* Medical Notes Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Total Notes
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {medicalNotes.length}
              </p>
            </div>
            <NotebookPen className="h-6 w-6 text-blue-500" />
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
                  medicalNotes.filter((note) => {
                    const noteDate = new Date(note.created_at);
                    const currentMonth = new Date();
                    return (
                      noteDate.getMonth() === currentMonth.getMonth() &&
                      noteDate.getFullYear() === currentMonth.getFullYear()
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
                {new Set(medicalNotes.map((note) => note.patient_id)).size}
              </p>
            </div>
            <User className="h-6 w-6 text-purple-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Recent Notes
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {
                  medicalNotes.filter((note) => {
                    const noteDate = new Date(note.created_at);
                    const sevenDaysAgo = new Date();
                    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                    return noteDate > sevenDaysAgo;
                  }).length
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
            placeholder="Search notes by patient name, diagnosis, or content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
        </div>
      </div>

      {/* Medical Notes List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            All Medical Notes ({filteredNotes.length})
          </h3>
        </div>

        <div className="p-6">
          {filteredNotes.length > 0 ? (
            <div className="space-y-4">
              {filteredNotes.map((note) => (
                <div
                  key={note.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                  onClick={() => handleViewNote(note)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {note.patient?.full_name || "Unknown Patient"}
                        </h4>
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs rounded-full">
                          Medical Note
                        </span>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400 mb-2">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {formatDate(note.created_at)}
                        </div>
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          Dr. {user?.full_name || "Unknown"}
                        </div>
                      </div>

                      {note.diagnosis && (
                        <div className="mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Diagnosis:
                          </span>{" "}
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {note.diagnosis}
                          </span>
                        </div>
                      )}

                      {note.content && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {note.content.substring(0, 150)}
                          {note.content.length > 150 ? "..." : ""}
                        </p>
                      )}

                      {note.treatment_plan && (
                        <div className="mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Treatment Plan:
                          </span>{" "}
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {note.treatment_plan.substring(0, 100)}
                            {note.treatment_plan.length > 100 ? "..." : ""}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewNote(note);
                        }}
                        className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                        title="View Note Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <NotebookPen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {searchTerm ? "No Notes Found" : "No Medical Notes Yet"}
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                {searchTerm
                  ? "Try adjusting your search terms"
                  : "Start by adding your first medical note"}
              </p>
              {!searchTerm && (
                <button
                  onClick={handleAddNote}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center mx-auto"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Note
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Form Modals */}
      <MedicalNoteForm
        isOpen={showAddNote}
        onClose={() => setShowAddNote(false)}
        onSuccess={handleNoteSuccess}
        doctorId={user?.id}
      />

      {/* Note Details Modal */}
      {showNoteDetails && selectedNote && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
            {/* Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 rounded-t-xl">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <NotebookPen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      Medical Note Details
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Comprehensive medical note information
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeNoteDetails}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Patient Name
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {selectedNote.patient?.full_name || "Unknown Patient"}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Doctor
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    Dr.{" "}
                    {selectedNote.doctor?.full_name ||
                      user?.full_name ||
                      "Unknown"}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Created Date
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {formatDate(selectedNote.created_at)} at{" "}
                    {formatTime(selectedNote.created_at)}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Privacy Status
                  </h4>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                      selectedNote.is_private
                        ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200 border border-red-200 dark:border-red-800"
                        : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200 border border-green-200 dark:border-green-800"
                    }`}
                  >
                    {selectedNote.is_private ? "Private" : "Public"}
                  </span>
                </div>
              </div>

              {/* Nurse Information (if applicable) */}
              {selectedNote.nurse_id && selectedNote.nurse && (
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Nurse
                  </h4>
                  <p className="text-gray-900 dark:text-white font-medium">
                    {selectedNote.nurse?.full_name || "Unknown Nurse"}
                  </p>
                </div>
              )}

              {/* Appointment Information (if applicable) */}
              {selectedNote.appointment_id && selectedNote.appointment && (
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                    Related Appointment
                  </h4>
                  <div className="space-y-2">
                    <p className="text-gray-900 dark:text-white font-medium">
                      Date:{" "}
                      {formatDate(selectedNote.appointment.appointment_date)}
                    </p>
                    <p className="text-gray-600 dark:text-gray-400">
                      Type:{" "}
                      {selectedNote.appointment.appointment_type ||
                        "Not specified"}
                    </p>
                  </div>
                </div>
              )}

              {/* Medical Note Content */}
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                  Medical Note Content
                </h4>
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                  <p className="text-gray-900 dark:text-white whitespace-pre-wrap">
                    {selectedNote.content || "No content available"}
                  </p>
                </div>
              </div>

              {/* Updated Date (if different from created date) */}
              {selectedNote.updated_at &&
                selectedNote.updated_at !== selectedNote.created_at && (
                  <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wide">
                      Last Updated
                    </h4>
                    <p className="text-gray-900 dark:text-white font-medium">
                      {formatDate(selectedNote.updated_at)} at{" "}
                      {formatTime(selectedNote.updated_at)}
                    </p>
                  </div>
                )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-6 rounded-b-xl">
              <div className="flex justify-end">
                <button
                  onClick={closeNoteDetails}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors duration-200 flex items-center"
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

export default MedicalNotes;
