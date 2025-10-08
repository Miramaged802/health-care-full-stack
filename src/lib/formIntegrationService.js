import { dbService } from "./supabase.js";

/**
 * Form Integration Service
 * Handles all form submissions and ensures proper database connectivity
 * Provides unified error handling and validation across all forms
 */
export const formIntegrationService = {
  /**
   * Submit appointment booking form
   */
  async submitAppointmentForm(formData, userId) {
    try {
      // Validate required fields
      if (
        !formData.doctor_id ||
        !formData.appointment_date ||
        !formData.appointment_time
      ) {
        throw new Error("Please fill in all required fields");
      }

      // Prepare appointment data
      const appointmentData = {
        patient_id: userId,
        doctor_id: formData.doctor_id,
        appointment_date: formData.appointment_date,
        appointment_time: formData.appointment_time,
        appointment_type: formData.appointment_type || "Consultation",
        duration_minutes: formData.duration_minutes || 30,
        notes: formData.notes || "",
        status: "pending",
      };

      // Create appointment
      const appointment = await dbService.createAppointment(appointmentData);

      // Create associated payment if needed
      if (formData.create_payment !== false) {
        const paymentAmount = this.calculateAppointmentFee(
          formData.appointment_type
        );
        if (paymentAmount > 0) {
          const paymentData = {
            patient_id: userId,
            appointment_id: appointment.id,
            amount: paymentAmount,
            description: `${formData.appointment_type} appointment fee`,
            payment_method: formData.payment_method || "pending",
            status: "pending",
            due_date: formData.appointment_date,
          };

          await dbService.createPayment(paymentData);
        }
      }

      return {
        success: true,
        data: appointment,
        message: "Appointment booked successfully!",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: "Failed to book appointment. Please try again.",
      };
    }
  },

  /**
   * Submit room booking form
   */
  async submitRoomBookingForm(formData, userId) {
    try {
      // Validate required fields
      if (
        !formData.room_id ||
        !formData.check_in_date ||
        !formData.check_out_date
      ) {
        throw new Error("Please fill in all required fields");
      }

      // Get room details for cost calculation
      const rooms = await dbService.getRooms();
      const room = rooms.find((r) => r.id === formData.room_id);
      if (!room) {
        throw new Error("Selected room not found");
      }

      const checkIn = new Date(formData.check_in_date);
      const checkOut = new Date(formData.check_out_date);
      const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
      const totalCost = nights * room.daily_rate;

      // Prepare booking data
      const bookingData = {
        patient_id: userId,
        room_id: formData.room_id,
        check_in_date: formData.check_in_date,
        check_out_date: formData.check_out_date,
        total_cost: totalCost,
        special_requirements: formData.special_requirements || "",
        status: "pending",
      };

      // Create room booking
      const booking = await dbService.createRoomBooking(bookingData);

      // Create associated payment
      if (totalCost > 0) {
        const paymentData = {
          patient_id: userId,
          room_booking_id: booking.id,
          amount: totalCost,
          description: `Room booking from ${formData.check_in_date} to ${formData.check_out_date}`,
          payment_method: formData.payment_method || "pending",
          status: "pending",
          due_date: formData.check_in_date,
        };

        await dbService.createPayment(paymentData);
      }

      return {
        success: true,
        data: booking,
        message: "Room booked successfully!",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: "Failed to book room. Please try again.",
      };
    }
  },

  /**
   * Submit payment form
   */
  async submitPaymentForm(formData, userId, selectedPayment = null) {
    try {
      if (selectedPayment) {
        // Update existing payment (mark as paid)
        const updateData = {
          status: "paid",
          payment_method: formData.payment_method,
          paid_date: new Date().toISOString(),
        };

        // Add payment method specific data
        if (formData.card_details) {
          updateData.card_last_four = formData.card_details.card_number;
        }

        const payment = await dbService.updatePayment(
          selectedPayment.id,
          updateData
        );

        return {
          success: true,
          data: payment,
          message: "Payment processed successfully!",
        };
      } else {
        // Create new payment
        const paymentData = {
          patient_id: userId,
          amount: parseFloat(formData.amount),
          description: formData.description,
          payment_method: formData.payment_method,
          status: "paid",
          due_date: formData.due_date || new Date().toISOString(),
          paid_date: new Date().toISOString(),
        };

        // Add payment method specific data
        if (formData.card_details) {
          paymentData.card_last_four = formData.card_details.card_number;
        }

        const payment = await dbService.createPayment(paymentData);

        return {
          success: true,
          data: payment,
          message: "Payment created successfully!",
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: "Payment failed. Please try again.",
      };
    }
  },

  /**
   * Submit message form
   */
  async submitMessageForm(formData, userId) {
    try {
      // Validate required fields
      if (!formData.recipient_id || !formData.subject || !formData.message) {
        throw new Error("Please fill in all required fields");
      }

      // Prepare message data - using 'message' column instead of 'content'
      const messageData = {
        sender_id: userId,
        recipient_id: formData.recipient_id,
        subject: formData.subject.trim(),
        message: formData.message.trim(), // Changed from 'content' to 'message'
        priority: formData.priority || "medium",
        is_read: false,
      };

      // Create message
      const message = await dbService.createMessage(messageData);

      return {
        success: true,
        data: message,
        message: "Message sent successfully!",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: "Failed to send message. Please try again.",
      };
    }
  },

  /**
   * Submit nurse request form with validation and error handling
   */
  async submitNurseRequestForm(formData, userId) {
    try {
      // Validate required fields
      if (
        !formData.description ||
        !formData.address ||
        !formData.requested_date
      ) {
        throw new Error("Please fill in all required fields");
      }

      // Validate date is not in the past
      const selectedDate = new Date(formData.requested_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        throw new Error("Please select a future date");
      }

      // Create nurse request
      const nurseRequest = await dbService.createNurseRequest(formData);

      // Create associated payment if cost is specified
      let paymentCreated = false;
      if (formData.estimated_cost && formData.estimated_cost > 0) {
        try {
          const paymentData = {
            patient_id: userId,
            nurse_request_id: nurseRequest.id,
            amount: parseFloat(formData.estimated_cost),
            description: `Nurse Request: ${formData.request_type}`,
            payment_method: "pending",
            status: "pending",
            due_date: formData.requested_date,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          const payment = await dbService.createPayment(paymentData);
          paymentCreated = true;
        } catch (paymentError) {
          // Don't fail the entire request if payment creation fails
          // The database trigger should handle this automatically
        }
      }

      return {
        success: true,
        data: nurseRequest,
        paymentCreated,
        message: paymentCreated
          ? "Nurse request submitted successfully!"
          : "Nurse request submitted successfully! Payment will be processed separately.",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: "Failed to submit nurse request. Please try again.",
      };
    }
  },

  /**
   * Calculate appointment fee based on type
   */
  calculateAppointmentFee(appointmentType) {
    const fees = {
      Consultation: 150.0,
      "Follow-up": 100.0,
      "Physical Exam": 120.0,
      Vaccination: 80.0,
      Emergency: 300.0,
      "Specialist Visit": 200.0,
    };

    return fees[appointmentType] || 150.0;
  },

  /**
   * Validate form data before submission
   */
  validateFormData(formType, formData) {
    const errors = {};

    switch (formType) {
      case "appointment":
        if (!formData.doctor_id) errors.doctor_id = "Please select a doctor";
        if (!formData.appointment_date)
          errors.appointment_date = "Please select a date";
        if (!formData.appointment_time)
          errors.appointment_time = "Please select a time";
        if (!formData.appointment_type)
          errors.appointment_type = "Please select appointment type";
        break;

      case "room_booking":
        if (!formData.room_id) errors.room_id = "Please select a room";
        if (!formData.check_in_date)
          errors.check_in_date = "Please select check-in date";
        if (!formData.check_out_date)
          errors.check_out_date = "Please select check-out date";
        if (formData.check_in_date && formData.check_out_date) {
          const checkIn = new Date(formData.check_in_date);
          const checkOut = new Date(formData.check_out_date);
          if (checkOut <= checkIn) {
            errors.check_out_date =
              "Check-out date must be after check-in date";
          }
        }
        break;

      case "payment":
        if (!formData.amount || parseFloat(formData.amount) <= 0) {
          errors.amount = "Please enter a valid amount";
        }
        if (!formData.description)
          errors.description = "Please enter a description";
        if (!formData.payment_method)
          errors.payment_method = "Please select a payment method";

        // Validate payment method specific fields
        if (
          formData.payment_method === "credit_card" ||
          formData.payment_method === "debit_card"
        ) {
          if (!formData.card_number)
            errors.card_number = "Please enter card number";
          if (!formData.card_holder)
            errors.card_holder = "Please enter card holder name";
          if (!formData.expiry_month || !formData.expiry_year)
            errors.expiry = "Please enter expiry date";
          if (!formData.cvv) errors.cvv = "Please enter CVV";
        }
        break;

      case "message":
        if (!formData.recipient_id)
          errors.recipient_id = "Please select a recipient";
        if (!formData.subject) errors.subject = "Please enter a subject";
        if (!formData.message) errors.message = "Please enter a message";
        break;

      default:
        errors.general = "Unknown form type";
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },

  /**
   * Get form submission status
   */
  getSubmissionStatus(result) {
    return {
      success: result.success,
      message: result.message,
      data: result.data,
      error: result.error,
    };
  },

  /**
   * Handle form success callback
   */
  handleFormSuccess(onSuccess, result) {
    if (typeof onSuccess === "function") {
      onSuccess(result);
    }
  },

  /**
   * Handle form error callback
   */
  handleFormError(onError, error) {
    if (typeof onError === "function") {
      onError(error);
    }
  },

  /**
   * Get comprehensive form data for dashboard integration
   */
  async getFormRelatedData(userId) {
    try {
      const [appointments, roomBookings, payments, messages] =
        await Promise.all([
          dbService.getAppointments(userId, "patient"),
          dbService.getRoomBookings(userId, "patient"),
          dbService.getPayments(userId, "patient"),
          dbService.getMessages(userId),
        ]);

      return {
        appointments: appointments || [],
        roomBookings: roomBookings || [],
        payments: payments || [],
        messages: messages || [],
        stats: {
          totalAppointments: appointments?.length || 0,
          totalBookings: roomBookings?.length || 0,
          totalPayments: payments?.length || 0,
          totalMessages: messages?.length || 0,
          pendingPayments:
            payments?.filter((p) => p.status === "pending").length || 0,
          upcomingAppointments:
            appointments?.filter(
              (a) =>
                new Date(a.appointment_date) >= new Date() &&
                a.status !== "cancelled"
            ).length || 0,
        },
      };
    } catch (error) {
      return {
        appointments: [],
        roomBookings: [],
        payments: [],
        messages: [],
        stats: {},
      };
    }
  },

  /**
   * Cross-form validation and business rules
   */
  async validateCrossFormRules(formType, formData, userId) {
    try {
      switch (formType) {
        case "appointment":
          // Check if patient already has appointment on same date
          const existingAppointments = await dbService.getAppointments(
            userId,
            "patient"
          );
          const sameDate = existingAppointments.some(
            (appointment) =>
              appointment.appointment_date === formData.appointment_date &&
              appointment.status !== "cancelled"
          );

          if (sameDate) {
            return {
              valid: false,
              error: "You already have an appointment on this date",
            };
          }
          break;

        case "room_booking":
          // Check for overlapping bookings
          const existingBookings = await dbService.getRoomBookings(
            userId,
            "patient"
          );
          const hasOverlap = existingBookings.some((booking) => {
            const existingCheckIn = new Date(booking.check_in_date);
            const existingCheckOut = new Date(booking.check_out_date);
            const newCheckIn = new Date(formData.check_in_date);
            const newCheckOut = new Date(formData.check_out_date);

            return (
              booking.status !== "cancelled" &&
              ((newCheckIn >= existingCheckIn &&
                newCheckIn < existingCheckOut) ||
                (newCheckOut > existingCheckIn &&
                  newCheckOut <= existingCheckOut) ||
                (newCheckIn <= existingCheckIn &&
                  newCheckOut >= existingCheckOut))
            );
          });

          if (hasOverlap) {
            return {
              valid: false,
              error: "You have an overlapping room booking for these dates",
            };
          }
          break;

        case "payment":
          // Validate payment amount against outstanding balances
          if (!formData.amount || parseFloat(formData.amount) <= 0) {
            return {
              valid: false,
              error: "Invalid payment amount",
            };
          }
          break;
      }

      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: "Unable to validate form data",
      };
    }
  },

  /**
   * Generate form summary for confirmation
   */
  generateFormSummary(formType, formData) {
    switch (formType) {
      case "appointment":
        return {
          title: "Appointment Booking Summary",
          items: [
            {
              label: "Doctor",
              value: formData.doctor_name || "Selected Doctor",
            },
            {
              label: "Date",
              value: new Date(formData.appointment_date).toLocaleDateString(),
            },
            { label: "Time", value: formData.appointment_time },
            { label: "Type", value: formData.appointment_type },
            {
              label: "Duration",
              value: `${formData.duration_minutes} minutes`,
            },
            {
              label: "Estimated Fee",
              value: `$${this.calculateAppointmentFee(
                formData.appointment_type
              )}`,
            },
          ],
        };

      case "room_booking":
        const checkIn = new Date(formData.check_in_date);
        const checkOut = new Date(formData.check_out_date);
        const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));

        return {
          title: "Room Booking Summary",
          items: [
            { label: "Room", value: formData.room_name || "Selected Room" },
            { label: "Check-in", value: checkIn.toLocaleDateString() },
            { label: "Check-out", value: checkOut.toLocaleDateString() },
            { label: "Nights", value: nights },
            {
              label: "Special Requirements",
              value: formData.special_requirements || "None",
            },
          ],
        };

      case "payment":
        return {
          title: "Payment Summary",
          items: [
            {
              label: "Amount",
              value: `$${parseFloat(formData.amount).toFixed(2)}`,
            },
            { label: "Description", value: formData.description },
            { label: "Payment Method", value: formData.payment_method },
            {
              label: "Due Date",
              value: formData.due_date
                ? new Date(formData.due_date).toLocaleDateString()
                : "Immediate",
            },
          ],
        };

      case "message":
        return {
          title: "Message Summary",
          items: [
            {
              label: "To",
              value: formData.recipient_name || "Selected Recipient",
            },
            { label: "Subject", value: formData.subject },
            { label: "Priority", value: formData.priority },
            {
              label: "Message Length",
              value: `${formData.message?.length || 0} characters`,
            },
          ],
        };

      default:
        return { title: "Form Summary", items: [] };
    }
  },
};

export default formIntegrationService;
