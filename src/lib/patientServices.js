import { dbService } from "./supabase.js";

// Patient-specific database operations
export const patientServices = {
  // Get comprehensive patient dashboard data
  async getPatientDashboardData(patientId) {
    try {
      const [
        profile,
        appointments,
        medicalRecords,
        roomBookings,
        payments,
        messages,
        stats,
      ] = await Promise.all([
        dbService.getProfile(patientId),
        dbService.getAppointments(patientId, "patient"),
        dbService.getMedicalRecords(patientId),
        dbService.getRoomBookings(patientId, "patient"),
        dbService.getPayments(patientId, "patient"),
        dbService.getMessages(patientId),
        dbService.getDashboardStats(patientId, "patient"),
      ]);

      return {
        profile,
        appointments: appointments || [],
        medicalRecords: medicalRecords || [],
        roomBookings: roomBookings || [],
        payments: payments || [],
        messages: messages || [],
        stats: stats || {},
      };
    } catch (error) {
      return {
        profile: null,
        appointments: [],
        medicalRecords: [],
        roomBookings: [],
        payments: [],
        messages: [],
        stats: {},
      };
    }
  },

  // Create new appointment
  async createAppointment(appointmentData) {
    try {
      const result = await dbService.createAppointment(appointmentData);

      // Log the activity
      if (result) {
        await this.logPatientActivity(appointmentData.patient_id, {
          activity_type: "Appointment Booked",
          description: `Appointment booked with doctor for ${appointmentData.appointment_date}`,
          related_id: result.id,
          activity_date: new Date().toISOString(),
        });
      }

      return result;
    } catch (error) {
      throw error;
    }
  },

  // Create room booking
  async createRoomBooking(bookingData) {
    try {
      const result = await dbService.createRoomBooking(bookingData);

      // Log the activity
      if (result) {
        await this.logPatientActivity(bookingData.patient_id, {
          activity_type: "Room Booked",
          description: `Room booking from ${bookingData.check_in_date} to ${bookingData.check_out_date}`,
          related_id: result.id,
          activity_date: new Date().toISOString(),
        });
      }

      return result;
    } catch (error) {
      throw error;
    }
  },

  // Send message to doctor
  async sendMessage(messageData) {
    try {
      const result = await dbService.createMessage(messageData);

      // Log the activity
      if (result) {
        await this.logPatientActivity(messageData.sender_id, {
          activity_type: "Message Sent",
          description: `Message sent: ${messageData.subject}`,
          related_id: result.id,
          activity_date: new Date().toISOString(),
        });
      }

      return result;
    } catch (error) {
      throw error;
    }
  },

  // Log patient activity
  async logPatientActivity(patientId, activityData) {
    try {
      // This would create an activity log entry
      // For now, we'll just silently log
    } catch (error) {
      // Silently handle error
    }
  },

  // Get patient medical history summary
  async getMedicalHistorySummary(patientId) {
    try {
      const records = await dbService.getMedicalRecords(patientId);

      const summary = {
        totalRecords: records.length,
        recentRecords: records.slice(0, 5),
        criticalRecords: records.filter((record) => record.is_critical),
        recordsByType: {},
      };

      // Group records by type
      records.forEach((record) => {
        if (!summary.recordsByType[record.record_type]) {
          summary.recordsByType[record.record_type] = 0;
        }
        summary.recordsByType[record.record_type]++;
      });

      return summary;
    } catch (error) {
      return {
        totalRecords: 0,
        recentRecords: [],
        criticalRecords: [],
        recordsByType: {},
      };
    }
  },

  // Get upcoming appointments
  async getUpcomingAppointments(patientId, limit = 5) {
    try {
      const appointments = await dbService.getAppointments(
        patientId,
        "patient"
      );
      const now = new Date();

      return appointments
        .filter((appointment) => {
          const appointmentDate = new Date(appointment.appointment_date);
          return appointmentDate >= now && appointment.status !== "cancelled";
        })
        .sort(
          (a, b) => new Date(a.appointment_date) - new Date(b.appointment_date)
        )
        .slice(0, limit);
    } catch (error) {
      return [];
    }
  },

  // Get unread messages
  async getUnreadMessages(patientId) {
    try {
      const messages = await dbService.getMessages(patientId);
      return messages.filter(
        (message) => message.recipient_id === patientId && !message.is_read
      );
    } catch (error) {
      return [];
    }
  },

  // Get pending payments
  async getPendingPayments(patientId) {
    try {
      const payments = await dbService.getPayments(patientId, "patient");
      return payments.filter((payment) => payment.status === "pending");
    } catch (error) {
      return [];
    }
  },

  // Update patient profile
  async updatePatientProfile(patientId, profileData) {
    try {
      const result = await dbService.updateProfile(patientId, profileData);

      // Log the activity
      if (result) {
        await this.logPatientActivity(patientId, {
          activity_type: "Profile Updated",
          description: "Patient profile information updated",
          activity_date: new Date().toISOString(),
        });
      }

      return result;
    } catch (error) {
      throw error;
    }
  },

  // Calculate patient dashboard metrics
  async calculatePatientMetrics(patientId) {
    try {
      const [appointments, medicalRecords, messages, payments] =
        await Promise.all([
          dbService.getAppointments(patientId, "patient"),
          dbService.getMedicalRecords(patientId),
          dbService.getMessages(patientId),
          dbService.getPayments(patientId, "patient"),
        ]);

      const now = new Date();
      const upcomingAppointments = appointments.filter((appointment) => {
        const appointmentDate = new Date(appointment.appointment_date);
        return appointmentDate >= now && appointment.status !== "cancelled";
      });

      const unreadMessages = messages.filter(
        (message) => message.recipient_id === patientId && !message.is_read
      );

      const pendingPayments = payments.filter(
        (payment) => payment.status === "pending"
      );

      return {
        totalAppointments: appointments.length,
        upcomingAppointments: upcomingAppointments.length,
        completedAppointments: appointments.filter(
          (a) => a.status === "completed"
        ).length,
        totalMedicalRecords: medicalRecords.length,
        criticalRecords: medicalRecords.filter((r) => r.is_critical).length,
        totalMessages: messages.length,
        unreadMessages: unreadMessages.length,
        totalPayments: payments.length,
        pendingPayments: pendingPayments.length,
        totalAmountDue: pendingPayments.reduce(
          (sum, payment) => sum + (payment.amount || 0),
          0
        ),
      };
    } catch (error) {
      return {
        totalAppointments: 0,
        upcomingAppointments: 0,
        completedAppointments: 0,
        totalMedicalRecords: 0,
        criticalRecords: 0,
        totalMessages: 0,
        unreadMessages: 0,
        totalPayments: 0,
        pendingPayments: 0,
        totalAmountDue: 0,
      };
    }
  },

  // Check if patient can book appointment (business rules)
  async canBookAppointment(patientId, doctorId, appointmentDate) {
    try {
      const existingAppointments = await dbService.getAppointments(
        patientId,
        "patient"
      );

      // Check if patient already has an appointment on the same date
      const sameDate = existingAppointments.some(
        (appointment) =>
          appointment.appointment_date === appointmentDate &&
          appointment.status !== "cancelled"
      );

      if (sameDate) {
        return {
          canBook: false,
          reason: "You already have an appointment on this date",
        };
      }

      // Check if appointment is in the future
      const appointmentDateTime = new Date(appointmentDate);
      const now = new Date();

      if (appointmentDateTime <= now) {
        return {
          canBook: false,
          reason: "Cannot book appointments in the past",
        };
      }

      return {
        canBook: true,
        reason: null,
      };
    } catch (error) {
      return {
        canBook: false,
        reason: "Unable to verify booking eligibility",
      };
    }
  },

  // Check if patient can book room (business rules)
  async canBookRoom(patientId, roomId, checkInDate, checkOutDate) {
    try {
      // Check if dates are valid
      const checkIn = new Date(checkInDate);
      const checkOut = new Date(checkOutDate);
      const now = new Date();

      if (checkIn <= now) {
        return {
          canBook: false,
          reason: "Check-in date cannot be in the past",
        };
      }

      if (checkOut <= checkIn) {
        return {
          canBook: false,
          reason: "Check-out date must be after check-in date",
        };
      }

      // Check if room is available (this would need room availability checking)
      // For now, we'll assume it's available if it exists
      return {
        canBook: true,
        reason: null,
      };
    } catch (error) {
      return {
        canBook: false,
        reason: "Unable to verify room availability",
      };
    }
  },

  // Password management services
  async updatePassword(currentPassword, newPassword) {
    try {
      const result = await dbService.updatePassword(
        currentPassword,
        newPassword
      );

      // Log the activity
      if (result.success) {
        await this.logPatientActivity(result.userId || "unknown", {
          activity_type: "Password Updated",
          description: "Password changed successfully",
          activity_date: new Date().toISOString(),
        });
      }

      return result;
    } catch (error) {
      throw error;
    }
  },

  async getPasswordSecurityStatus(patientId) {
    try {
      const status = await dbService.getPasswordSecurityStatus(patientId);
      return status;
    } catch (error) {
      throw error;
    }
  },

  async validatePasswordStrength(password) {
    try {
      const validation = dbService.validatePasswordStrength(password);
      return validation;
    } catch (error) {
      throw error;
    }
  },

  async getPasswordHistory(patientId) {
    try {
      // Use a direct query instead of accessing dbService.supabase
      const { data, error } = await dbService.queryPasswordHistory(patientId);

      if (error) {
        throw error;
      }

      return data || [];
    } catch (error) {
      return [];
    }
  },

  async checkPasswordRequirements() {
    try {
      // Get current user's security settings
      const {
        data: { user },
      } = await dbService.getCurrentUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      const securityStatus = await this.getPasswordSecurityStatus(user.id);
      return securityStatus.security_settings;
    } catch (error) {
      // Return default requirements
      return {
        min_password_length: 8,
        require_uppercase: true,
        require_lowercase: true,
        require_numbers: true,
        require_special_chars: false,
        prevent_common_passwords: true,
      };
    }
  },
};

export default patientServices;
