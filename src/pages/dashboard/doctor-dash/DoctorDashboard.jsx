import { useState, useEffect } from "react";
import { useAuth } from "../../../contexts/AuthContext.jsx";
import { dbService } from "../../../lib/supabase.js";
import { doctorService } from "../../../lib/doctorService.js";
import DoctorDashboardLayout from "./DoctorDashboardLayout.jsx";
import PhotoUpload from "../../../components/common/PhotoUpload.jsx";
import AddScheduleForm from "../../../components/forms/doctors/AddScheduleForm.jsx";
import NewMessageForm from "../../../components/forms/doctors/NewMessageForm.jsx";
import AddAppointmentForm from "../../../components/forms/doctors/AddAppointmentForm.jsx";
import EditAppointmentForm from "../../../components/forms/doctors/EditAppointmentForm.jsx";
import MedicalNoteForm from "../../../components/forms/doctors/MedicalNoteForm.jsx";
import MedicalRecordForm from "../../../components/forms/doctors/MedicalRecordForm.jsx";
import {
  Calendar,
  Users,
  Clock,
  FileText,
  Settings,
  Plus,
  Edit,
  Eye,
  Phone,
  Mail,
  CheckCircle,
  AlertCircle,
  XCircle,
  Activity,
  Heart,
  Search,
  Filter,
  Star,
  Award,
  TrendingUp,
  Save,
  Camera,
  Stethoscope,
  GraduationCap,
  MessageSquare,
  User,
  X,
  Reply,
  Shield,
  Send,
  Download,
} from "lucide-react";

const DoctorDashboard = () => {
  const auth = useAuth();
  const {
    user,
    updateProfile,
    uploadProfilePhoto,
    deleteProfilePhoto,
    loading: authLoading,
  } = auth || {};
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [reports, setReports] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedReview, setSelectedReview] = useState(null);
  const [medicalNotes, setMedicalNotes] = useState([]);
  const [selectedMedicalNote, setSelectedMedicalNote] = useState(null);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [selectedMedicalRecord, setSelectedMedicalRecord] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showPatientDetails, setShowPatientDetails] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [showScheduleDetails, setShowScheduleDetails] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportDetails, setShowReportDetails] = useState(false);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [showMessageDetails, setShowMessageDetails] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [messageFormData, setMessageFormData] = useState({
    recipientId: "",
    recipientRole: "",
    subject: "",
    message: "",
    priority: "normal",
  });
  const [showAddAppointment, setShowAddAppointment] = useState(false);
  const [showMedicalNoteForm, setShowMedicalNoteForm] = useState(false);
  const [selectedAppointmentForNote, setSelectedAppointmentForNote] =
    useState(null);
  const [showMedicalRecordForm, setShowMedicalRecordForm] = useState(false);
  const [selectedAppointmentForRecord, setSelectedAppointmentForRecord] =
    useState(null);
  const [showEditAppointment, setShowEditAppointment] = useState(false);
  const [selectedAppointmentForEdit, setSelectedAppointmentForEdit] =
    useState(null);
  const [showAppointmentDetails, setShowAppointmentDetails] = useState(false);
  const [selectedAppointmentForView, setSelectedAppointmentForView] =
    useState(null);
  const [activeMessageTab, setActiveMessageTab] = useState("received");

  // Profile editing state
  const [profileData, setProfileData] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    address: "",
    department: "",
    license_number: "",
    specialization: "",
    experience_years: "",
    bio: "",
    education: "",
    consultation_fee: "",
    available_for_emergency: false,
    languages_spoken: [],
    certifications: [],
    awards: [],
    clinic_name: "",
    clinic_address: "",
    office_hours: {},
    professional_memberships: [],
    research_interests: "",
    publications: [],
    medical_school: "",
    residency_completed: "",
    fellowship_completed: "",
    board_certifications: [],
    telemedicine_available: true,
    insurance_accepted: [],
    status: "active",
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");

  // Check if auth is loading or user is not authenticated
  if (authLoading || !auth || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {authLoading ? "Loading..." : "Authentication Required"}
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            {authLoading
              ? "Please wait while we authenticate your session."
              : "Please log in to access the doctor dashboard."}
          </p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (user?.id) {
      loadDoctorData();
      // Initialize profile data
      const initialProfileData = {
        full_name: user.full_name || "",
        email: user.email || "",
        phone: user.phone || "",
        date_of_birth: user.date_of_birth || "",
        address: user.address || "",
        department: user.department || "",
        license_number: user.license_number || "",
        specialization: user.specialization || "",
        experience_years: user.experience_years || "",
        bio: user.bio || "",
        education: user.education || "",
        consultation_fee: user.consultation_fee || "",
        available_for_emergency: user.available_for_emergency || false,
        languages_spoken: user.languages_spoken || [],
        certifications: user.certifications || [],
        awards: user.awards || [],
        clinic_name: user.clinic_name || "",
        clinic_address: user.clinic_address || "",
        office_hours: user.office_hours || {},
        professional_memberships: user.professional_memberships || [],
        research_interests: user.research_interests || "",
        publications: user.publications || [],
        medical_school: user.medical_school || "",
        residency_completed: user.residency_completed || "",
        fellowship_completed: user.fellowship_completed || "",
        board_certifications: user.board_certifications || [],
        telemedicine_available: user.telemedicine_available !== false,
        insurance_accepted: user.insurance_accepted || [],
        status: user.status || "active",
      };

      setProfileData(initialProfileData);
    }
  }, [user]);

  const loadDoctorData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Check if user exists
      if (!user?.id) {
        throw new Error("User not authenticated");
      }

      // Use enhanced doctor service for comprehensive data loading
      const dashboardData = await doctorService.getDoctorDashboardData(user.id);

      // Set all data from the enhanced service
      setAppointments(dashboardData.appointments || []);
      setPatients(dashboardData.patients || []);
      setSchedule(dashboardData.schedules || []);
      setReports(dashboardData.reports || []);
      setMessages(dashboardData.messages || []);
      setStats(dashboardData.stats || {});

      // Load reviews separately
      await loadReviews();
      // Load medical notes separately
      await loadMedicalNotes();
      // Load medical records separately
      await loadMedicalRecords();
    } catch (error) {
      console.error("❌ Error loading doctor dashboard data:", error);
      setError(
        error.message || "Failed to load dashboard data - فشل في تحميل البيانات"
      );

      // Set empty fallback data
      setAppointments([]);
      setPatients([]);
      setSchedule([]);
      setReports([]);
      setMessages([]);
      setStats({});
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    try {
      if (!user?.id) return;
      const reviewsData = await dbService.getReviewsByTarget(
        user.id,
        user.role
      );
      setReviews(reviewsData || []);
    } catch (error) {
      console.error("Error loading reviews:", error);
      setReviews([]);
    }
  };

  const loadMedicalNotes = async () => {
    try {
      if (!user?.id) return;
      const notesData = await dbService.getMedicalNotes({ doctorId: user.id });
      setMedicalNotes(notesData || []);
    } catch (error) {
      console.error("Error loading medical notes:", error);
      setMedicalNotes([]);
    }
  };

  const loadMedicalRecords = async () => {
    try {
      if (!user?.id) return;
      const recordsData = await dbService.getMedicalRecords({
        doctorId: user.id,
      });
      setMedicalRecords(recordsData || []);
    } catch (error) {
      console.error("Error loading medical records:", error);
      setMedicalRecords([]);
    }
  };

  // Helper functions for data management
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatTime = (timeString) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Function to refresh statistics without full reload
  const refreshStats = async () => {
    try {
      if (!user?.id) return;

      // Get fresh statistics
      const freshStats = await doctorService.getEnhancedDoctorStats(user.id);
      setStats(freshStats || {});
    } catch (error) {
      console.error("Error refreshing doctor stats:", error);
    }
  };

  // Form success handlers
  const handleScheduleSuccess = (newSchedule) => {
    setSchedule((prev) => [...prev, newSchedule]);
    loadDoctorData(); // Refresh data
    refreshStats(); // Also refresh stats immediately
  };

  const handleMessageSuccess = (newMessage) => {
    setMessages((prev) => [newMessage, ...prev]);
    refreshStats(); // Refresh stats to update message counts
    setShowNewMessage(false);
  };

  const handleAppointmentSuccess = (newAppointment) => {
    setAppointments((prev) => [newAppointment, ...prev]);
    loadDoctorData(); // Refresh data
    refreshStats(); // Also refresh stats immediately
  };

  // Error state
  if (error) {
    return (
      <DoctorDashboardLayout>
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Dashboard Error
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={loadDoctorData}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            >
              Try Again
            </button>
          </div>
        </div>
      </DoctorDashboardLayout>
    );
  }

  return (
    <DoctorDashboardLayout>
      {/* Form Modals */}
      <AddScheduleForm
        isOpen={showAddSchedule}
        onClose={() => setShowAddSchedule(false)}
        onSuccess={handleScheduleSuccess}
        doctorId={user?.id}
      />

      <NewMessageForm
        isOpen={showNewMessage}
        onClose={() => setShowNewMessage(false)}
        onSuccess={handleMessageSuccess}
        senderId={user?.id}
        senderRole="doctor"
      />

      <AddAppointmentForm
        isOpen={showAddAppointment}
        onClose={() => setShowAddAppointment(false)}
        onSuccess={handleAppointmentSuccess}
        doctorId={user?.id}
      />

      <EditAppointmentForm
        isOpen={showEditAppointment}
        onClose={() => {
          setShowEditAppointment(false);
          setSelectedAppointmentForEdit(null);
        }}
        onSuccess={handleAppointmentSuccess}
        appointment={selectedAppointmentForEdit}
      />

      <MedicalNoteForm
        isOpen={showMedicalNoteForm}
        onClose={() => {
          setShowMedicalNoteForm(false);
          setSelectedAppointmentForNote(null);
        }}
        onSuccess={() => {
          loadMedicalNotes();
          loadDoctorData();
          setShowMedicalNoteForm(false);
          setSelectedAppointmentForNote(null);
        }}
        appointment={selectedAppointmentForNote}
        patient={selectedAppointmentForNote?.patient}
        doctorId={user?.id}
      />

      <MedicalRecordForm
        isOpen={showMedicalRecordForm}
        onClose={() => {
          setShowMedicalRecordForm(false);
          setSelectedAppointmentForRecord(null);
        }}
        onSuccess={() => {
          loadMedicalRecords();
          loadDoctorData();
          setShowMedicalRecordForm(false);
          setSelectedAppointmentForRecord(null);
        }}
        appointment={selectedAppointmentForRecord}
        patient={selectedAppointmentForRecord?.patient}
        doctorId={user?.id}
        patients={patients}
      />
    </DoctorDashboardLayout>
  );
};

export default DoctorDashboard;
