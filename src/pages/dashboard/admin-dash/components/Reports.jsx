import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  FileText,
  Plus,
  TrendingUp,
  Users,
  Calendar,
  DollarSign,
  Activity,
  Download,
  Filter,
  BarChart3,
  PieChart,
  LineChart,
  Target,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Reports = () => {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState("week");
  const [selectedChart, setSelectedChart] = useState("revenue");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Real data from database
  const [payments, setPayments] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [users, setUsers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomBookings, setRoomBookings] = useState([]);
  const [nurseRequests, setNurseRequests] = useState([]);
  const [shiftRequests, setShiftRequests] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [messages, setMessages] = useState([]);
  const [doctorSchedules, setDoctorSchedules] = useState([]);
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    if (user?.id) {
      loadReportData();
    }
  }, [user, refreshKey]);

  const loadReportData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Use comprehensive reports data function
      const comprehensiveData = await dbService.getComprehensiveReportsData(
        user.id,
        "admin"
      );

      setPayments(comprehensiveData.payments);
      setAppointments(comprehensiveData.appointments);
      setUsers(comprehensiveData.users);
      setActivities(comprehensiveData.activities);
      setRooms(comprehensiveData.rooms);
      setRoomBookings(comprehensiveData.roomBookings);
      setNurseRequests(comprehensiveData.nurseRequests);
      setShiftRequests(comprehensiveData.shiftRequests);
      setMedicalRecords(comprehensiveData.medicalRecords);
      setMessages(comprehensiveData.messages);
      setDoctorSchedules(comprehensiveData.doctorSchedules);
      setReports(comprehensiveData.reports);
      setStats(comprehensiveData.stats || {});

      console.log("Loaded comprehensive reports data:", comprehensiveData);
    } catch (error) {
      console.error("Error loading report data:", error);
      setError("Failed to load report data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Process data for charts based on selected period with technical metrics
  const processChartData = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Enhanced filter with technical period handling
    const filterDataByPeriod = (data, dateField) => {
      const filtered = data.filter((item) => {
        const itemDate = new Date(item[dateField]);
        if (isNaN(itemDate.getTime())) return false;

        switch (selectedPeriod) {
          case "week":
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return itemDate >= weekAgo;
          case "month":
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            return itemDate >= monthAgo;
          case "quarter":
            const quarterAgo = new Date(
              now.getTime() - 90 * 24 * 60 * 60 * 1000
            );
            return itemDate >= quarterAgo;
          default:
            return true;
        }
      });
      return filtered;
    };

    // Technical aggregation function for time-series data
    const aggregateByTimeUnit = (
      data,
      dateField,
      valueField,
      aggregationType = "sum"
    ) => {
      const aggregated = {};

      data.forEach((item) => {
        const date = new Date(item[dateField]);
        if (isNaN(date.getTime())) return;

        let timeKey;
        switch (selectedPeriod) {
          case "week":
            timeKey = date.toLocaleDateString([], {
              weekday: "short",
              month: "short",
              day: "numeric",
            });
            break;
          case "month":
            timeKey = date.toLocaleDateString([], {
              month: "short",
              day: "numeric",
            });
            break;
          case "quarter":
            // Group by weeks for quarter view
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            timeKey = weekStart.toLocaleDateString([], {
              month: "short",
              day: "numeric",
            });
            break;
          default:
            timeKey = date.toLocaleDateString();
        }

        if (!aggregated[timeKey]) {
          aggregated[timeKey] = {
            count: 0,
            sum: 0,
            values: [],
          };
        }

        const value = valueField ? parseFloat(item[valueField] || 0) : 1;
        aggregated[timeKey].count++;
        aggregated[timeKey].sum += value;
        aggregated[timeKey].values.push(value);
      });

      // Apply aggregation type
      Object.keys(aggregated).forEach((key) => {
        switch (aggregationType) {
          case "avg":
            aggregated[key] = aggregated[key].sum / aggregated[key].count;
            break;
          case "count":
            aggregated[key] = aggregated[key].count;
            break;
          case "max":
            aggregated[key] = Math.max(...aggregated[key].values);
            break;
          case "min":
            aggregated[key] = Math.min(...aggregated[key].values);
            break;
          default: // sum
            aggregated[key] = aggregated[key].sum;
        }
      });

      return aggregated;
    };

    // Process payments data with technical metrics
    const filteredPayments = filterDataByPeriod(payments, "created_at");

    // Revenue metrics with technical aggregation
    const revenueByDate = aggregateByTimeUnit(
      filteredPayments,
      "created_at",
      "amount",
      "sum"
    );
    const paidRevenueByDate = aggregateByTimeUnit(
      filteredPayments.filter((p) => p.status === "paid"),
      "created_at",
      "amount",
      "sum"
    );
    const pendingRevenueByDate = aggregateByTimeUnit(
      filteredPayments.filter((p) => p.status === "pending"),
      "created_at",
      "amount",
      "sum"
    );
    const paymentCountByDate = aggregateByTimeUnit(
      filteredPayments,
      "created_at",
      null,
      "count"
    );

    // Technical payment metrics
    const avgPaymentByDate = aggregateByTimeUnit(
      filteredPayments,
      "created_at",
      "amount",
      "avg"
    );
    const maxPaymentByDate = aggregateByTimeUnit(
      filteredPayments,
      "created_at",
      "amount",
      "max"
    );

    // Payment success rate calculation
    const paymentSuccessRate =
      filteredPayments.length > 0
        ? (filteredPayments.filter((p) => p.status === "paid").length /
            filteredPayments.length) *
          100
        : 0;

    // Process appointments data with technical metrics
    const filteredAppointments = filterDataByPeriod(
      appointments,
      "appointment_date"
    );

    // Appointment metrics with technical aggregation
    const appointmentsByDate = aggregateByTimeUnit(
      filteredAppointments,
      "appointment_date",
      null,
      "count"
    );
    const completedAppointmentsByDate = aggregateByTimeUnit(
      filteredAppointments.filter((a) => a.status === "completed"),
      "appointment_date",
      null,
      "count"
    );
    const pendingAppointmentsByDate = aggregateByTimeUnit(
      filteredAppointments.filter((a) => a.status === "pending"),
      "appointment_date",
      null,
      "count"
    );
    const confirmedAppointmentsByDate = aggregateByTimeUnit(
      filteredAppointments.filter((a) => a.status === "confirmed"),
      "appointment_date",
      null,
      "count"
    );

    // Technical appointment metrics
    const appointmentCompletionRate =
      filteredAppointments.length > 0
        ? (filteredAppointments.filter((a) => a.status === "completed").length /
            filteredAppointments.length) *
          100
        : 0;
    const appointmentConfirmationRate =
      filteredAppointments.length > 0
        ? (filteredAppointments.filter((a) => a.status === "confirmed").length /
            filteredAppointments.length) *
          100
        : 0;

    // Process room bookings data with technical metrics
    const filteredRoomBookings = filterDataByPeriod(roomBookings, "created_at");

    // Room booking metrics with technical aggregation
    const roomBookingsByDate = aggregateByTimeUnit(
      filteredRoomBookings,
      "created_at",
      null,
      "count"
    );
    const confirmedBookingsByDate = aggregateByTimeUnit(
      filteredRoomBookings.filter((b) => b.status === "confirmed"),
      "created_at",
      null,
      "count"
    );

    // Technical room booking metrics
    const roomBookingConfirmationRate =
      filteredRoomBookings.length > 0
        ? (filteredRoomBookings.filter((b) => b.status === "confirmed").length /
            filteredRoomBookings.length) *
          100
        : 0;

    // Process nurse requests data with technical metrics
    const filteredNurseRequests = filterDataByPeriod(
      nurseRequests,
      "created_at"
    );

    // Nurse request metrics with technical aggregation
    const nurseRequestsByDate = aggregateByTimeUnit(
      filteredNurseRequests,
      "created_at",
      null,
      "count"
    );
    const pendingNurseRequestsByDate = aggregateByTimeUnit(
      filteredNurseRequests.filter((r) => r.status === "pending"),
      "created_at",
      null,
      "count"
    );

    // Technical nurse request metrics
    const nurseRequestPendingRate =
      filteredNurseRequests.length > 0
        ? (filteredNurseRequests.filter((r) => r.status === "pending").length /
            filteredNurseRequests.length) *
          100
        : 0;

    // Generate labels based on period
    const generateLabels = () => {
      const labels = [];
      const today = new Date();

      switch (selectedPeriod) {
        case "week":
          // Last 7 days
          for (let i = 6; i >= 0; i--) {
            const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
            labels.push(
              date.toLocaleDateString([], {
                weekday: "short",
                month: "short",
                day: "numeric",
              })
            );
          }
          break;
        case "month":
          // Last 30 days
          for (let i = 29; i >= 0; i--) {
            const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
            labels.push(
              date.toLocaleDateString([], {
                month: "short",
                day: "numeric",
              })
            );
          }
          break;
        case "quarter":
          // Last 3 months (90 days) - show weekly intervals
          for (let i = 12; i >= 0; i--) {
            const date = new Date(
              today.getTime() - i * 7 * 24 * 60 * 60 * 1000
            );
            labels.push(
              date.toLocaleDateString([], {
                month: "short",
                day: "numeric",
              })
            );
          }
          break;
        default:
          labels.push("All Time");
      }
      return labels;
    };

    const labels = generateLabels();

    // Map data to labels
    const mapDataToLabels = (dataByDate) => {
      return labels.map((label) => {
        if (selectedPeriod === "quarter") {
          // For quarter view, try to match week-based labels
          return dataByDate[label] || 0;
        } else {
          // For other periods, try to parse as date
          const date = new Date(label);
          if (isNaN(date.getTime())) {
            return dataByDate[label] || 0;
          }
          return dataByDate[label] || 0;
        }
      });
    };

    return {
      labels,
      // Revenue metrics
      revenue: mapDataToLabels(revenueByDate),
      paidRevenue: mapDataToLabels(paidRevenueByDate),
      pendingRevenue: mapDataToLabels(pendingRevenueByDate),
      paymentCount: mapDataToLabels(paymentCountByDate),
      avgPayment: mapDataToLabels(avgPaymentByDate),
      maxPayment: mapDataToLabels(maxPaymentByDate),
      paymentSuccessRate,

      // Appointment metrics
      appointments: mapDataToLabels(appointmentsByDate),
      completedAppointments: mapDataToLabels(completedAppointmentsByDate),
      pendingAppointments: mapDataToLabels(pendingAppointmentsByDate),
      confirmedAppointments: mapDataToLabels(confirmedAppointmentsByDate),
      appointmentCompletionRate,
      appointmentConfirmationRate,

      // Room booking metrics
      roomBookings: mapDataToLabels(roomBookingsByDate),
      confirmedBookings: mapDataToLabels(confirmedBookingsByDate),
      roomBookingConfirmationRate,

      // Nurse request metrics
      nurseRequests: mapDataToLabels(nurseRequestsByDate),
      pendingNurseRequests: mapDataToLabels(pendingNurseRequestsByDate),
      nurseRequestPendingRate,
    };
  };

  const chartData = processChartData();

  // Chart configurations with technical metrics
  const revenueChartData = {
    labels: chartData.labels,
    datasets: [
      {
        label: "Total Revenue ($)",
        data: chartData.revenue,
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        fill: true,
        tension: 0.4,
        pointBackgroundColor: "rgb(59, 130, 246)",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      },
      {
        label: "Paid Revenue ($)",
        data: chartData.paidRevenue,
        borderColor: "rgb(34, 197, 94)",
        backgroundColor: "rgba(34, 197, 94, 0.1)",
        fill: false,
        tension: 0.4,
        pointBackgroundColor: "rgb(34, 197, 94)",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const patientsChartData = {
    labels: chartData.labels,
    datasets: [
      {
        label: "Appointments",
        data: chartData.appointments,
        backgroundColor: "rgba(59, 130, 246, 0.8)",
        borderColor: "rgb(59, 130, 246)",
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
      {
        label: "Completed Appointments",
        data: chartData.completedAppointments,
        backgroundColor: "rgba(34, 197, 94, 0.8)",
        borderColor: "rgb(34, 197, 94)",
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
      {
        label: "Room Bookings",
        data: chartData.roomBookings,
        backgroundColor: "rgba(168, 85, 247, 0.8)",
        borderColor: "rgb(168, 85, 247)",
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
      {
        label: "Nurse Requests",
        data: chartData.nurseRequests,
        backgroundColor: "rgba(251, 146, 60, 0.8)",
        borderColor: "rgb(251, 146, 60)",
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  // Calculate comprehensive status distributions
  const appointmentStatusData = {
    labels: ["Completed", "Confirmed", "Pending", "Cancelled"],
    datasets: [
      {
        data: [
          appointments.filter((a) => a.status === "completed").length,
          appointments.filter((a) => a.status === "confirmed").length,
          appointments.filter((a) => a.status === "pending").length,
          appointments.filter((a) => a.status === "cancelled").length,
        ],
        backgroundColor: [
          "rgba(34, 197, 94, 0.8)",
          "rgba(59, 130, 246, 0.8)",
          "rgba(251, 146, 60, 0.8)",
          "rgba(239, 68, 68, 0.8)",
        ],
        borderColor: [
          "rgb(34, 197, 94)",
          "rgb(59, 130, 246)",
          "rgb(251, 146, 60)",
          "rgb(239, 68, 68)",
        ],
        borderWidth: 2,
        cutout: "60%",
      },
    ],
  };

  const paymentStatusData = {
    labels: ["Paid", "Pending"],
    datasets: [
      {
        data: [
          payments.filter((p) => p.status === "paid").length,
          payments.filter((p) => p.status === "pending").length,
        ],
        backgroundColor: ["rgba(34, 197, 94, 0.8)", "rgba(251, 146, 60, 0.8)"],
        borderColor: ["rgb(34, 197, 94)", "rgb(251, 146, 60)"],
        borderWidth: 2,
        cutout: "60%",
      },
    ],
  };

  const roomStatusData = {
    labels: ["Available", "Occupied", "Maintenance", "Reserved"],
    datasets: [
      {
        data: [
          rooms.filter((r) => r.status === "available").length,
          rooms.filter((r) => r.status === "occupied").length,
          rooms.filter((r) => r.status === "maintenance").length,
          rooms.filter((r) => r.status === "reserved").length,
        ],
        backgroundColor: [
          "rgba(34, 197, 94, 0.8)",
          "rgba(59, 130, 246, 0.8)",
          "rgba(251, 146, 60, 0.8)",
          "rgba(168, 85, 247, 0.8)",
        ],
        borderColor: [
          "rgb(34, 197, 94)",
          "rgb(59, 130, 246)",
          "rgb(251, 146, 60)",
          "rgb(168, 85, 247)",
        ],
        borderWidth: 2,
        cutout: "60%",
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: document.documentElement.classList.contains("dark")
            ? "#f3f4f6"
            : "#374151",
          font: {
            size: 12,
            weight: "600",
          },
          usePointStyle: true,
          pointStyle: "circle",
        },
      },
      tooltip: {
        backgroundColor: document.documentElement.classList.contains("dark")
          ? "#1f2937"
          : "#ffffff",
        titleColor: document.documentElement.classList.contains("dark")
          ? "#f3f4f6"
          : "#374151",
        bodyColor: document.documentElement.classList.contains("dark")
          ? "#d1d5db"
          : "#6b7280",
        borderColor: document.documentElement.classList.contains("dark")
          ? "#374151"
          : "#e5e7eb",
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        padding: 12,
        titleFont: {
          size: 14,
          weight: "600",
        },
        bodyFont: {
          size: 13,
        },
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || "";
            if (label) {
              label += ": ";
            }
            if (context.parsed.y !== null) {
              if (label.includes("Revenue")) {
                label += new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                }).format(context.parsed.y);
              } else {
                label += context.parsed.y.toLocaleString();
              }
            }
            return label;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: document.documentElement.classList.contains("dark")
            ? "#374151"
            : "#e5e7eb",
          drawBorder: false,
        },
        ticks: {
          color: document.documentElement.classList.contains("dark")
            ? "#9ca3af"
            : "#6b7280",
          font: {
            size: 12,
          },
        },
      },
      y: {
        type: "linear",
        display: true,
        position: "left",
        grid: {
          color: document.documentElement.classList.contains("dark")
            ? "#374151"
            : "#e5e7eb",
          drawBorder: false,
        },
        ticks: {
          color: document.documentElement.classList.contains("dark")
            ? "#9ca3af"
            : "#6b7280",
          font: {
            size: 12,
          },
          callback: function (value) {
            return new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }).format(value);
          },
        },
        title: {
          display: true,
          text: "Revenue ($)",
          color: document.documentElement.classList.contains("dark")
            ? "#9ca3af"
            : "#6b7280",
        },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: document.documentElement.classList.contains("dark")
            ? "#f3f4f6"
            : "#374151",
          font: {
            size: 12,
            weight: "600",
          },
          usePointStyle: true,
          pointStyle: "circle",
          padding: 20,
        },
      },
      tooltip: {
        backgroundColor: document.documentElement.classList.contains("dark")
          ? "#1f2937"
          : "#ffffff",
        titleColor: document.documentElement.classList.contains("dark")
          ? "#f3f4f6"
          : "#374151",
        bodyColor: document.documentElement.classList.contains("dark")
          ? "#d1d5db"
          : "#6b7280",
        borderColor: document.documentElement.classList.contains("dark")
          ? "#374151"
          : "#e5e7eb",
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        padding: 12,
      },
    },
  };

  // Calculate real-time stats
  const calculateStats = () => {
    const totalRevenue = payments.reduce(
      (sum, p) => sum + parseFloat(p.amount || 0),
      0
    );
    const paidRevenue = payments
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    const pendingRevenue = payments
      .filter((p) => p.status === "pending")
      .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

    const totalAppointments = appointments.length;
    const completedAppointments = appointments.filter(
      (a) => a.status === "completed"
    ).length;
    const pendingAppointments = appointments.filter(
      (a) => a.status === "pending"
    ).length;

    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.is_active).length;
    const totalPatients = users.filter((u) => u.role === "patient").length;
    const totalDoctors = users.filter((u) => u.role === "doctor").length;
    const totalNurses = users.filter((u) => u.role === "nurse").length;

    const totalRooms = rooms.length;
    const availableRooms = rooms.filter((r) => r.status === "available").length;
    const occupiedRooms = rooms.filter((r) => r.status === "occupied").length;

    const totalRoomBookings = roomBookings.length;
    const activeRoomBookings = roomBookings.filter(
      (b) => b.status === "confirmed"
    ).length;

    const totalNurseRequests = nurseRequests.length;
    const pendingNurseRequests = nurseRequests.filter(
      (r) => r.status === "pending"
    ).length;

    const totalShiftRequests = shiftRequests.length;
    const pendingShiftRequests = shiftRequests.filter(
      (s) => s.status === "pending"
    ).length;

    const totalMedicalRecords = medicalRecords.length;
    const totalMessages = messages.length;
    const unreadMessages = messages.filter((m) => !m.is_read).length;

    const recentActivities = activities.slice(0, 5);

    return {
      totalRevenue: totalRevenue.toFixed(2),
      paidRevenue: paidRevenue.toFixed(2),
      pendingRevenue: pendingRevenue.toFixed(2),
      totalAppointments,
      completedAppointments,
      pendingAppointments,
      totalUsers,
      activeUsers,
      totalPatients,
      totalDoctors,
      totalNurses,
      totalRooms,
      availableRooms,
      occupiedRooms,
      totalRoomBookings,
      activeRoomBookings,
      totalNurseRequests,
      pendingNurseRequests,
      totalShiftRequests,
      pendingShiftRequests,
      totalMedicalRecords,
      totalMessages,
      unreadMessages,
      recentActivities,
    };
  };

  const realStats = calculateStats();

  // Stats cards data with technical metrics
  const statsCards = [
    {
      title: "Total Revenue",
      value: `$${realStats.totalRevenue}`,
      change: `$${realStats.paidRevenue} paid (${
        chartData.paymentSuccessRate?.toFixed(1) || 0
      }% success)`,
      changeType: "positive",
      icon: DollarSign,
      color: "text-green-500",
      bgColor: "bg-green-100 dark:bg-green-900/30",
    },
    {
      title: "Appointment Performance",
      value: realStats.totalAppointments.toString(),
      change: `${realStats.completedAppointments} completed (${
        chartData.appointmentCompletionRate?.toFixed(1) || 0
      }% rate)`,
      changeType: "positive",
      icon: Calendar,
      color: "text-blue-500",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      title: "Room Utilization",
      value: `${realStats.totalRooms} rooms`,
      change: `${realStats.availableRooms} available (${
        chartData.roomBookingConfirmationRate?.toFixed(1) || 0
      }% booking rate)`,
      changeType: "positive",
      icon: Activity,
      color: "text-indigo-500",
      bgColor: "bg-indigo-100 dark:bg-indigo-900/30",
    },
    {
      title: "Nurse Service Efficiency",
      value: `${realStats.totalNurseRequests} requests`,
      change: `${realStats.pendingNurseRequests} pending (${
        chartData.nurseRequestPendingRate?.toFixed(1) || 0
      }% pending rate)`,
      changeType: "positive",
      icon: Users,
      color: "text-purple-500",
      bgColor: "bg-purple-100 dark:bg-purple-900/30",
    },
  ];

  const handleDownload = (chartType) => {
    // In a real app, this would generate and download the chart as an image
    console.log(`Downloading ${chartType} chart`);
  };

  const generateAndSaveReport = async (reportType, title, description) => {
    try {
      setLoading(true);

      let reportData = {};
      let dateFrom = null;
      let dateTo = null;

      // Set date range based on selected period
      const now = new Date();
      switch (selectedPeriod) {
        case "week":
          dateFrom = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          dateTo = now;
          break;
        case "month":
          dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          dateTo = now;
          break;
        case "quarter":
          dateFrom = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
          dateTo = now;
          break;
      }

      // Generate report data based on type
      switch (reportType) {
        case "revenue_analysis":
          reportData = await dbService.generateRevenueReport(
            dateFrom,
            dateTo,
            selectedPeriod === "week"
              ? "week"
              : selectedPeriod === "month"
              ? "month"
              : "quarter"
          );
          break;
        case "appointment_summary":
          reportData = await dbService.generateAppointmentReport(
            dateFrom,
            dateTo
          );
          break;
        case "user_analytics":
          reportData = await dbService.generateUserAnalyticsReport(
            dateFrom,
            dateTo
          );
          break;
        case "room_utilization":
          reportData = await dbService.generateRoomUtilizationReport();
          break;
        default:
          throw new Error(`Unknown report type: ${reportType}`);
      }

      // Save report to database
      const savedReportId = await dbService.saveReportToDatabase({
        title: title || `${reportType.replace("_", " ")} Report`,
        description:
          description ||
          `Generated ${reportType.replace(
            "_",
            " "
          )} report for ${selectedPeriod} period`,
        report_type: reportType,
        date_from: dateFrom,
        date_to: dateTo,
        data: reportData,
        charts: [], // Could save chart configurations here
        summary: {
          generated_at: new Date().toISOString(),
          period: selectedPeriod,
          total_records: Object.keys(reportData).length,
        },
        created_by: user.id,
        created_by_role: user.role,
        is_public: false,
        allowed_roles: ["admin"],
      });

      console.log(`Report saved with ID: ${savedReportId}`);

      // Show success message
      setActionMessage(`Report "${title}" generated and saved successfully!`);
      setTimeout(() => setActionMessage(""), 5000);
    } catch (error) {
      console.error("Error generating report:", error);
      setError(`Failed to generate report: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading reports...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={handleRefresh}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center mx-auto"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Real-time insights from your healthcare database
          </p>
        </div>
        <div className="flex space-x-3 mt-4 sm:mt-0">
          <button
            onClick={handleRefresh}
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
          <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors">
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </button>
        </div>
      </div>

      {/* Action Message */}
      {actionMessage && (
        <div className="bg-green-100 dark:bg-green-900/30 border border-green-400 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg">
          {actionMessage}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => (
          <div
            key={index}
            className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {stat.value}
                </p>
                <div className="flex items-center mt-2">
                  <TrendingUp
                    className={`h-4 w-4 mr-1 ${
                      stat.changeType === "positive"
                        ? "text-green-500"
                        : stat.changeType === "negative"
                        ? "text-red-500"
                        : "text-gray-500"
                    }`}
                  />
                  <span
                    className={`text-sm font-medium ${
                      stat.changeType === "positive"
                        ? "text-green-600 dark:text-green-400"
                        : stat.changeType === "negative"
                        ? "text-red-600 dark:text-red-400"
                        : "text-gray-600 dark:text-gray-400"
                    }`}
                  >
                    {stat.change}
                  </span>
                </div>
              </div>
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none"
              >
                <option value="week">Last 7 Days</option>
                <option value="month">Last 1 Month</option>
                <option value="quarter">Last 3 Months</option>
              </select>
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setSelectedChart("revenue")}
              className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                selectedChart === "revenue"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <LineChart className="h-4 w-4 mr-2" />
              Revenue
            </button>
            <button
              onClick={() => setSelectedChart("patients")}
              className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                selectedChart === "patients"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Users
            </button>
            <button
              onClick={() => setSelectedChart("appointments")}
              className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                selectedChart === "appointments"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <PieChart className="h-4 w-4 mr-2" />
              Appointments
            </button>
            <button
              onClick={() => setSelectedChart("payments")}
              className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                selectedChart === "payments"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Payments
            </button>
            <button
              onClick={() => setSelectedChart("rooms")}
              className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                selectedChart === "rooms"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <Activity className="h-4 w-4 mr-2" />
              Rooms
            </button>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Main Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {selectedChart === "revenue" && "Revenue Trend"}
                {selectedChart === "patients" && "Activity Overview"}
                {selectedChart === "appointments" && "Appointment Status"}
                {selectedChart === "payments" && "Payment Status"}
                {selectedChart === "rooms" && "Room Status"}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {selectedPeriod === "week" && "Last 7 days"}
                {selectedPeriod === "month" && "Last 1 month"}
                {selectedPeriod === "quarter" && "Last 3 months"}
              </p>
            </div>
            <button
              onClick={() => handleDownload(selectedChart)}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
          <div className="h-80">
            {selectedChart === "revenue" && (
              <Line data={revenueChartData} options={chartOptions} />
            )}
            {selectedChart === "patients" && (
              <Bar data={patientsChartData} options={chartOptions} />
            )}
            {selectedChart === "appointments" && (
              <Doughnut
                data={appointmentStatusData}
                options={doughnutOptions}
              />
            )}
            {selectedChart === "payments" && (
              <Doughnut data={paymentStatusData} options={doughnutOptions} />
            )}
            {selectedChart === "rooms" && (
              <Doughnut data={roomStatusData} options={doughnutOptions} />
            )}
          </div>
        </div>

        {/* Secondary Chart */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Performance Overview
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Key metrics comparison
              </p>
            </div>
            <button
              onClick={() => handleDownload("performance")}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
          <div className="h-80">
            <Bar
              data={{
                labels: chartData.labels,
                datasets: [
                  {
                    label: "Revenue ($K)",
                    data: chartData.revenue.map((v) => v / 1000),
                    backgroundColor: "rgba(59, 130, 246, 0.8)",
                    borderColor: "rgb(59, 130, 246)",
                    borderWidth: 2,
                    borderRadius: 8,
                    yAxisID: "y",
                  },
                  {
                    label: "Completed Appointments",
                    data: chartData.completedAppointments,
                    backgroundColor: "rgba(34, 197, 94, 0.8)",
                    borderColor: "rgb(34, 197, 94)",
                    borderWidth: 2,
                    borderRadius: 8,
                    yAxisID: "y1",
                  },
                  {
                    label: "Confirmed Bookings",
                    data: chartData.confirmedBookings,
                    backgroundColor: "rgba(168, 85, 247, 0.8)",
                    borderColor: "rgb(168, 85, 247)",
                    borderWidth: 2,
                    borderRadius: 8,
                    yAxisID: "y1",
                  },
                  {
                    label: "Pending Nurse Requests",
                    data: chartData.pendingNurseRequests,
                    backgroundColor: "rgba(251, 146, 60, 0.8)",
                    borderColor: "rgb(251, 146, 60)",
                    borderWidth: 2,
                    borderRadius: 8,
                    yAxisID: "y1",
                  },
                ],
              }}
              options={{
                ...chartOptions,
                scales: {
                  ...chartOptions.scales,
                  y: {
                    ...chartOptions.scales.y,
                    title: {
                      display: true,
                      text: "Revenue ($K)",
                      color: document.documentElement.classList.contains("dark")
                        ? "#9ca3af"
                        : "#6b7280",
                    },
                  },
                  y1: {
                    type: "linear",
                    display: true,
                    position: "right",
                    grid: {
                      drawOnChartArea: false,
                    },
                    ticks: {
                      color: document.documentElement.classList.contains("dark")
                        ? "#9ca3af"
                        : "#6b7280",
                      font: {
                        size: 12,
                      },
                    },
                    title: {
                      display: true,
                      text: "Count",
                      color: document.documentElement.classList.contains("dark")
                        ? "#9ca3af"
                        : "#6b7280",
                    },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Nurse Status
            </h3>
            <Users className="h-5 w-5 text-green-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Available",
                count: users.filter((u) => u.role === "nurse" && u.is_active)
                  .length,
                percentage:
                  users.filter((u) => u.role === "nurse").length > 0
                    ? Math.round(
                        (users.filter((u) => u.role === "nurse" && u.is_active)
                          .length /
                          users.filter((u) => u.role === "nurse").length) *
                          100
                      )
                    : 0,
                color: "bg-green-500",
              },
              {
                name: "Pending Requests",
                count: nurseRequests.filter((r) => r.status === "pending")
                  .length,
                percentage:
                  nurseRequests.length > 0
                    ? Math.round(
                        (nurseRequests.filter((r) => r.status === "pending")
                          .length /
                          nurseRequests.length) *
                          100
                      )
                    : 0,
                color: "bg-yellow-500",
              },
              {
                name: "Accepted Requests",
                count: nurseRequests.filter((r) => r.status === "accepted")
                  .length,
                percentage:
                  nurseRequests.length > 0
                    ? Math.round(
                        (nurseRequests.filter((r) => r.status === "accepted")
                          .length /
                          nurseRequests.length) *
                          100
                      )
                    : 0,
                color: "bg-blue-500",
              },
              {
                name: "Completed Requests",
                count: nurseRequests.filter((r) => r.status === "completed")
                  .length,
                percentage:
                  nurseRequests.length > 0
                    ? Math.round(
                        (nurseRequests.filter((r) => r.status === "completed")
                          .length /
                          nurseRequests.length) *
                          100
                      )
                    : 0,
                color: "bg-purple-500",
              },
            ].map((status, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {status.name}
                    </span>
                    <div className="text-right">
                      <span className="text-sm text-gray-600 dark:text-gray-400 block">
                        {status.count}{" "}
                        {status.name === "Available" ? "nurses" : "requests"}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className={`${status.color} h-2 rounded-full transition-all duration-300`}
                      style={{ width: `${status.percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Doctor Status
            </h3>
            <Users className="h-5 w-5 text-blue-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Available",
                count: users.filter((u) => u.role === "doctor" && u.is_active)
                  .length,
                percentage:
                  users.filter((u) => u.role === "doctor").length > 0
                    ? Math.round(
                        (users.filter((u) => u.role === "doctor" && u.is_active)
                          .length /
                          users.filter((u) => u.role === "doctor").length) *
                          100
                      )
                    : 0,
                color: "bg-green-500",
              },
              {
                name: "Pending Appointments",
                count: appointments.filter(
                  (a) => a.status === "pending" && a.doctor_id
                ).length,
                percentage:
                  appointments.filter((a) => a.doctor_id).length > 0
                    ? Math.round(
                        (appointments.filter(
                          (a) => a.status === "pending" && a.doctor_id
                        ).length /
                          appointments.filter((a) => a.doctor_id).length) *
                          100
                      )
                    : 0,
                color: "bg-yellow-500",
              },
              {
                name: "Confirmed Appointments",
                count: appointments.filter(
                  (a) => a.status === "confirmed" && a.doctor_id
                ).length,
                percentage:
                  appointments.filter((a) => a.doctor_id).length > 0
                    ? Math.round(
                        (appointments.filter(
                          (a) => a.status === "confirmed" && a.doctor_id
                        ).length /
                          appointments.filter((a) => a.doctor_id).length) *
                          100
                      )
                    : 0,
                color: "bg-blue-500",
              },
              {
                name: "Completed Appointments",
                count: appointments.filter(
                  (a) => a.status === "completed" && a.doctor_id
                ).length,
                percentage:
                  appointments.filter((a) => a.doctor_id).length > 0
                    ? Math.round(
                        (appointments.filter(
                          (a) => a.status === "completed" && a.doctor_id
                        ).length /
                          appointments.filter((a) => a.doctor_id).length) *
                          100
                      )
                    : 0,
                color: "bg-purple-500",
              },
            ].map((status, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {status.name}
                    </span>
                    <div className="text-right">
                      <span className="text-sm text-gray-600 dark:text-gray-400 block">
                        {status.count}{" "}
                        {status.name === "Available"
                          ? "doctors"
                          : "appointments"}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className={`${status.color} h-2 rounded-full transition-all duration-300`}
                      style={{ width: `${status.percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Room Status
            </h3>
            <Activity className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Available",
                count: rooms.filter((r) => r.status === "available").length,
                percentage:
                  rooms.length > 0
                    ? Math.round(
                        (rooms.filter((r) => r.status === "available").length /
                          rooms.length) *
                          100
                      )
                    : 0,
                color: "bg-green-500",
              },
              {
                name: "Occupied",
                count: rooms.filter((r) => r.status === "occupied").length,
                percentage:
                  rooms.length > 0
                    ? Math.round(
                        (rooms.filter((r) => r.status === "occupied").length /
                          rooms.length) *
                          100
                      )
                    : 0,
                color: "bg-blue-500",
              },
              {
                name: "Maintenance",
                count: rooms.filter((r) => r.status === "maintenance").length,
                percentage:
                  rooms.length > 0
                    ? Math.round(
                        (rooms.filter((r) => r.status === "maintenance")
                          .length /
                          rooms.length) *
                          100
                      )
                    : 0,
                color: "bg-yellow-500",
              },
              {
                name: "Reserved",
                count: rooms.filter((r) => r.status === "reserved").length,
                percentage:
                  rooms.length > 0
                    ? Math.round(
                        (rooms.filter((r) => r.status === "reserved").length /
                          rooms.length) *
                          100
                      )
                    : 0,
                color: "bg-purple-500",
              },
            ].map((status, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {status.name}
                    </span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {status.count} rooms
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className={`${status.color} h-2 rounded-full transition-all duration-300`}
                      style={{ width: `${status.percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Activity
            </h3>
            <Activity className="h-5 w-5 text-green-500" />
          </div>
          <div className="space-y-4">
            {realStats.recentActivities.length > 0 ? (
              realStats.recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start space-x-3">
                  <div className="w-2 h-2 rounded-full mt-2 bg-blue-500"></div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {activity.action || "System activity"}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(activity.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No recent activities
              </p>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Technical Metrics
            </h3>
            <Target className="h-5 w-5 text-purple-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Payment Success Rate",
                value: `${chartData.paymentSuccessRate?.toFixed(1) || 0}%`,
                color: "text-green-500",
                bgColor: "bg-green-100 dark:bg-green-900/30",
              },
              {
                name: "Appointment Completion Rate",
                value: `${
                  chartData.appointmentCompletionRate?.toFixed(1) || 0
                }%`,
                color: "text-blue-500",
                bgColor: "bg-blue-100 dark:bg-blue-900/30",
              },
              {
                name: "Room Booking Confirmation Rate",
                value: `${
                  chartData.roomBookingConfirmationRate?.toFixed(1) || 0
                }%`,
                color: "text-indigo-500",
                bgColor: "bg-indigo-100 dark:bg-indigo-900/30",
              },
              {
                name: "Nurse Request Pending Rate",
                value: `${chartData.nurseRequestPendingRate?.toFixed(1) || 0}%`,
                color: "text-orange-500",
                bgColor: "bg-orange-100 dark:bg-orange-900/30",
              },
            ].map((metric, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700"
              >
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {metric.name}
                </span>
                <span className={`text-sm font-bold ${metric.color}`}>
                  {metric.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Quick Actions
            </h3>
            <FileText className="h-5 w-5 text-purple-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Export Patient Data",
                icon: Download,
                color: "text-blue-500",
                action: () => {
                  const patientData = users.filter((u) => u.role === "patient");
                  const csvContent =
                    "data:text/csv;charset=utf-8," +
                    "Name,Email,Phone,Status,Created\n" +
                    patientData
                      .map(
                        (p) =>
                          `${p.full_name || "N/A"},${p.email || "N/A"},${
                            p.phone || "N/A"
                          },${p.is_active ? "Active" : "Inactive"},${new Date(
                            p.created_at
                          ).toLocaleDateString()}`
                      )
                      .join("\n");
                  const encodedUri = encodeURI(csvContent);
                  const link = document.createElement("a");
                  link.setAttribute("href", encodedUri);
                  link.setAttribute("download", "patient_data.csv");
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  setActionMessage("Patient data exported successfully!");
                  setTimeout(() => setActionMessage(""), 3000);
                },
              },
              {
                name: "Generate Monthly Report",
                icon: FileText,
                color: "text-green-500",
                action: () =>
                  generateAndSaveReport(
                    "revenue_analysis",
                    "Monthly Revenue Report",
                    "Monthly revenue and performance analysis"
                  ),
              },
              {
                name: "View Analytics",
                icon: BarChart3,
                color: "text-purple-500",
                action: () => {
                  setSelectedChart("revenue");
                  setSelectedPeriod("quarter");
                  setActionMessage("Switched to Revenue Analytics view!");
                  setTimeout(() => setActionMessage(""), 3000);
                },
              },
              {
                name: "System Health",
                icon: Activity,
                color: "text-orange-500",
                action: () => {
                  const healthMetrics = {
                    totalUsers: users.length,
                    activeUsers: users.filter((u) => u.is_active).length,
                    totalAppointments: appointments.length,
                    completedAppointments: appointments.filter(
                      (a) => a.status === "completed"
                    ).length,
                    totalRooms: rooms.length,
                    availableRooms: rooms.filter(
                      (r) => r.status === "available"
                    ).length,
                    systemHealth: Math.round(
                      (users.filter((u) => u.is_active).length / users.length) *
                        100
                    ),
                  };
                  setActionMessage(
                    `System Health: ${healthMetrics.systemHealth}% - ${healthMetrics.activeUsers}/${healthMetrics.totalUsers} active users`
                  );
                  setTimeout(() => setActionMessage(""), 5000);
                },
              },
            ].map((action, index) => (
              <button
                key={index}
                onClick={action.action}
                className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
              >
                <action.icon className={`h-5 w-5 ${action.color}`} />
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {action.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
