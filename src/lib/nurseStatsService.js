import { supabase } from "./supabase.js";

/**
 * Nurse Statistics Service
 * Manages nurse performance metrics and statistics
 */
export const nurseStatsService = {
  /**
   * Get nurse stats for current month
   */
  async getCurrentMonthStats(nurseId) {
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();

      const { data, error } = await supabase
        .from("nurse_stats")
        .select("*")
        .eq("nurse_id", nurseId)
        .eq("stats_month", currentMonth)
        .eq("stats_year", currentYear)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = no rows returned
        console.error("Error fetching current month stats:", error);
        return null;
      }

      return data;
    } catch (error) {
      console.error("Error in getCurrentMonthStats:", error);
      return null;
    }
  },

  /**
   * Initialize nurse stats for a new nurse or new month
   */
  async initializeNurseStats(nurseId) {
    try {
      const { data, error } = await supabase.rpc("initialize_nurse_stats", {
        nurse_id_param: nurseId,
      });

      if (error) {
        console.error("Error initializing nurse stats:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in initializeNurseStats:", error);
      throw error;
    }
  },

  /**
   * Update nurse activity stats
   */
  async updateActivityStats(nurseId, activityType, additionalData = {}) {
    try {
      const { data, error } = await supabase.rpc(
        "update_nurse_activity_stats",
        {
          nurse_id_param: nurseId,
          activity_type_param: activityType,
          additional_data: additionalData,
        }
      );

      if (error) {
        console.error("Error updating activity stats:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in updateActivityStats:", error);
      throw error;
    }
  },

  /**
   * Get comprehensive nurse stats (lifetime + trends)
   */
  async getComprehensiveStats(nurseId) {
    try {
      const { data, error } = await supabase.rpc(
        "get_nurse_comprehensive_stats",
        { nurse_id_param: nurseId }
      );

      if (error) {
        console.error("Error fetching comprehensive stats:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in getComprehensiveStats:", error);
      throw error;
    }
  },

  /**
   * Get all nurse stats for a specific year
   */
  async getYearlyStats(nurseId, year = new Date().getFullYear()) {
    try {
      const { data, error } = await supabase
        .from("nurse_stats")
        .select("*")
        .eq("nurse_id", nurseId)
        .eq("stats_year", year)
        .order("stats_month", { ascending: true });

      if (error) {
        console.error("Error fetching yearly stats:", error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error("Error in getYearlyStats:", error);
      return [];
    }
  },

  /**
   * Update specific stats manually (for admin use)
   */
  async updateStats(nurseId, updates) {
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();

      // Ensure stats record exists first
      await this.initializeNurseStats(nurseId);

      const { data, error } = await supabase
        .from("nurse_stats")
        .update({
          ...updates,
          last_updated: new Date().toISOString(),
        })
        .eq("nurse_id", nurseId)
        .eq("stats_month", currentMonth)
        .eq("stats_year", currentYear)
        .select()
        .single();

      if (error) {
        console.error("Error updating stats:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in updateStats:", error);
      throw error;
    }
  },

  /**
   * Get performance summary for dashboard
   */
  async getPerformanceSummary(nurseId) {
    try {
      const [currentStats, comprehensiveStats] = await Promise.all([
        this.getCurrentMonthStats(nurseId),
        this.getComprehensiveStats(nurseId),
      ]);

      const summary = {
        thisMonth: {
          patients_served: currentStats?.total_patients_served || 0,
          reports_created: currentStats?.total_reports_created || 0,
          shifts_worked: currentStats?.total_shifts_worked || 0,
          hours_worked: currentStats?.total_hours_worked || 0,
          satisfaction_score: currentStats?.patient_satisfaction_score || 0,
          messages_sent: currentStats?.total_messages_sent || 0,
          emergency_responses: currentStats?.emergency_responses || 0,
        },
        lifetime: comprehensiveStats?.total_lifetime_stats || {},
        trends: comprehensiveStats?.last_6_months_trend || [],
      };

      return summary;
    } catch (error) {
      console.error("Error getting performance summary:", error);
      return {
        thisMonth: {},
        lifetime: {},
        trends: [],
      };
    }
  },

  /**
   * Track specific activities automatically
   */
  async trackActivity(nurseId, activityType, metadata = {}) {
    try {
      // Update stats based on activity
      await this.updateActivityStats(nurseId, activityType, metadata);

      // Also log to nurse_activities if table exists
      const { error: activityError } = await supabase
        .from("nurse_activities")
        .insert({
          nurse_id: nurseId,
          activity_type: activityType,
          description: `${activityType} tracked automatically`,
          activity_date: new Date().toISOString(),
          metadata: metadata,
        });

      if (activityError && !activityError.message.includes("does not exist")) {
        console.warn("Could not log to nurse_activities:", activityError);
      }

      return true;
    } catch (error) {
      console.error("Error tracking activity:", error);
      return false;
    }
  },

  /**
   * Get nurse ranking among peers (for motivation)
   */
  async getNurseRanking(nurseId, department = null) {
    try {
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();

      let query = supabase
        .from("nurse_stats")
        .select(
          `
          nurse_id,
          total_patients_served,
          total_reports_created,
          patient_satisfaction_score,
          profiles!inner(full_name, department)
        `
        )
        .eq("stats_month", currentMonth)
        .eq("stats_year", currentYear);

      if (department) {
        query = query.eq("profiles.department", department);
      }

      const { data, error } = await query.order("total_patients_served", {
        ascending: false,
      });

      if (error) {
        console.error("Error fetching nurse ranking:", error);
        return null;
      }

      const nurseIndex = data.findIndex((nurse) => nurse.nurse_id === nurseId);
      const rank = nurseIndex !== -1 ? nurseIndex + 1 : null;
      const total = data.length;

      return {
        rank,
        total,
        percentile: rank ? Math.round((1 - (rank - 1) / total) * 100) : null,
        topPerformers: data.slice(0, 5),
        nurseStats: data.find((nurse) => nurse.nurse_id === nurseId),
      };
    } catch (error) {
      console.error("Error getting nurse ranking:", error);
      return null;
    }
  },
};
