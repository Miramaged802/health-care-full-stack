import { dbService, supabase } from "./supabase.js";

/**
 * Doctor Service Layer - Enhanced database operations for Doctor Dashboard
 * Handles all doctor-specific functionality including appointments, patients, schedules, and reports
 */
export const doctorService = {
  /**
   * Get comprehensive doctor dashboard data with error resilience
   */
  async getDoctorDashboardData(doctorId) {
    try {
      // Parallel data loading with individual error handling
      const [
        profile,
        appointments,
        schedules,
        reports,
        messages,
        patients,
        stats,
      ] = await Promise.allSettled([
        dbService.getProfile(doctorId),
        this.getDoctorAppointments(doctorId),
        this.getDoctorSchedules(doctorId),
        this.getDoctorReports(doctorId),
        this.getDoctorMessages(doctorId),
        this.getDoctorPatients(doctorId),
        this.getEnhancedDoctorStats(doctorId),
      ]);

      return {
        profile: this.extractResult(profile),
        appointments: this.extractResult(appointments, []),
        schedules: this.extractResult(schedules, []),
        reports: this.extractResult(reports, []),
        messages: this.extractResult(messages, []),
        patients: this.extractResult(patients, []),
        stats: this.extractResult(stats, {}),
      };
    } catch (error) {
      console.error("Error loading doctor dashboard data:", error);
      return this.getEmptyDashboardData();
    }
  },

  /**
   * Get doctor appointments with patient details
   */
  async getDoctorAppointments(doctorId) {
    try {
      const { data, error } = await supabase
        .from("appointments")
        .select(
          `
          id,
          patient_id,
          doctor_id,
          appointment_date,
          appointment_time,
          appointment_type,
          duration_minutes,
          status,
          notes,
          nurse_id,
          created_at,
          updated_at,
          patient:profiles!appointments_patient_id_fkey(
            id, full_name, email, phone, date_of_birth, avatar_url
          ),
          nurse:profiles!appointments_nurse_id_fkey(
            id, full_name, email, role
          )
        `
        )
        .eq("doctor_id", doctorId)
        .order("appointment_date", { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn(
        "Enhanced doctor appointments failed, using fallback:",
        error
      );
      try {
        return await dbService.getAppointments(doctorId, "doctor");
      } catch (fallbackError) {
        console.warn("Fallback also failed:", fallbackError);
        return [];
      }
    }
  },

  /**
   * Get doctor schedules (using appointments as schedule data)
   */
  async getDoctorSchedules(doctorId) {
    try {
      const { data, error } = await supabase
        .from("doctor_schedules")
        .select(
          `
          id,
          schedule_date,
          start_time,
          end_time,
          schedule_type,
          location,
          max_appointments,
          notes,
          status,
          created_at,
          updated_at
        `
        )
        .eq("doctor_id", doctorId)
        .gte("schedule_date", new Date().toISOString().split("T")[0])
        .order("schedule_date", { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn("Enhanced doctor schedules failed, using fallback:", error);
      try {
        return await dbService.getSchedules(doctorId);
      } catch (fallbackError) {
        console.warn("Fallback also failed:", fallbackError);
        return [];
      }
    }
  },

  /**
   * Get doctor reports (unified reports table)
   */
  async getDoctorReports(doctorId) {
    try {
      const { data, error } = await supabase
        .from("reports")
        .select(
          `
          id,
          patient_id,
          doctor_id,
          appointment_id,
          type,
          status,
          title,
          content,
          findings,
          recommendations,
          attachments,
          created_at,
          updated_at,
          created_by,
          created_by_role,
          symptoms,
          diagnosis,
          medications,
          allergies,
          lab_results,
          imaging_findings,
          vitals,
          pain_scale,
          mental_status,
          mobility_level,
          wound_status,
          devices,
          follow_up_date,
          care_goals,
          consent_obtained,
          emergency_contact_name,
          emergency_contact_phone,
          safety_risks,
          nutrition_status,
          hydration_status,
          elimination,
          sleep_pattern,
          education_provided,
          nurse_id,
          observations,
          patient:profiles!reports_patient_id_fkey(
            id, full_name, email, phone
          ),
          appointment:appointments!reports_appointment_id_fkey(
            id, appointment_date, appointment_time, appointment_type
          ),
          nurse:profiles!reports_nurse_id_fkey(
            id, full_name, role
          )
        `
        )
        .eq("doctor_id", doctorId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const reportsWithPatientNames =
        data?.map((report) => ({
          ...report,
          report_type: report.type,
          patient_name: report.patient?.full_name || "Unknown Patient",
          nurse_name: report.nurse?.full_name || null,
          appointment_info: report.appointment
            ? {
                date: report.appointment.appointment_date,
                time: report.appointment.appointment_time,
                type: report.appointment.appointment_type,
              }
            : null,
        })) || [];

      return reportsWithPatientNames;
    } catch (error) {
      console.warn("Doctor reports not available:", error);
      return [];
    }
  },

  /**
   * Get doctor messages
   */
  async getDoctorMessages(doctorId) {
    try {
      // Use direct query with relationships (no RPC function)
      const { data, error } = await supabase
        .from("messages")
        .select(
          `
          *,
          sender:profiles!messages_sender_id_fkey(full_name, role),
          recipient:profiles!messages_recipient_id_fkey(full_name, role)
        `
        )
        .or(`sender_id.eq.${doctorId},recipient_id.eq.${doctorId}`)
        .order("sent_at", { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.warn("Enhanced doctor messages failed, using fallback:", error);
      try {
        return await dbService.getMessages(doctorId);
      } catch (fallbackError) {
        console.warn("Fallback also failed:", fallbackError);
        return [];
      }
    }
  },

  /**
   * Get unique patients for doctor
   */
  async getDoctorPatients(doctorId) {
    try {
      // Get unique patients from appointments
      const { data, error } = await supabase
        .from("appointments")
        .select(
          `
          patient_id,
          appointment_date,
          appointment_time,
          appointment_type,
          duration_minutes,
          status,
          patient:profiles!appointments_patient_id_fkey(
            id, full_name, email, phone, date_of_birth, avatar_url
          )
        `
        )
        .eq("doctor_id", doctorId)
        .order("appointment_date", { ascending: false });

      if (error) throw error;

      // Get unique patients
      const uniquePatients = data?.reduce((acc, appointment) => {
        if (
          appointment.patient &&
          !acc.find((p) => p.id === appointment.patient_id)
        ) {
          acc.push({
            id: appointment.patient_id,
            ...appointment.patient,
            lastVisit: appointment.appointment_date,
            appointmentTime: appointment.appointment_time,
            appointmentType: appointment.appointment_type,
            status: appointment.status,
          });
        }
        return acc;
      }, []);

      return uniquePatients || [];
    } catch (error) {
      console.warn("Doctor patients fetch failed:", error);
      return [];
    }
  },

  /**
   * Get enhanced doctor statistics
   */
  async getEnhancedDoctorStats(doctorId) {
    try {
      const [appointments, schedules, reports, messages, patients] =
        await Promise.all([
          this.getDoctorAppointments(doctorId),
          this.getDoctorSchedules(doctorId),
          this.getDoctorReports(doctorId),
          this.getDoctorMessages(doctorId),
          this.getDoctorPatients(doctorId),
        ]);

      const today = new Date().toDateString();
      const thisWeek = new Date();
      thisWeek.setDate(thisWeek.getDate() - 7);

      return {
        // Appointment stats
        totalAppointments: appointments.length,
        todayAppointments: appointments.filter(
          (a) => new Date(a.appointment_date).toDateString() === today
        ).length,
        pendingAppointments: appointments.filter((a) => a.status === "pending")
          .length,
        completedAppointments: appointments.filter(
          (a) => a.status === "completed"
        ).length,

        // Patient stats
        uniquePatients: patients.length,
        newPatientsThisWeek: patients.filter(
          (p) => new Date(p.lastVisit) >= thisWeek
        ).length,

        // Schedule stats
        totalSchedules: schedules.length,
        upcomingSchedules: schedules.filter(
          (s) => new Date(s.schedule_date) >= new Date()
        ).length,

        // Report stats
        totalReports: reports.length,
        reportsThisWeek: reports.filter(
          (r) => new Date(r.created_at) >= thisWeek
        ).length,

        // Message stats
        totalMessages: messages.length,
        unreadMessages: messages.filter(
          (m) => m.recipient_id === doctorId && !m.is_read
        ).length,
        urgentMessages: messages.filter(
          (m) => m.priority === "urgent" && m.recipient_id === doctorId
        ).length,

        // Activity stats
        activitiesToday: appointments.filter(
          (a) => new Date(a.appointment_date).toDateString() === today
        ).length,
      };
    } catch (error) {
      console.error("Error calculating doctor stats:", error);
      return {};
    }
  },

  /**
   * Create doctor appointment
   */
  async createDoctorAppointment(appointmentData, doctorId) {
    try {
      const appointment = {
        ...appointmentData,
        doctor_id: doctorId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("appointments")
        .insert(appointment)
        .select()
        .single();

      if (error) throw error;

      // Log activity
      await this.createActivity({
        doctor_id: doctorId,
        activity_type: "Appointment Created",
        description: `Created appointment for ${appointmentData.patient_id}`,
        related_id: data.id,
        duration_minutes: 5,
      });

      return data;
    } catch (error) {
      console.error("Doctor appointment creation error:", error);
      throw error;
    }
  },

  /**
   * Create doctor schedule (creates availability slot as appointment)
   */
  async createDoctorSchedule(scheduleData, doctorId) {
    try {
      // Create an availability appointment slot
      const schedule = {
        patient_id: null, // No patient for availability slots
        doctor_id: doctorId,
        appointment_date:
          scheduleData.schedule_date || scheduleData.appointment_date,
        start_time: scheduleData.start_time,
        end_time: scheduleData.end_time,
        status: "available", // Custom status for availability
        notes: scheduleData.notes || "Available time slot",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("appointments")
        .insert(schedule)
        .select()
        .single();

      if (error) throw error;

      // Log activity
      await this.createActivity({
        doctor_id: doctorId,
        activity_type: "Schedule Created",
        description: `Created availability slot for ${schedule.appointment_date}`,
        related_id: data.id,
        duration_minutes: 10,
      });

      return data;
    } catch (error) {
      console.error("Doctor schedule creation error:", error);
      throw error;
    }
  },

  /**
   * Create doctor report (unified reports table)
   */
  async createDoctorReport(reportData, doctorId) {
    try {
      const unified = {
        patient_id: reportData.patient_id,
        doctor_id: doctorId,
        appointment_id: reportData.appointment_id || null,
        type: reportData.type || reportData.report_type || "doctor_report",
        status: reportData.status || "pending",
        title: reportData.title,
        content: reportData.diagnosis || reportData.notes || "",
        findings: reportData.diagnosis || null,
        recommendations: reportData.recommendations || null,
        attachments: reportData.attachments || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("reports")
        .insert(unified)
        .select()
        .single();

      if (error) throw error;

      // Log activity
      await this.createActivity({
        doctor_id: doctorId,
        activity_type: "Report Created",
        description: `Created medical report for patient ${reportData.patient_id}`,
        related_id: data.id,
        duration_minutes: 15,
      });

      return data;
    } catch (error) {
      console.error("Doctor report creation error:", error);
      throw error;
    }
  },

  /**
   * Create doctor message
   */
  async createDoctorMessage(messageData, senderId) {
    try {
      const message = {
        ...messageData,
        sender_id: senderId,
        sender_role: "doctor",
        sent_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("messages")
        .insert(message)
        .select()
        .single();

      if (error) throw error;

      // Log activity
      await this.createActivity({
        doctor_id: senderId,
        activity_type: "Message Sent",
        description: `Sent message to ${messageData.recipient_id}`,
        related_id: data.id,
        duration_minutes: 2,
      });

      return data;
    } catch (error) {
      console.error("Doctor message creation error:", error);
      throw error;
    }
  },

  /**
   * Create doctor activity log (graceful fallback if table doesn't exist)
   */
  async createActivity(activityData) {
    try {
      const activity = {
        ...activityData,
        created_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("doctor_activities")
        .insert(activity)
        .select()
        .single();

      if (error) {
        // If table doesn't exist, log to console instead
        if (
          error.message?.includes("relation") &&
          error.message?.includes("does not exist")
        ) {
          console.log(
            `Doctor Activity: ${activityData.activity_type} - ${activityData.description}`
          );
          return { id: `log_${Date.now()}`, ...activityData };
        }
        throw error;
      }
      return data;
    } catch (error) {
      console.warn(
        "Doctor activity creation failed, using fallback logging:",
        error.message
      );
      return { id: `log_${Date.now()}`, ...activityData };
    }
  },

  /**
   * Get doctor activities (graceful fallback if table doesn't exist)
   */
  async getDoctorActivities(doctorId, limit = 50) {
    try {
      const { data, error } = await supabase
        .from("doctor_activities")
        .select("*")
        .eq("doctor_id", doctorId)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) {
        // If table doesn't exist, return empty array
        if (
          error.message?.includes("relation") &&
          error.message?.includes("does not exist")
        ) {
          console.warn(
            "Doctor activities table doesn't exist, returning empty array"
          );
          return [];
        }
        throw error;
      }
      return data || [];
    } catch (error) {
      console.warn("Doctor activities fetch error:", error.message);
      return [];
    }
  },

  /**
   * Update appointment status
   */
  async updateAppointmentStatus(appointmentId, status, doctorId) {
    try {
      const { data, error } = await supabase
        .from("appointments")
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", appointmentId)
        .eq("doctor_id", doctorId)
        .select()
        .single();

      if (error) throw error;

      // Log activity
      await this.createActivity({
        doctor_id: doctorId,
        activity_type: "Appointment Updated",
        description: `Updated appointment ${appointmentId} status to ${status}`,
        related_id: appointmentId,
        duration_minutes: 2,
      });

      return data;
    } catch (error) {
      console.error("Appointment status update error:", error);
      throw error;
    }
  },

  /**
   * Get appointment statistics
   */
  async getAppointmentStatistics(doctorId) {
    try {
      const appointments = await this.getDoctorAppointments(doctorId);
      const today = new Date().toDateString();
      const thisWeek = new Date();
      thisWeek.setDate(thisWeek.getDate() - 7);

      return {
        total: appointments.length,
        today: appointments.filter(
          (a) => new Date(a.appointment_date).toDateString() === today
        ).length,
        thisWeek: appointments.filter(
          (a) => new Date(a.appointment_date) >= thisWeek
        ).length,
        pending: appointments.filter((a) => a.status === "pending").length,
        confirmed: appointments.filter((a) => a.status === "confirmed").length,
        completed: appointments.filter((a) => a.status === "completed").length,
        cancelled: appointments.filter((a) => a.status === "cancelled").length,
      };
    } catch (error) {
      console.error("Appointment statistics error:", error);
      return {};
    }
  },

  /**
   * Get patient statistics
   */
  async getPatientStatistics(doctorId) {
    try {
      const patients = await this.getDoctorPatients(doctorId);
      const thisMonth = new Date();
      thisMonth.setMonth(thisMonth.getMonth() - 1);

      return {
        total: patients.length,
        newThisMonth: patients.filter((p) => new Date(p.lastVisit) >= thisMonth)
          .length,
        active: patients.filter((p) => p.status === "confirmed").length,
        inactive: patients.filter((p) => p.status === "cancelled").length,
      };
    } catch (error) {
      console.error("Patient statistics error:", error);
      return {};
    }
  },

  /**
   * Get schedule statistics
   */
  async getScheduleStatistics(doctorId) {
    try {
      const schedules = await this.getDoctorSchedules(doctorId);
      const today = new Date();

      return {
        total: schedules.length,
        today: schedules.filter(
          (s) =>
            new Date(s.schedule_date).toDateString() === today.toDateString()
        ).length,
        upcoming: schedules.filter((s) => new Date(s.schedule_date) > today)
          .length,
        completed: schedules.filter((s) => s.status === "completed").length,
      };
    } catch (error) {
      console.error("Schedule statistics error:", error);
      return {};
    }
  },

  /**
   * Get message statistics
   */
  async getMessageStatistics(doctorId) {
    try {
      const messages = await this.getDoctorMessages(doctorId);
      const receivedMessages = messages.filter(
        (m) => m.recipient_id === doctorId
      );

      return {
        total: messages.length,
        sent: messages.filter((m) => m.sender_id === doctorId).length,
        received: receivedMessages.length,
        unread: receivedMessages.filter((m) => !m.is_read).length,
        urgent: messages.filter(
          (m) => m.priority === "urgent" && m.recipient_id === doctorId
        ).length,
      };
    } catch (error) {
      console.error("Message statistics error:", error);
      return {};
    }
  },

  /**
   * Extract result from Promise.allSettled
   */
  extractResult(settledPromise, fallback = null) {
    if (settledPromise.status === "fulfilled") {
      return settledPromise.value;
    } else {
      console.warn("Promise rejected:", settledPromise.reason);
      return fallback;
    }
  },

  /**
   * Get empty dashboard data for fallback
   */
  getEmptyDashboardData() {
    return {
      profile: null,
      appointments: [],
      schedules: [],
      reports: [],
      messages: [],
      patients: [],
      stats: {},
    };
  },
};
