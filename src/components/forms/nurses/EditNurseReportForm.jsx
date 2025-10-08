import { useState, useEffect, useMemo, useCallback } from "react";
import { X, FileText, User, Calendar, Save, Activity } from "lucide-react";
import { dbService } from "../../../lib/supabase.js";
import { nurseService } from "../../../lib/nurseService.js";
import performanceService from "../../../lib/performanceService.js";

const EditNurseReportForm = ({
  isOpen,
  onClose,
  onSuccess,
  report,
  nurseId,
}) => {
  const [formData, setFormData] = useState({
    patientId: "",
    doctorId: "",
    appointmentId: "", // Add appointment ID
    type: "nursing", // Default type
    title: "",
    content: "",
    findings: "",
    recommendations: "",
    symptoms: "",
    diagnosis: "",
    medications: "",
    allergies: "",
    labResults: "",
    imagingFindings: "",
    vitals: {
      heartRate: "",
      bloodPressure: "",
      temperature: "",
      respirationRate: "",
      oxygenSaturation: "",
      bloodGlucose: "",
    },
    painScale: "",
    mentalStatus: "",
    mobilityLevel: "",
    woundStatus: "",
    devices: "",
    followUpDate: "",
    careGoals: "",
    consentObtained: false,
    emergencyContactName: "",
    emergencyContactPhone: "",
    safetyRisks: "",
    nutritionStatus: "",
    hydrationStatus: "",
    elimination: "",
    sleepPattern: "",
    educationProvided: "",
  });
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]); // Add appointments state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dataLoading, setDataLoading] = useState(false);

  // Report type options
  const reportTypes = [
    { value: "medical", label: "Medical Report" },
    { value: "nursing", label: "Nursing Report" },
    { value: "lab", label: "Lab Report" },
    { value: "imaging", label: "Imaging Report" },
    { value: "discharge", label: "Discharge Report" },
    { value: "progress", label: "Progress Report" },
  ];

  // Memoized data loading with caching
  const loadPatients = useCallback(async () => {
    const cacheKey = `nurse-patients-${nurseId}`;
    const cachedPatients = performanceService.getCache(cacheKey);

    if (cachedPatients) {
      setPatients(cachedPatients);
      return;
    }

    setDataLoading(true);
    try {
      // Get patients from nurse assignments (preferred) or nurse requests (fallback)
      let patientList = [];

      try {
        const assignments = await nurseService.getNursePatients(nurseId);
        if (assignments && assignments.length > 0) {
          patientList = assignments.map((assignment) => ({
            id: assignment.patient.id,
            full_name: assignment.patient.full_name,
            email: assignment.patient.email || "",
            phone: assignment.patient.phone || "",
            ...assignment.patient,
          }));
        }
      } catch (error) {
        console.warn(
          "Could not load assigned patients, trying nurse requests:",
          error
        );
      }

      // Fallback to nurse requests if no assignments
      if (patientList.length === 0) {
        const requests = await dbService.getNurseRequests(nurseId, "nurse");
        patientList =
          requests?.reduce((acc, request) => {
            if (
              request.patient &&
              !acc.find((p) => p.id === request.patient_id)
            ) {
              acc.push({
                id: request.patient_id,
                ...request.patient,
              });
            }
            return acc;
          }, []) || [];
      }

      setPatients(patientList);
      // Cache for 5 minutes
      performanceService.setCache(cacheKey, patientList, 5 * 60 * 1000);
    } catch (error) {
      console.error("Error loading patients:", error);
    } finally {
      setDataLoading(false);
    }
  }, [nurseId]);

  const loadDoctors = useCallback(async () => {
    const cacheKey = "all-doctors";
    const cachedDoctors = performanceService.getCache(cacheKey);

    if (cachedDoctors) {
      setDoctors(cachedDoctors);
      return;
    }

    setDataLoading(true);
    try {
      // Prefer explicit doctors API, fallback to generic role-based loader
      let list = [];
      try {
        list = await dbService.getAllDoctors();
      } catch (e) {
        // ignore and fallback
      }
      if (!list || list.length === 0) {
        try {
          list = await nurseService.getAllUsersByRole("doctor");
        } catch (e2) {
          // ignore
        }
      }
      setDoctors(list || []);
      // Cache for 10 minutes
      performanceService.setCache(cacheKey, list || [], 10 * 60 * 1000);
    } catch (e) {
      setDoctors([]);
    } finally {
      setDataLoading(false);
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    const cacheKey = `nurse-appointments-${nurseId}`;
    const cachedAppointments = performanceService.getCache(cacheKey);

    if (cachedAppointments) {
      setAppointments(cachedAppointments);
      return;
    }

    setDataLoading(true);
    try {
      // Get appointments for the nurse's patients
      let appointmentList = [];

      try {
        // Try to get appointments from nurse assignments
        const assignments = await nurseService.getNursePatients(nurseId);
        if (assignments && assignments.length > 0) {
          const patientIds = assignments.map(
            (a) => a.patient_id || a.patient?.id
          );

          // Get appointments for these patients
          const { data, error } = await dbService.supabase
            .from("appointments")
            .select(
              `
              id,
              appointment_date,
              appointment_time,
              appointment_type,
              status,
              patient:profiles!appointments_patient_id_fkey(id, full_name),
              doctor:profiles!appointments_doctor_id_fkey(id, full_name)
            `
            )
            .in("patient_id", patientIds)
            .order("appointment_date", { ascending: false });

          if (error) throw error;
          appointmentList = data || [];
        }
      } catch (error) {
        console.warn("Could not load appointments from assignments:", error);
      }

      // If no appointments found, try to get from nurse requests
      if (appointmentList.length === 0) {
        try {
          const requests = await nurseService.getCareRequests(nurseId);
          if (requests && requests.length > 0) {
            const patientIds = [...new Set(requests.map((r) => r.patient_id))];

            const { data, error } = await dbService.supabase
              .from("appointments")
              .select(
                `
                id,
                appointment_date,
                appointment_time,
                appointment_type,
                status,
                patient:profiles!appointments_patient_id_fkey(id, full_name),
                doctor:profiles!appointments_doctor_id_fkey(id, full_name)
              `
              )
              .in("patient_id", patientIds)
              .order("appointment_date", { ascending: false });

            if (error) throw error;
            appointmentList = data || [];
          }
        } catch (error) {
          console.warn("Could not load appointments from requests:", error);
        }
      }

      setAppointments(appointmentList);
      // Cache for 5 minutes
      performanceService.setCache(cacheKey, appointmentList, 5 * 60 * 1000);
    } catch (error) {
      console.error("Error loading appointments:", error);
      setAppointments([]);
    } finally {
      setDataLoading(false);
    }
  }, [nurseId]);

  // Load data and populate form when form opens
  useEffect(() => {
    if (isOpen && report) {
      // Load data in parallel
      Promise.all([loadPatients(), loadDoctors(), loadAppointments()]);

      // Parse the report data and set form data
      setFormData({
        patientId: report.patient_id || "",
        doctorId: report.doctor_id || "",
        appointmentId: report.appointment_id || "", // Add appointment_id
        type: report.type || "nursing", // Use report type
        title: report.title || "",
        content: report.content || "",
        findings: report.findings || "",
        recommendations: report.recommendations || "",
        symptoms: report.symptoms || "",
        diagnosis: report.diagnosis || "",
        medications: report.medications || "",
        allergies: report.allergies || "",
        labResults: report.lab_results || "",
        imagingFindings: report.imaging_findings || "",
        vitals: report.vitals || {
          heartRate: "",
          bloodPressure: "",
          temperature: "",
          respirationRate: "",
          oxygenSaturation: "",
          bloodGlucose: "",
        },
        painScale: report.pain_scale || "",
        mentalStatus: report.mental_status || "",
        mobilityLevel: report.mobility_level || "",
        woundStatus: report.wound_status || "",
        devices: report.devices || "",
        followUpDate: report.follow_up_date || "",
        careGoals: report.care_goals || "",
        consentObtained: !!report.consent_obtained,
        emergencyContactName: report.emergency_contact_name || "",
        emergencyContactPhone: report.emergency_contact_phone || "",
        safetyRisks: report.safety_risks || "",
        nutritionStatus: report.nutrition_status || "",
        hydrationStatus: report.hydration_status || "",
        elimination: report.elimination || "",
        sleepPattern: report.sleep_pattern || "",
        educationProvided: report.education_provided || "",
      });
    }
  }, [isOpen, report, loadPatients, loadDoctors, loadAppointments]);

  // Memoized form submission with performance monitoring
  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setLoading(true);
      setError("");

      try {
        // Create updated report data matching the exact database schema
        const reportData = {
          patient_id: formData.patientId,
          doctor_id: formData.doctorId || null,
          appointment_id: formData.appointmentId || null, // Add appointment_id
          title: formData.title,
          content: formData.content,
          findings: formData.findings,
          recommendations: formData.recommendations,
          type: formData.type, // Use selected type
          status: "pending",
          created_by: nurseId,
          created_by_role: "nurse",
          nurse_id: nurseId, // Add nurse_id field
          // Additional detailed fields
          symptoms: formData.symptoms || null,
          diagnosis: formData.diagnosis || null,
          medications: formData.medications || null,
          allergies: formData.allergies || null,
          lab_results: formData.labResults || null,
          imaging_findings: formData.imagingFindings || null,
          vitals: formData.vitals || null,
          pain_scale: formData.painScale || null,
          mental_status: formData.mentalStatus || null,
          mobility_level: formData.mobilityLevel || null,
          wound_status: formData.woundStatus || null,
          devices: formData.devices || null,
          follow_up_date: formData.followUpDate || null,
          care_goals: formData.careGoals || null,
          consent_obtained: !!formData.consentObtained,
          emergency_contact_name: formData.emergencyContactName || null,
          emergency_contact_phone: formData.emergencyContactPhone || null,
          safety_risks: formData.safetyRisks || null,
          nutrition_status: formData.nutritionStatus || null,
          hydration_status: formData.hydrationStatus || null,
          elimination: formData.elimination || null,
          sleep_pattern: formData.sleepPattern || null,
          education_provided: formData.educationProvided || null,
        };

        // Use performance monitoring
        const result = await performanceService.measureAsyncPerformance(
          "UpdateNurseReport",
          async () => {
            try {
              // Try to update report directly using Supabase
              const { data, error } = await dbService.supabase
                .from("reports")
                .update(reportData)
                .eq("id", report.id)
                .select(
                  `
                  *,
                  patient:profiles!reports_patient_id_fkey(full_name, email),
                  doctor:profiles!reports_doctor_id_fkey(full_name, email)
                `
                )
                .single();

              if (error) throw error;
              return data;
            } catch (directError) {
              console.warn(
                "Direct report update failed, trying service:",
                directError
              );
              // Fallback to service method
              return await dbService.updateNurseReport(report.id, reportData);
            }
          }
        );

        if (result) {
          // Clear related caches
          performanceService.clearCache();

          onSuccess && onSuccess(result);
          onClose();
        }
      } catch (error) {
        console.error("Error updating report:", error);
        setError(error.message || "Failed to update report");
      } finally {
        setLoading(false);
      }
    },
    [formData, nurseId, report?.id, onSuccess, onClose]
  );

  // Memoized form change handler
  const handleChange = useCallback((field, value) => {
    if (field.startsWith("vitals.")) {
      const vitalField = field.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        vitals: {
          ...prev.vitals,
          [vitalField]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  }, []);

  // Memoized loading states
  const isLoading = useMemo(
    () => loading || dataLoading,
    [loading, dataLoading]
  );

  if (!isOpen || !report) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Edit Nursing Report
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-200 text-sm">
              {error}
            </div>
          )}

          {/* Patient, Doctor, Appointment, and Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <User className="h-4 w-4 inline mr-1" />
                Patient *
              </label>
              <select
                value={formData.patientId}
                onChange={(e) => handleChange("patientId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
                disabled={dataLoading}
              >
                <option value="">
                  {dataLoading ? "Loading patients..." : "Select Patient"}
                </option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <FileText className="h-4 w-4 inline mr-1" />
                Doctor *
              </label>
              <select
                value={formData.doctorId}
                onChange={(e) => handleChange("doctorId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
                disabled={dataLoading}
              >
                <option value="">
                  {dataLoading ? "Loading doctors..." : "Select Doctor"}
                </option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Calendar className="h-4 w-4 inline mr-1" />
                Appointment (Optional)
              </label>
              <select
                value={formData.appointmentId}
                onChange={(e) => handleChange("appointmentId", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                disabled={dataLoading}
              >
                <option value="">Select Appointment (Optional)</option>
                {appointments.map((appointment) => (
                  <option key={appointment.id} value={appointment.id}>
                    {appointment.patient?.full_name} -{" "}
                    {new Date(
                      appointment.appointment_date
                    ).toLocaleDateString()}{" "}
                    {appointment.appointment_time} (
                    {appointment.appointment_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Activity className="h-4 w-4 inline mr-1" />
                Report Type *
              </label>
              <select
                value={formData.type}
                onChange={(e) => handleChange("type", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                {reportTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Report Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => handleChange("title", e.target.value)}
              placeholder="Brief title for the report"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
          </div>

          {/* Content and Findings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Content *
              </label>
              <textarea
                rows={4}
                value={formData.content}
                onChange={(e) => handleChange("content", e.target.value)}
                placeholder="Report content about patient's status..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Findings
              </label>
              <textarea
                rows={2}
                value={formData.findings}
                onChange={(e) => handleChange("findings", e.target.value)}
                placeholder="Key findings (e.g., vitals summary, observations)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
          </div>

          {/* Detailed Clinical Data */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Symptoms
              </label>
              <textarea
                rows={2}
                value={formData.symptoms}
                onChange={(e) => handleChange("symptoms", e.target.value)}
                placeholder="Patient reported symptoms..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Diagnosis
              </label>
              <input
                type="text"
                value={formData.diagnosis}
                onChange={(e) => handleChange("diagnosis", e.target.value)}
                placeholder="Provisional/confirmed diagnosis"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Medications
              </label>
              <textarea
                rows={2}
                value={formData.medications}
                onChange={(e) => handleChange("medications", e.target.value)}
                placeholder="Current medications and dosages..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Allergies
              </label>
              <input
                type="text"
                value={formData.allergies}
                onChange={(e) => handleChange("allergies", e.target.value)}
                placeholder="Known allergies"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Lab Results
              </label>
              <textarea
                rows={2}
                value={formData.labResults}
                onChange={(e) => handleChange("labResults", e.target.value)}
                placeholder="Notable lab values..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Imaging Findings
              </label>
              <textarea
                rows={2}
                value={formData.imagingFindings}
                onChange={(e) =>
                  handleChange("imagingFindings", e.target.value)
                }
                placeholder="Imaging observations (X-ray/CT/MRI/US)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
          </div>

          {/* Vitals */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Vitals
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={formData.vitals.heartRate}
                onChange={(e) =>
                  handleChange("vitals.heartRate", e.target.value)
                }
                placeholder="Heart Rate (bpm)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={formData.vitals.bloodPressure}
                onChange={(e) =>
                  handleChange("vitals.bloodPressure", e.target.value)
                }
                placeholder="BP (mmHg)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={formData.vitals.temperature}
                onChange={(e) =>
                  handleChange("vitals.temperature", e.target.value)
                }
                placeholder="Temp (°C)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={formData.vitals.respirationRate}
                onChange={(e) =>
                  handleChange("vitals.respirationRate", e.target.value)
                }
                placeholder="Resp Rate (/min)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={formData.vitals.oxygenSaturation}
                onChange={(e) =>
                  handleChange("vitals.oxygenSaturation", e.target.value)
                }
                placeholder="SpO2 (%)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <input
                type="text"
                value={formData.vitals.bloodGlucose}
                onChange={(e) =>
                  handleChange("vitals.bloodGlucose", e.target.value)
                }
                placeholder="Glucose (mg/dL)"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Pain Scale (0-10)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={formData.painScale}
                onChange={(e) => handleChange("painScale", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Mental Status
              </label>
              <input
                type="text"
                value={formData.mentalStatus}
                onChange={(e) => handleChange("mentalStatus", e.target.value)}
                placeholder="Alert/Oriented/Confused..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Mobility Level
              </label>
              <input
                type="text"
                value={formData.mobilityLevel}
                onChange={(e) => handleChange("mobilityLevel", e.target.value)}
                placeholder="Independent/Assisted/Bed-bound"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Wound Status
              </label>
              <input
                type="text"
                value={formData.woundStatus}
                onChange={(e) => handleChange("woundStatus", e.target.value)}
                placeholder="Location/Stage/Size/Dressing"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Devices
              </label>
              <input
                type="text"
                value={formData.devices}
                onChange={(e) => handleChange("devices", e.target.value)}
                placeholder="IV/Catheter/Oxygen etc."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Follow-up Date
              </label>
              <input
                type="date"
                value={formData.followUpDate}
                onChange={(e) => handleChange("followUpDate", e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Care Goals
              </label>
              <textarea
                rows={2}
                value={formData.careGoals}
                onChange={(e) => handleChange("careGoals", e.target.value)}
                placeholder="Short/long term goals"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                id="consentObtained"
                type="checkbox"
                checked={formData.consentObtained}
                onChange={(e) =>
                  handleChange("consentObtained", e.target.checked)
                }
                className="h-4 w-4"
              />
              <label
                htmlFor="consentObtained"
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Consent Obtained
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Emergency Contact Name
              </label>
              <input
                type="text"
                value={formData.emergencyContactName}
                onChange={(e) =>
                  handleChange("emergencyContactName", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Emergency Contact Phone
              </label>
              <input
                type="text"
                value={formData.emergencyContactPhone}
                onChange={(e) =>
                  handleChange("emergencyContactPhone", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Safety Risks
              </label>
              <textarea
                rows={2}
                value={formData.safetyRisks}
                onChange={(e) => handleChange("safetyRisks", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Nutrition Status
              </label>
              <input
                type="text"
                value={formData.nutritionStatus}
                onChange={(e) =>
                  handleChange("nutritionStatus", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Hydration Status
              </label>
              <input
                type="text"
                value={formData.hydrationStatus}
                onChange={(e) =>
                  handleChange("hydrationStatus", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Elimination
              </label>
              <input
                type="text"
                value={formData.elimination}
                onChange={(e) => handleChange("elimination", e.target.value)}
                placeholder="Bowel/Urine notes"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Sleep Pattern
              </label>
              <input
                type="text"
                value={formData.sleepPattern}
                onChange={(e) => handleChange("sleepPattern", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Education Provided
              </label>
              <textarea
                rows={2}
                value={formData.educationProvided}
                onChange={(e) =>
                  handleChange("educationProvided", e.target.value)
                }
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
          </div>

          {/* Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Recommendations
              </label>
              <textarea
                rows={3}
                value={formData.recommendations}
                onChange={(e) =>
                  handleChange("recommendations", e.target.value)
                }
                placeholder="Care recommendations and instructions..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {loading ? "Updating..." : "Loading..."}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Report
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditNurseReportForm;
