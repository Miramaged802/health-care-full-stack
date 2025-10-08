import { supabase } from "./supabase.js";

class PrescriptionService {
  // Get all prescriptions for a user (doctor or patient)
  async getPrescriptions(userId, userRole) {
    try {
      let query = supabase
        .from("prescriptions")
        .select(
          `
          *,
          patient:profiles!prescriptions_patient_id_fkey(
            id,
            full_name,
            email,
            phone
          ),
          doctor:profiles!prescriptions_doctor_id_fkey(
            id,
            full_name,
            email,
            specialization
          ),
          appointment:appointments!prescriptions_appointment_id_fkey(
            id,
            appointment_date,
            appointment_time,
            appointment_type
          )
        `
        )
        .order("created_at", { ascending: false });

      // Filter based on user role
      if (userRole === "doctor") {
        query = query.eq("doctor_id", userId);
      } else if (userRole === "patient") {
        query = query.eq("patient_id", userId);
      }
      // Admin can see all prescriptions (no filter needed)

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching prescriptions:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in getPrescriptions:", error);
      throw error;
    }
  }

  // Get a single prescription by ID
  async getPrescriptionById(prescriptionId) {
    try {
      const { data, error } = await supabase
        .from("prescriptions")
        .select(
          `
          *,
          patient:profiles!prescriptions_patient_id_fkey(
            id,
            full_name,
            email,
            phone
          ),
          doctor:profiles!prescriptions_doctor_id_fkey(
            id,
            full_name,
            email,
            specialization
          ),
          appointment:appointments!prescriptions_appointment_id_fkey(
            id,
            appointment_date,
            appointment_time,
            appointment_type
          )
        `
        )
        .eq("id", prescriptionId)
        .single();

      if (error) {
        console.error("Error fetching prescription:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in getPrescriptionById:", error);
      throw error;
    }
  }

  // Create a new prescription
  async createPrescription(prescriptionData) {
    try {
      const { data, error } = await supabase
        .from("prescriptions")
        .insert([prescriptionData])
        .select()
        .single();

      if (error) {
        console.error("Error creating prescription:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in createPrescription:", error);
      throw error;
    }
  }

  // Update an existing prescription
  async updatePrescription(prescriptionId, updateData) {
    try {
      const { data, error } = await supabase
        .from("prescriptions")
        .update(updateData)
        .eq("id", prescriptionId)
        .select()
        .single();

      if (error) {
        console.error("Error updating prescription:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in updatePrescription:", error);
      throw error;
    }
  }

  // Delete a prescription
  async deletePrescription(prescriptionId) {
    try {
      const { error } = await supabase
        .from("prescriptions")
        .delete()
        .eq("id", prescriptionId);

      if (error) {
        console.error("Error deleting prescription:", error);
        throw error;
      }

      return { success: true };
    } catch (error) {
      console.error("Error in deletePrescription:", error);
      throw error;
    }
  }

  // Get prescriptions by appointment ID
  async getPrescriptionsByAppointment(appointmentId) {
    try {
      const { data, error } = await supabase
        .from("prescriptions")
        .select(
          `
          *,
          patient:profiles!prescriptions_patient_id_fkey(
            id,
            full_name,
            email,
            phone
          ),
          doctor:profiles!prescriptions_doctor_id_fkey(
            id,
            full_name,
            email,
            specialization
          )
        `
        )
        .eq("appointment_id", appointmentId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching prescriptions by appointment:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in getPrescriptionsByAppointment:", error);
      throw error;
    }
  }

  // Get prescriptions by status
  async getPrescriptionsByStatus(userId, userRole, status) {
    try {
      let query = supabase
        .from("prescriptions")
        .select(
          `
          *,
          patient:profiles!prescriptions_patient_id_fkey(
            id,
            full_name,
            email,
            phone
          ),
          doctor:profiles!prescriptions_doctor_id_fkey(
            id,
            full_name,
            email,
            specialization
          ),
          appointment:appointments!prescriptions_appointment_id_fkey(
            id,
            appointment_date,
            appointment_time,
            appointment_type
          )
        `
        )
        .eq("status", status)
        .order("created_at", { ascending: false });

      // Filter based on user role
      if (userRole === "doctor") {
        query = query.eq("doctor_id", userId);
      } else if (userRole === "patient") {
        query = query.eq("patient_id", userId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching prescriptions by status:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in getPrescriptionsByStatus:", error);
      throw error;
    }
  }

  // Update prescription status
  async updatePrescriptionStatus(prescriptionId, status) {
    try {
      const { data, error } = await supabase
        .from("prescriptions")
        .update({ status })
        .eq("id", prescriptionId)
        .select()
        .single();

      if (error) {
        console.error("Error updating prescription status:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in updatePrescriptionStatus:", error);
      throw error;
    }
  }

  // Get active prescriptions (for patients)
  async getActivePrescriptions(patientId) {
    try {
      const { data, error } = await supabase
        .from("prescriptions")
        .select(
          `
          *,
          doctor:profiles!prescriptions_doctor_id_fkey(
            id,
            full_name,
            email,
            specialization
          ),
          appointment:appointments!prescriptions_appointment_id_fkey(
            id,
            appointment_date,
            appointment_time,
            appointment_type
          )
        `
        )
        .eq("patient_id", patientId)
        .eq("status", "active")
        .order("start_date", { ascending: false });

      if (error) {
        console.error("Error fetching active prescriptions:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in getActivePrescriptions:", error);
      throw error;
    }
  }

  // Get prescription statistics for dashboard
  async getPrescriptionStats(userId, userRole) {
    try {
      let query = supabase.from("prescriptions").select("status");

      // Filter based on user role
      if (userRole === "doctor") {
        query = query.eq("doctor_id", userId);
      } else if (userRole === "patient") {
        query = query.eq("patient_id", userId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching prescription stats:", error);
        throw error;
      }

      // Calculate statistics
      const stats = {
        total: data.length,
        active: data.filter((p) => p.status === "active").length,
        completed: data.filter((p) => p.status === "completed").length,
        expired: data.filter((p) => p.status === "expired").length,
        cancelled: data.filter((p) => p.status === "cancelled").length,
      };

      return stats;
    } catch (error) {
      console.error("Error in getPrescriptionStats:", error);
      throw error;
    }
  }

  // Search prescriptions
  async searchPrescriptions(userId, userRole, searchTerm) {
    try {
      let query = supabase
        .from("prescriptions")
        .select(
          `
          *,
          patient:profiles!prescriptions_patient_id_fkey(
            id,
            full_name,
            email,
            phone
          ),
          doctor:profiles!prescriptions_doctor_id_fkey(
            id,
            full_name,
            email,
            specialization
          ),
          appointment:appointments!prescriptions_appointment_id_fkey(
            id,
            appointment_date,
            appointment_time,
            appointment_type
          )
        `
        )
        .or(
          `medication_name.ilike.%${searchTerm}%,dosage.ilike.%${searchTerm}%,instructions.ilike.%${searchTerm}%`
        )
        .order("created_at", { ascending: false });

      // Filter based on user role
      if (userRole === "doctor") {
        query = query.eq("doctor_id", userId);
      } else if (userRole === "patient") {
        query = query.eq("patient_id", userId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error searching prescriptions:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in searchPrescriptions:", error);
      throw error;
    }
  }
}

export const prescriptionService = new PrescriptionService();
