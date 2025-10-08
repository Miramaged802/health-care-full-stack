import { dbService, supabase } from "./supabase.js";

/**
 * Unified Nurse Service Layer - Enhanced database operations with fallback support
 * Technical Lead: Full-stack implementation with Supabase integration and error resilience
 */
export const nurseService = {
  /**
   * Get comprehensive nurse dashboard data with error resilience and fallback support
   */
  async getNurseDashboardData(nurseId) {
    try {
      // Try enhanced data loading first
      const enhancedData = await this.getEnhancedDashboardData(nurseId);
      if (enhancedData && Object.keys(enhancedData.stats || {}).length > 0) {
        return enhancedData;
      }

      // Fallback to simple data loading if enhanced fails
      console.log("Enhanced loading failed, using simple fallback");
      return await this.getSimpleDashboardData(nurseId);
    } catch (error) {
      console.error("Error loading nurse dashboard data:", error);
      return this.getEmptyDashboardData();
    }
  },

  /**
   * Enhanced dashboard data loading with parallel operations
   */
  async getEnhancedDashboardData(nurseId) {
    try {
      // Parallel data loading with individual error handling
      const [
        profile,
        shiftRequests,
        nurseReports,
        messages,
        patientAssignments,
        careRequests,
        activities,
        dashboardStats,
      ] = await Promise.allSettled([
        dbService.getProfile(nurseId),
        this.getShiftRequests(nurseId),
        this.getNurseReports(nurseId),
        this.getNurseMessages(nurseId),
        this.getNursePatients(nurseId),
        this.getCareRequests(nurseId),
        this.getNurseActivities(nurseId),
        this.getEnhancedNurseStats(nurseId),
      ]);

      return {
        profile: this.extractResult(profile),
        shiftRequests: this.extractResult(shiftRequests, []),
        reports: this.extractResult(nurseReports, []),
        messages: this.extractResult(messages, []),
        patients: this.extractResult(patientAssignments, []),
        careRequests: this.extractResult(careRequests, []),
        activities: this.extractResult(activities, []),
        stats: this.extractResult(dashboardStats, {}),
      };
    } catch (error) {
      console.warn("Enhanced dashboard loading failed:", error);
      return null;
    }
  },

  /**
   * Simple dashboard data loading using only existing tables
   */
  async getSimpleDashboardData(nurseId) {
    try {
      // Initialize dashboard data structure
      const dashboardData = {
        profile: null,
        shiftRequests: [],
        reports: [],
        messages: [],
        patients: [],
        careRequests: [],
        activities: [],
        stats: {},
      };

      // Load profile (this should always work)
      try {
        dashboardData.profile = await dbService.getProfile(nurseId);
      } catch (error) {
        console.warn("Failed to load profile:", error.message);
      }

      // Load shift requests using existing dbService method
      try {
        dashboardData.shiftRequests = await dbService.getShiftRequests(nurseId);
      } catch (error) {
        console.warn("Failed to load shift requests:", error.message);
        dashboardData.shiftRequests = [];
      }

      // Load care requests (nurse_requests) - this table exists
      try {
        dashboardData.careRequests = await this.getCareRequests(nurseId);
      } catch (error) {
        console.warn("Failed to load care requests:", error.message);
        dashboardData.careRequests = [];
      }

      // Load messages using existing dbService method
      try {
        dashboardData.messages = await dbService.getMessages(nurseId);
      } catch (error) {
        console.warn("Failed to load messages:", error.message);
        dashboardData.messages = [];
      }

      // Load reports if available
      try {
        dashboardData.reports = await dbService.getNurseReports(nurseId);
      } catch (error) {
        console.warn("Failed to load reports:", error.message);
        dashboardData.reports = [];
      }

      // For activities and patients - use empty arrays since tables don't exist
      dashboardData.activities = [];
      dashboardData.patients = [];

      // Calculate basic stats from available data
      dashboardData.stats = this.calculateBasicStats(dashboardData, nurseId);

      return dashboardData;
    } catch (error) {
      console.error("Error loading simplified dashboard data:", error);
      return this.getEmptyDashboardData();
    }
  },

  /**
   * Calculate basic statistics from available data only
   */
  calculateBasicStats(data, nurseId) {
    const today = new Date().toDateString();
    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() - 7);

    // Calculate stats from care requests (nurse_requests)
    const careRequests = data.careRequests || [];
    const messages = data.messages || [];
    const shiftRequests = data.shiftRequests || [];
    const reports = data.reports || [];

    // Get unique patients from care requests
    const uniquePatientIds = new Set(
      careRequests.map((r) => r.patient_id).filter(Boolean)
    );

    // Get patients assigned to this nurse
    const assignedRequests = careRequests.filter(
      (r) => r.assigned_nurse_id === nurseId
    );
    const assignedPatientIds = new Set(
      assignedRequests.map((r) => r.patient_id).filter(Boolean)
    );

    // Calculate sent vs received messages
    const sentMessages = messages.filter((m) => m.sender_id === nurseId);
    const receivedMessages = messages.filter((m) => m.recipient_id === nurseId);

    return {
      // Shift statistics
      totalShiftRequests: shiftRequests.length,
      pendingShifts: shiftRequests.filter((s) => s.status === "pending").length,
      approvedShifts: shiftRequests.filter((s) => s.status === "approved")
        .length,
      todayShifts: shiftRequests.filter(
        (s) => s.shift_date && new Date(s.shift_date).toDateString() === today
      ).length,

      // Care request statistics (main data source)
      activeRequests: careRequests.filter(
        (r) =>
          (r.status === "confirmed" ||
            r.status === "in_progress" ||
            r.status === "accepted") &&
          r.assigned_nurse_id === nurseId
      ).length,
      pendingRequests: careRequests.filter((r) => r.status === "pending")
        .length,
      totalRequests: careRequests.length,

      // Patient statistics (derived from care requests)
      activePatients: assignedPatientIds.size,
      uniquePatients: uniquePatientIds.size,

      // Message statistics (more detailed)
      totalMessages: messages.length,
      unreadMessages: receivedMessages.filter((m) => !m.is_read).length,
      urgentMessages: receivedMessages.filter(
        (m) => m.priority === "urgent" && !m.is_read
      ).length,
      sentMessages: sentMessages.length,

      // Report statistics (now dynamic)
      totalReports: reports.length,
      reportsThisWeek: reports.filter(
        (r) => r.created_at && new Date(r.created_at) >= thisWeek
      ).length,

      // Activity statistics (calculated from all actions)
      activitiesToday: [
        ...careRequests.filter(
          (r) => r.created_at && new Date(r.created_at).toDateString() === today
        ),
        ...messages.filter(
          (m) => m.sent_at && new Date(m.sent_at).toDateString() === today
        ),
        ...reports.filter(
          (r) => r.created_at && new Date(r.created_at).toDateString() === today
        ),
        ...shiftRequests.filter(
          (s) => s.created_at && new Date(s.created_at).toDateString() === today
        ),
      ].length,

      // Additional stats for dashboard display
      newPatientsThisWeek: careRequests.filter(
        (r) => r.created_at && new Date(r.created_at) >= thisWeek
      ).length,

      // Completion rates
      completedRequests: assignedRequests.filter(
        (r) => r.status === "completed"
      ).length,
    };
  },

  /**
   * Enhanced shift requests with better error handling
   */
  async getShiftRequests(nurseId) {
    try {
      const { data, error } = await supabase
        .from("shift_requests")
        .select(
          `
          *,
          approved_by_user:profiles!shift_requests_approved_by_fkey(full_name),
          rejected_by_user:profiles!shift_requests_rejected_by_fkey(full_name)
        `
        )
        .eq("nurse_id", nurseId)
        .order("requested_at", { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn("Enhanced shift requests failed, using fallback:", error);
      try {
        return await dbService.getShiftRequests(nurseId);
      } catch (fallbackError) {
        console.warn("Fallback also failed:", fallbackError);
        return [];
      }
    }
  },

  /**
   * Enhanced nurse reports with patient details (unified reports table)
   */
  async getNurseReports(nurseId) {
    try {
      // Try to get reports directly first with patient information
      const { data, error } = await supabase
        .from("reports")
        .select(
          `
          *,
          patient:profiles!reports_patient_id_fkey(
            id,
            full_name,
            email,
            phone,
            avatar_url
          ),
          doctor:profiles!reports_doctor_id_fkey(
            id,
            full_name,
            specialization,
            avatar_url
          )
        `
        )
        .or(`created_by.eq.${nurseId},nurse_id.eq.${nurseId}`)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return (data || []).map((r) => ({
        ...r,
        report_type: r.report_type || "general",
        observations: r.observations || r.content || "",
      }));
    } catch (error) {
      console.warn("Enhanced nurse reports failed, using fallback:", error);
      try {
        return await dbService.getNurseReports(nurseId);
      } catch (fallbackError) {
        console.warn("Fallback also failed:", fallbackError);
        return [];
      }
    }
  },

  /**
   * Enhanced messages with sender/recipient details
   */
  async getNurseMessages(nurseId) {
    try {
      const { data, error } = await supabase
        .from("messages")
        .select(
          `
          *,
          sender:profiles!messages_sender_id_fkey(
            id, full_name, role, avatar_url, specialization
          ),
          recipient:profiles!messages_recipient_id_fkey(
            id, full_name, role, avatar_url, specialization
          )
        `
        )
        .or(`sender_id.eq.${nurseId},recipient_id.eq.${nurseId}`)
        .order("sent_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn("Enhanced messages failed, using fallback:", error);
      return await dbService.getNurseMessages(nurseId);
    }
  },

  /**
   * Enhanced patient assignments with comprehensive patient data
   */
  async getNursePatients(nurseId) {
    try {
      // Use nurse_requests with assigned_nurse_id for accepted requests
      const { data: requests, error } = await supabase
        .from("nurse_requests")
        .select(
          `
          id,
          patient_id,
          request_type,
          description,
          address,
          requested_date,
          requested_time,
          duration_hours,
          priority,
          status,
          services,
          special_instructions,
          estimated_cost,
          created_at,
          updated_at,
          assigned_nurse_id,
          patient:profiles!nurse_requests_patient_id_fkey(id, full_name, email, phone, avatar_url)
        `
        )
        .eq("assigned_nurse_id", nurseId)
        .in("status", ["accepted", "in_progress", "confirmed"])
        .order("updated_at", { ascending: false });

      if (error) throw error;

      return (requests || []).map((request) => ({
        id: request.id,
        nurse_id: nurseId,
        patient_id: request.patient_id,
        patient: request.patient,
        address: request.address,
        requested_date: request.requested_date,
        requested_time: request.requested_time,
        duration_hours: request.duration_hours,
        priority: request.priority,
        services: request.services,
        special_instructions: request.special_instructions,
        estimated_cost: request.estimated_cost,
        assigned_date: request.updated_at,
        assignment_type: request.request_type,
        status: request.status,
        notes: request.description,
        created_at: request.created_at,
        updated_at: request.updated_at,
      }));
    } catch (error) {
      console.error("Nurse patients fetch error:", error);
      return [];
    }
  },

  /**
   * Get care requests (nurse_requests) with enhanced data
   */
  async getCareRequests(nurseId) {
    try {
      // Get ALL care requests, not just those assigned to this nurse
      // This allows nurses to see all available requests
      const { data, error } = await supabase
        .from("nurse_requests")
        .select(
          `
          *,
          patient:profiles!nurse_requests_patient_id_fkey(
            id, 
            full_name, 
            email, 
            phone, 
            avatar_url
          )
        `
        )
        .order("requested_date", { ascending: true })
        .limit(100);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn("Enhanced care requests failed, using fallback:", error);
      return await dbService.getNurseRequests(nurseId, "nurse");
    }
  },

  /**
   * Enhanced nurse activities with related data (graceful fallback if table doesn't exist)
   */
  async getNurseActivities(nurseId, limit = 50) {
    try {
      const { data, error } = await supabase
        .from("nurse_activities")
        .select(
          `
          *,
          patient:profiles!nurse_activities_patient_id_fkey(full_name, avatar_url)
        `
        )
        .eq("nurse_id", nurseId)
        .order("activity_date", { ascending: false })
        .limit(limit);

      if (error) {
        // If table doesn't exist, return empty array
        if (
          error.message?.includes("relation") &&
          error.message?.includes("does not exist")
        ) {
          console.warn(
            "Nurse activities table doesn't exist, returning empty array"
          );
          return [];
        }
        throw error;
      }
      return data || [];
    } catch (error) {
      console.warn("Enhanced activities failed, using fallback:", error);
      try {
        return await dbService.getNurseActivities(nurseId, limit);
      } catch (fallbackError) {
        console.warn("Fallback also failed:", fallbackError);
        return [];
      }
    }
  },

  /**
   * Enhanced comprehensive nurse statistics
   */
  async getEnhancedNurseStats(nurseId) {
    try {
      const [
        shiftStats,
        reportStats,
        messageStats,
        patientStats,
        activityStats,
      ] = await Promise.allSettled([
        this.getShiftStatistics(nurseId),
        this.getReportStatistics(nurseId),
        this.getMessageStatistics(nurseId),
        this.getPatientStatistics(nurseId),
        this.getActivityStatistics(nurseId),
      ]);

      return {
        ...this.extractResult(shiftStats, {}),
        ...this.extractResult(reportStats, {}),
        ...this.extractResult(messageStats, {}),
        ...this.extractResult(patientStats, {}),
        ...this.extractResult(activityStats, {}),
      };
    } catch (error) {
      console.warn("Enhanced stats failed, using fallback:", error);
      return await dbService.getNurseDashboardStats(nurseId);
    }
  },

  /**
   * Detailed shift statistics
   */
  async getShiftStatistics(nurseId) {
    try {
      const { data, error } = await supabase
        .from("shift_requests")
        .select("id, status, shift_date, priority")
        .eq("nurse_id", nurseId);

      if (error) throw error;

      const today = new Date().toDateString();
      const thisWeek = new Date();
      thisWeek.setDate(thisWeek.getDate() - 7);

      return {
        totalShiftRequests: data.length,
        pendingShifts: data.filter((s) => s.status === "pending").length,
        approvedShifts: data.filter((s) => s.status === "approved").length,
        completedShifts: data.filter((s) => s.status === "completed").length,
        todayShifts: data.filter(
          (s) => new Date(s.shift_date).toDateString() === today
        ).length,
        urgentShifts: data.filter((s) => s.priority === "urgent").length,
      };
    } catch (error) {
      console.error("Shift statistics error:", error);
      return {};
    }
  },

  /**
   * Detailed report statistics
   */
  async getReportStatistics(nurseId) {
    try {
      const { data, error } = await supabase
        .from("reports")
        .select("id, status, created_at, type")
        .or(`created_by.eq.${nurseId},nurse_id.eq.${nurseId}`)
        .limit(100);

      if (error) throw error;

      const thisWeek = new Date();
      thisWeek.setDate(thisWeek.getDate() - 7);

      return {
        totalReports: data.length,
        reportsThisWeek: data.filter((r) => new Date(r.created_at) >= thisWeek)
          .length,
        draftReports: data.filter((r) => r.status === "draft").length,
        completedReports: data.filter((r) => r.status === "completed").length,
        reviewedReports: data.filter((r) => r.status === "reviewed").length,
      };
    } catch (error) {
      console.error("Report statistics error:", error);
      return {
        totalReports: 0,
        reportsThisWeek: 0,
        draftReports: 0,
        completedReports: 0,
        reviewedReports: 0,
      };
    }
  },

  /**
   * Detailed message statistics
   */
  async getMessageStatistics(nurseId) {
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("id, sender_id, recipient_id, is_read, priority, sent_at")
        .or(`sender_id.eq.${nurseId},recipient_id.eq.${nurseId}`);

      if (error) throw error;

      const today = new Date().toDateString();

      return {
        totalMessages: data.length,
        unreadMessages: data.filter(
          (m) => m.recipient_id === nurseId && !m.is_read
        ).length,
        sentMessages: data.filter((m) => m.sender_id === nurseId).length,
        urgentMessages: data.filter(
          (m) =>
            m.recipient_id === nurseId && m.priority === "urgent" && !m.is_read
        ).length,
        messagesToday: data.filter(
          (m) => new Date(m.sent_at).toDateString() === today
        ).length,
      };
    } catch (error) {
      console.error("Message statistics error:", error);
      return {};
    }
  },

  /**
   * Detailed patient statistics (using nurse_requests as data source)
   */
  async getPatientStatistics(nurseId) {
    try {
      // Use nurse_requests instead of nurse_patient_assignments
      const { data, error } = await supabase
        .from("nurse_requests")
        .select("id, status, created_at, request_type, patient_id")
        .eq("nurse_id", nurseId);

      if (error) throw error;

      const thisWeek = new Date();
      thisWeek.setDate(thisWeek.getDate() - 7);

      // Get unique patients
      const uniquePatients = new Set(data.map((r) => r.patient_id));

      return {
        activePatients: data.filter((p) =>
          ["confirmed", "in_progress"].includes(p.status)
        ).length,
        totalAssignments: data.length,
        uniquePatients: uniquePatients.size,
        newPatientsThisWeek: data.filter(
          (p) => new Date(p.created_at) >= thisWeek
        ).length,
        primaryCarePatients: data.filter(
          (p) => p.request_type === "Primary Care"
        ).length,
        homeVisitPatients: data.filter((p) => p.request_type === "Home Visit")
          .length,
      };
    } catch (error) {
      console.error("Patient statistics error:", error);
      return {};
    }
  },

  /**
   * Detailed activity statistics (graceful fallback if table doesn't exist)
   */
  async getActivityStatistics(nurseId) {
    try {
      const { data, error } = await supabase
        .from("nurse_activities")
        .select("id, activity_type, activity_date, duration_minutes")
        .eq("nurse_id", nurseId);

      if (error) {
        // If table doesn't exist, return empty stats
        if (
          error.message?.includes("relation") &&
          error.message?.includes("does not exist")
        ) {
          console.warn(
            "Nurse activities table doesn't exist, returning empty stats"
          );
          return {
            totalActivities: 0,
            activitiesToday: 0,
            activitiesThisWeek: 0,
            totalHoursWorked: 0,
            patientVisits: 0,
          };
        }
        throw error;
      }

      const today = new Date().toDateString();
      const thisWeek = new Date();
      thisWeek.setDate(thisWeek.getDate() - 7);

      return {
        totalActivities: data.length,
        activitiesToday: data.filter(
          (a) => new Date(a.activity_date).toDateString() === today
        ).length,
        activitiesThisWeek: data.filter(
          (a) => new Date(a.activity_date) >= thisWeek
        ).length,
        totalHoursWorked: Math.round(
          data.reduce((sum, a) => sum + (a.duration_minutes || 0), 0) / 60
        ),
        patientVisits: data.filter((a) => a.activity_type === "Patient Visit")
          .length,
      };
    } catch (error) {
      console.error("Activity statistics error:", error);
      return {
        totalActivities: 0,
        activitiesToday: 0,
        activitiesThisWeek: 0,
        totalHoursWorked: 0,
        patientVisits: 0,
      };
    }
  },

  /**
   * Create comprehensive shift request with validation
   */
  async createShiftRequestEnhanced(shiftData, nurseId) {
    try {
      // Validate shift timing
      const shiftDateTime = new Date(
        `${shiftData.shift_date}T${shiftData.start_time}`
      );
      if (shiftDateTime <= new Date()) {
        throw new Error("Shift must be scheduled for a future date and time");
      }

      if (shiftData.start_time >= shiftData.end_time) {
        throw new Error("End time must be after start time");
      }

      // Check for conflicting shifts
      const conflicts = await this.checkShiftConflicts(
        nurseId,
        shiftData.shift_date,
        shiftData.start_time,
        shiftData.end_time
      );

      if (conflicts.length > 0) {
        throw new Error("You have conflicting shifts at this time");
      }

      // Create shift request
      const shiftRequestData = {
        nurse_id: nurseId,
        shift_date: shiftData.shift_date,
        start_time: shiftData.start_time,
        end_time: shiftData.end_time,
        shift_type: shiftData.shift_type,
        department: shiftData.department,
        location: shiftData.location,
        max_patients: parseInt(shiftData.max_patients) || 6,
        special_requirements: shiftData.special_requirements,
        priority: shiftData.priority || "normal",
        notes: shiftData.notes,
        status: "pending",
        requested_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("shift_requests")
        .insert(shiftRequestData)
        .select()
        .single();

      if (error) throw error;

      // Log activity
      await this.createActivity({
        nurse_id: nurseId,
        activity_type: "Shift Requested",
        description: `Requested ${shiftData.shift_type} shift for ${shiftData.shift_date}`,
        related_id: data.id,
        duration_minutes: 10,
        location: shiftData.location,
      });

      return data;
    } catch (error) {
      console.error("Enhanced shift request creation error:", error);
      throw error;
    }
  },

  /**
   * Create shift request using existing method (fallback)
   */
  async createShiftRequest(shiftData, nurseId) {
    try {
      const enhancedShiftData = {
        ...shiftData,
        nurse_id: nurseId,
        status: "pending",
        requested_at: new Date().toISOString(),
      };

      return await dbService.createShiftRequest(enhancedShiftData);
    } catch (error) {
      console.error("Shift request creation error:", error);
      throw error;
    }
  },

  /**
   * Check for shift conflicts
   */
  async checkShiftConflicts(nurseId, shiftDate, startTime, endTime) {
    try {
      const { data, error } = await supabase
        .from("shift_requests")
        .select("id, start_time, end_time")
        .eq("nurse_id", nurseId)
        .eq("shift_date", shiftDate)
        .in("status", ["approved", "pending"])
        .or(`start_time.lt.${endTime},end_time.gt.${startTime}`);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Shift conflict check error:", error);
      return [];
    }
  },

  /**
   * Create comprehensive nurse report
   */
  async createNurseReportEnhanced(reportData, nurseId) {
    try {
      // Validate required fields
      if (!reportData.patient_id) {
        throw new Error("Patient is required");
      }

      // Try to infer the doctor_id from latest appointment for the patient if not provided
      let doctorId = reportData.doctor_id || null;
      if (!doctorId) {
        const { data: appts } = await supabase
          .from("appointments")
          .select("doctor_id, appointment_date")
          .eq("patient_id", reportData.patient_id)
          .order("appointment_date", { ascending: false })
          .limit(1);
        doctorId = appts && appts[0] ? appts[0].doctor_id : null;
      }

      const unifiedReport = {
        patient_id: reportData.patient_id,
        doctor_id: doctorId,
        appointment_id: reportData.appointment_id || null,
        type: reportData.type || "general",
        status: reportData.status || "pending",
        title: reportData.title || "Nurse Report",
        content: reportData.observations || reportData.content || "",
        findings: reportData.patient_condition || null,
        recommendations: reportData.recommendations || null,
        attachments: reportData.attachments || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: reportData.created_by || nurseId,
        created_by_role: reportData.created_by_role || "nurse",
        // Additional detailed fields
        symptoms: reportData.symptoms || null,
        diagnosis: reportData.diagnosis || null,
        medications: reportData.medications || null,
        allergies: reportData.allergies || null,
        lab_results: reportData.lab_results || null,
        imaging_findings: reportData.imaging_findings || null,
        vitals: reportData.vitals || null,
        pain_scale: reportData.pain_scale || null,
        mental_status: reportData.mental_status || null,
        mobility_level: reportData.mobility_level || null,
        wound_status: reportData.wound_status || null,
        devices: reportData.devices || null,
        follow_up_date: reportData.follow_up_date || null,
        care_goals: reportData.care_goals || null,
        consent_obtained: !!reportData.consent_obtained,
        emergency_contact_name: reportData.emergency_contact_name || null,
        emergency_contact_phone: reportData.emergency_contact_phone || null,
        safety_risks: reportData.safety_risks || null,
        nutrition_status: reportData.nutrition_status || null,
        hydration_status: reportData.hydration_status || null,
        elimination: reportData.elimination || null,
        sleep_pattern: reportData.sleep_pattern || null,
        education_provided: reportData.education_provided || null,
      };

      const { data, error } = await supabase
        .from("reports")
        .insert(unifiedReport)
        .select(
          `
					*,
					patient:profiles!reports_patient_id_fkey(full_name, email)
				`
        )
        .single();

      if (error) throw error;

      // Log activity
      await this.createActivity({
        nurse_id: nurseId,
        activity_type: "Report Created",
        description: `Created nurse report`,
        patient_id: reportData.patient_id,
        related_id: data.id,
        duration_minutes: 15,
      });

      return data;
    } catch (error) {
      console.error("Enhanced report creation error:", error);
      throw error;
    }
  },

  /**
   * Create nurse report using existing method (fallback)
   */
  async createNurseReport(reportData, nurseId) {
    try {
      // Use the enhanced createNurseReport method from dbService
      return await dbService.createNurseReport({
        ...reportData,
        nurse_id: nurseId,
        type: reportData.type || "general",
      });
    } catch (error) {
      console.error("Nurse report creation error:", error);
      throw error;
    }
  },

  /**
   * Create nurse message with enhanced features
   */
  async createNurseMessageEnhanced(messageData, senderId) {
    try {
      // Validate recipient exists in profiles table
      const recipientId = messageData.recipient_id || messageData.recipientId;
      if (recipientId) {
        const { data: recipient, error: recipientError } = await supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", recipientId)
          .single();

        if (recipientError || !recipient) {
          throw new Error(
            `Recipient with ID ${recipientId} not found in profiles table`
          );
        }
      }

      const enhancedMessageData = {
        sender_id: senderId,
        sender_role: "nurse",
        recipient_id: recipientId,
        recipient_role: messageData.recipient_role || messageData.recipientRole,
        subject: messageData.subject,
        message: messageData.message,
        priority: messageData.priority || "normal",
        status: "sent",
        is_read: false,
        sent_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      // First insert the message without complex joins
      const { data, error } = await supabase
        .from("messages")
        .insert(enhancedMessageData)
        .select("*")
        .single();

      if (error) {
        console.error("Enhanced message creation error:", error);
        throw error;
      }

      // Now fetch the message with recipient details in a separate query
      const { data: messageWithRecipient, error: fetchError } = await supabase
        .from("messages")
        .select(
          `
          *,
          recipient:profiles!messages_recipient_id_fkey(id, full_name, role)
        `
        )
        .eq("id", data.id)
        .single();

      if (fetchError) {
        console.warn(
          "Could not fetch message with recipient details:",
          fetchError
        );
        // Return the basic message data if the join fails
        return data;
      }

      // Log activity
      try {
        await this.createActivity({
          nurse_id: senderId,
          activity_type: "Message Sent",
          description: `Sent message to ${
            messageData.recipient_role || messageData.recipientRole
          }`,
          related_id: data.id,
          duration_minutes: 5,
        });
      } catch (activityError) {
        console.warn("Could not log activity:", activityError);
      }

      return messageWithRecipient || data;
    } catch (error) {
      console.error("Enhanced message creation error:", error);
      throw error;
    }
  },

  /**
   * Create nurse message using existing method (fallback)
   */
  async createNurseMessage(messageData, senderId) {
    try {
      // Validate recipient exists in profiles table
      const recipientId = messageData.recipientId || messageData.recipient_id;
      if (recipientId) {
        const { data: recipient, error: recipientError } = await supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", recipientId)
          .single();

        if (recipientError || !recipient) {
          throw new Error(
            `Recipient with ID ${recipientId} not found in profiles table`
          );
        }
      }

      // Use the enhanced createMessage method from dbService
      const enhancedMessageData = {
        sender_id: senderId, // Add sender_id to the message object
        recipient_id: recipientId,
        recipient_role: messageData.recipientRole || messageData.recipient_role,
        sender_role: messageData.senderRole || "nurse",
        subject: messageData.subject,
        message: messageData.message,
        priority: messageData.priority || "normal",
        status: "sent",
        is_read: false,
        sent_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Use the basic dbService createMessage method
      const { dbService } = await import("./supabase.js");
      const result = await dbService.createMessage(enhancedMessageData);

      // Log activity
      try {
        await this.createActivity({
          nurse_id: senderId,
          activity_type: "Message Sent",
          description: `Sent message to ${
            messageData.recipientRole || messageData.recipient_role
          }`,
          related_id: result.id,
          duration_minutes: 5,
        });
      } catch (activityError) {
        console.warn("Could not log activity:", activityError);
      }

      return result;
    } catch (error) {
      console.error("Nurse message creation error:", error);
      throw error;
    }
  },

  /**
   * Create activity log entry (graceful fallback if table doesn't exist)
   */
  async createActivity(activityData) {
    try {
      const { data, error } = await supabase
        .from("nurse_activities")
        .insert({
          ...activityData,
          activity_date: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        // If table doesn't exist, log to console instead
        if (
          error.message?.includes("relation") &&
          error.message?.includes("does not exist")
        ) {
          console.log(
            `Nurse Activity: ${activityData.activity_type} - ${activityData.description}`
          );
          return { id: `log_${Date.now()}`, ...activityData };
        }
        throw error;
      }
      return data;
    } catch (error) {
      console.warn("Activity logging failed, using fallback:", error.message);
      return { id: `log_${Date.now()}`, ...activityData };
    }
  },

  /**
   * Utility function to extract results from Promise.allSettled
   */
  extractResult(settledPromise, fallback = null) {
    return settledPromise.status === "fulfilled"
      ? settledPromise.value
      : fallback;
  },

  /**
   * Debug function to test data loading and identify issues
   */
  async debugDataLoading(nurseId) {
    console.log("=== DEBUG: Testing nurse service data loading ===");
    console.log("Nurse ID:", nurseId);

    try {
      // Test 1: Check if we can access nurse_requests table
      console.log("Test 1: Checking nurse_requests table access...");
      const { data: requestsTest, error: requestsError } = await supabase
        .from("nurse_requests")
        .select("id, patient_id, request_type, status")
        .limit(5);

      console.log("nurse_requests test result:", {
        data: requestsTest,
        error: requestsError,
      });

      // Test 2: Check if we can access profiles table
      console.log("Test 2: Checking profiles table access...");
      const { data: profilesTest, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .limit(5);

      console.log("profiles test result:", {
        data: profilesTest,
        error: profilesError,
      });

      // Test 3: Check if we can join the tables
      console.log("Test 3: Checking table join access...");
      const { data: joinTest, error: joinError } = await supabase
        .from("nurse_requests")
        .select(
          `
          id,
          request_type,
          status,
          patient:profiles!nurse_requests_patient_id_fkey(id, full_name, email)
        `
        )
        .limit(5);

      console.log("Join test result:", { data: joinTest, error: joinError });

      // Test 4: Check specific nurse data
      console.log("Test 4: Checking nurse-specific data...");
      const { data: nurseData, error: nurseError } = await supabase
        .from("nurse_requests")
        .select(
          `
          id,
          patient_id,
          request_type,
          status,
          assigned_nurse_id,
          patient:profiles!nurse_requests_patient_id_fkey(id, full_name, email)
        `
        )
        .or(`assigned_nurse_id.eq.${nurseId},nurse_id.eq.${nurseId}`)
        .limit(5);

      console.log("Nurse-specific data test result:", {
        data: nurseData,
        error: nurseError,
      });

      return {
        requestsTest: { data: requestsTest, error: requestsError },
        profilesTest: { data: profilesTest, error: profilesError },
        joinTest: { data: joinTest, error: joinError },
        nurseData: { data: nurseData, error: nurseError },
        careRequests: await this.getCareRequests(nurseId),
        patients: await this.getNursePatients(nurseId),
      };
    } catch (error) {
      console.error("Debug function error:", error);
      return { error: error.message };
    }
  },

  /**
   * Get empty dashboard data structure for error fallback
   */
  getEmptyDashboardData() {
    return {
      profile: null,
      shiftRequests: [],
      reports: [],
      messages: [],
      patients: [],
      careRequests: [],
      activities: [],
      stats: {
        totalShiftRequests: 0,
        pendingShifts: 0,
        approvedShifts: 0,
        todayShifts: 0,
        totalReports: 0,
        reportsThisWeek: 0,
        totalMessages: 0,
        unreadMessages: 0,
        urgentMessages: 0,
        activePatients: 0,
        uniquePatients: 0,
        totalActivities: 0,
        activitiesToday: 0,
        activeRequests: 0,
        pendingRequests: 0,
        totalRequests: 0,
        newPatientsThisWeek: 0,
      },
    };
  },
};

export default nurseService;
