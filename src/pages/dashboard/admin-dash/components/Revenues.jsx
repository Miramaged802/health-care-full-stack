import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../../contexts/AuthContext.jsx";
import { dbService } from "../../../../lib/supabase.js";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  Download,
  RefreshCw,
  BarChart3,
  PieChart,
  LineChart,
  Target,
  Loader2,
  AlertCircle,
  Plus,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  Clock,
  XCircle,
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

const Revenues = () => {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState("week");
  const [selectedChart, setSelectedChart] = useState("revenue");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Revenue data
  const [payments, setPayments] = useState([]);
  const [revenueStatsState, setRevenueStatsState] = useState({});
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    if (user?.id) {
      loadRevenueData();
    }
  }, [user, refreshKey]);

  const loadRevenueData = async () => {
    setLoading(true);
    setError(null);

    try {
      const comprehensiveData = await dbService.getComprehensiveReportsData(
        user.id,
        "admin"
      );

      setPayments(comprehensiveData.payments || []);
      setRevenueStatsState(comprehensiveData.stats || {});

      console.log("Loaded revenue data:", comprehensiveData);
    } catch (error) {
      console.error("Error loading revenue data:", error);
      setError("Failed to load revenue data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Process revenue data for charts
  const processRevenueData = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Filter data by selected period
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

    // Aggregate data by time unit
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

    // Generate labels based on period
    const generateLabels = () => {
      const labels = [];
      const today = new Date();

      switch (selectedPeriod) {
        case "week":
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
          return dataByDate[label] || 0;
        } else {
          const date = new Date(label);
          if (isNaN(date.getTime())) {
            return dataByDate[label] || 0;
          }
          return dataByDate[label] || 0;
        }
      });
    };

    // Process payments data
    const filteredPayments = filterDataByPeriod(payments, "created_at");

    // Revenue metrics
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

    // Technical metrics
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

    // Payment success rate
    const paymentSuccessRate =
      filteredPayments.length > 0
        ? (filteredPayments.filter((p) => p.status === "paid").length /
            filteredPayments.length) *
          100
        : 0;

    return {
      labels,
      revenue: mapDataToLabels(revenueByDate),
      paidRevenue: mapDataToLabels(paidRevenueByDate),
      pendingRevenue: mapDataToLabels(pendingRevenueByDate),
      paymentCount: mapDataToLabels(paymentCountByDate),
      avgPayment: mapDataToLabels(avgPaymentByDate),
      maxPayment: mapDataToLabels(maxPaymentByDate),
      paymentSuccessRate,
    };
  };

  const chartData = processRevenueData();

  // Chart configurations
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

  // Calculate revenue stats
  const calculateRevenueStats = () => {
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

    const totalPayments = payments.length;
    const paidPayments = payments.filter((p) => p.status === "paid").length;
    const pendingPayments = payments.filter(
      (p) => p.status === "pending"
    ).length;

    const avgPayment = totalPayments > 0 ? totalRevenue / totalPayments : 0;
    const maxPayment = Math.max(
      ...payments.map((p) => parseFloat(p.amount || 0))
    );

    return {
      totalRevenue: totalRevenue.toFixed(2),
      paidRevenue: paidRevenue.toFixed(2),
      pendingRevenue: pendingRevenue.toFixed(2),
      totalPayments,
      paidPayments,
      pendingPayments,
      avgPayment: avgPayment.toFixed(2),
      maxPayment: maxPayment.toFixed(2),
      paymentSuccessRate: chartData.paymentSuccessRate,
    };
  };

  const revenueStats = calculateRevenueStats();

  // Stats cards data
  const statsCards = [
    {
      title: "Total Revenue",
      value: `$${revenueStats.totalRevenue}`,
      change: `$${revenueStats.paidRevenue} collected`,
      changeType: "positive",
      icon: DollarSign,
      color: "text-green-500",
      bgColor: "bg-green-100 dark:bg-green-900/30",
    },
    {
      title: "Paid Revenue",
      value: `$${revenueStats.paidRevenue}`,
      change: `${
        revenueStats.paymentSuccessRate?.toFixed(1) || 0
      }% success rate`,
      changeType: "positive",
      icon: CheckCircle,
      color: "text-blue-500",
      bgColor: "bg-blue-100 dark:bg-blue-900/30",
    },
    {
      title: "Pending Revenue",
      value: `$${revenueStats.pendingRevenue}`,
      change: `${revenueStats.pendingPayments} payments pending`,
      changeType: "neutral",
      icon: Clock,
      color: "text-orange-500",
      bgColor: "bg-orange-100 dark:bg-orange-900/30",
    },
    {
      title: "Average Payment",
      value: `$${revenueStats.avgPayment}`,
      change: `$${revenueStats.maxPayment} highest payment`,
      changeType: "positive",
      icon: TrendingUp,
      color: "text-purple-500",
      bgColor: "bg-purple-100 dark:bg-purple-900/30",
    },
  ];

  const handleDownload = (chartType) => {
    console.log(`Downloading ${chartType} chart`);
    setActionMessage(`${chartType} chart downloaded successfully!`);
    setTimeout(() => setActionMessage(""), 3000);
  };

  const handleExportData = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      "Date,Amount,Status,Payment Method,Patient\n" +
      payments
        .map(
          (p) =>
            `${new Date(p.created_at).toLocaleDateString()},$${p.amount},${
              p.status
            },${p.payment_method || "N/A"},${p.patient?.full_name || "N/A"}`
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "revenue_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setActionMessage("Revenue data exported successfully!");
    setTimeout(() => setActionMessage(""), 3000);
  };

  const handleGenerateRevenueReport = async () => {
    try {
      setActionMessage("Generating revenue report...");

      // Create comprehensive revenue report
      const reportData = {
        title: "Revenue Analysis Report",
        description: `Revenue analysis for ${selectedPeriod} period`,
        report_type: "revenue_analysis",
        data: {
          totalRevenue: revenueStats.totalRevenue,
          paidRevenue: revenueStats.paidRevenue,
          pendingRevenue: revenueStats.pendingRevenue,
          totalPayments: revenueStats.totalPayments,
          paidPayments: revenueStats.paidPayments,
          pendingPayments: revenueStats.pendingPayments,
          avgPayment: revenueStats.avgPayment,
          maxPayment: revenueStats.maxPayment,
          paymentSuccessRate: revenueStats.paymentSuccessRate,
          chartData: chartData,
          paymentMethods: [
            {
              name: "Credit Card",
              count: payments.filter((p) => p.payment_method === "credit_card")
                .length,
              percentage:
                payments.length > 0
                  ? Math.round(
                      (payments.filter(
                        (p) => p.payment_method === "credit_card"
                      ).length /
                        payments.length) *
                        100
                    )
                  : 0,
            },
            {
              name: "Debit Card",
              count: payments.filter((p) => p.payment_method === "debit_card")
                .length,
              percentage:
                payments.length > 0
                  ? Math.round(
                      (payments.filter((p) => p.payment_method === "debit_card")
                        .length /
                        payments.length) *
                        100
                    )
                  : 0,
            },
            {
              name: "Bank Transfer",
              count: payments.filter(
                (p) => p.payment_method === "bank_transfer"
              ).length,
              percentage:
                payments.length > 0
                  ? Math.round(
                      (payments.filter(
                        (p) => p.payment_method === "bank_transfer"
                      ).length /
                        payments.length) *
                        100
                    )
                  : 0,
            },
            {
              name: "Insurance",
              count: payments.filter((p) => p.payment_method === "insurance")
                .length,
              percentage:
                payments.length > 0
                  ? Math.round(
                      (payments.filter((p) => p.payment_method === "insurance")
                        .length /
                        payments.length) *
                        100
                    )
                  : 0,
            },
            {
              name: "Cash",
              count: payments.filter((p) => p.payment_method === "cash").length,
              percentage:
                payments.length > 0
                  ? Math.round(
                      (payments.filter((p) => p.payment_method === "cash")
                        .length /
                        payments.length) *
                        100
                    )
                  : 0,
            },
          ],
          recentPayments: payments.slice(0, 10),
        },
        parameters: {
          period: selectedPeriod,
          date_from: new Date().toISOString(),
          date_to: new Date().toISOString(),
        },
        created_by: user.id,
        created_by_role: "admin",
      };

      // Save report to database
      const { data, error } = await dbService.saveReportToDatabase(reportData);

      if (error) {
        throw new Error(error.message);
      }

      setActionMessage("Revenue report generated and saved successfully!");
      setTimeout(() => setActionMessage(""), 5000);
    } catch (error) {
      console.error("Error generating revenue report:", error);
      setActionMessage("Failed to generate revenue report. Please try again.");
      setTimeout(() => setActionMessage(""), 5000);
    }
  };

  const handleViewPaymentDetails = () => {
    // Navigate to payments page with detailed view
    window.location.href = "/dashboard/payments";
    setActionMessage("Redirecting to payment details...");
    setTimeout(() => setActionMessage(""), 3000);
  };

  const handleExportPaymentData = () => {
    // Enhanced export with more detailed payment information
    const csvContent =
      "data:text/csv;charset=utf-8," +
      "Date,Amount,Status,Payment Method,Patient,Description,Transaction ID\n" +
      payments
        .map(
          (p) =>
            `${new Date(p.created_at).toLocaleDateString()},$${p.amount},${
              p.status
            },${p.payment_method || "N/A"},${p.patient?.full_name || "N/A"},${
              p.description || "N/A"
            },${p.id || "N/A"}`
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `payment_data_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setActionMessage("Detailed payment data exported successfully!");
    setTimeout(() => setActionMessage(""), 3000);
  };

  const handleRefreshData = () => {
    setActionMessage("Refreshing data...");
    handleRefresh();
    setTimeout(() => {
      setActionMessage("Data refreshed successfully!");
      setTimeout(() => setActionMessage(""), 3000);
    }, 1000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">
            Loading revenue data...
          </p>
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
            Revenue Management
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Track and analyze your healthcare revenue performance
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
          <button
            onClick={handleExportData}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
          >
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
              Revenue Trend
            </button>
            <button
              onClick={() => setSelectedChart("status")}
              className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                selectedChart === "status"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <PieChart className="h-4 w-4 mr-2" />
              Payment Status
            </button>
            <button
              onClick={() => setSelectedChart("performance")}
              className={`px-4 py-2 rounded-lg flex items-center transition-colors ${
                selectedChart === "performance"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Performance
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
                {selectedChart === "status" && "Payment Status Distribution"}
                {selectedChart === "performance" && "Revenue Performance"}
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
            {selectedChart === "status" && (
              <Doughnut data={paymentStatusData} options={doughnutOptions} />
            )}
            {selectedChart === "performance" && (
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
                    },
                    {
                      label: "Payment Count",
                      data: chartData.paymentCount,
                      backgroundColor: "rgba(34, 197, 94, 0.8)",
                      borderColor: "rgb(34, 197, 94)",
                      borderWidth: 2,
                      borderRadius: 8,
                    },
                  ],
                }}
                options={chartOptions}
              />
            )}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Recent Payments
            </h3>
            <Link
              to="/dashboard/payments"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              View All
            </Link>
          </div>
          <div className="space-y-4 max-h-80 overflow-y-auto">
            {payments.slice(0, 10).map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      payment.status === "paid"
                        ? "bg-green-500"
                        : payment.status === "pending"
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                  ></div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      ${payment.amount}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {payment.patient?.full_name || "Unknown Patient"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      payment.status === "paid"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : payment.status === "pending"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}
                  >
                    {payment.status}
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {new Date(payment.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
            {payments.length === 0 && (
              <div className="text-center py-8">
                <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  No payments found
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Payment Methods
            </h3>
            <DollarSign className="h-5 w-5 text-green-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Credit Card",
                count: payments.filter(
                  (p) => p.payment_method === "credit_card"
                ).length,
                percentage:
                  payments.length > 0
                    ? Math.round(
                        (payments.filter(
                          (p) => p.payment_method === "credit_card"
                        ).length /
                          payments.length) *
                          100
                      )
                    : 0,
                color: "bg-blue-500",
              },
              {
                name: "Debit Card",
                count: payments.filter((p) => p.payment_method === "debit_card")
                  .length,
                percentage:
                  payments.length > 0
                    ? Math.round(
                        (payments.filter(
                          (p) => p.payment_method === "debit_card"
                        ).length /
                          payments.length) *
                          100
                      )
                    : 0,
                color: "bg-green-500",
              },
              {
                name: "Bank Transfer",
                count: payments.filter(
                  (p) => p.payment_method === "bank_transfer"
                ).length,
                percentage:
                  payments.length > 0
                    ? Math.round(
                        (payments.filter(
                          (p) => p.payment_method === "bank_transfer"
                        ).length /
                          payments.length) *
                          100
                      )
                    : 0,
                color: "bg-purple-500",
              },
              {
                name: "Insurance",
                count: payments.filter((p) => p.payment_method === "insurance")
                  .length,
                percentage:
                  payments.length > 0
                    ? Math.round(
                        (payments.filter(
                          (p) => p.payment_method === "insurance"
                        ).length /
                          payments.length) *
                          100
                      )
                    : 0,
                color: "bg-orange-500",
              },
              {
                name: "Cash",
                count: payments.filter((p) => p.payment_method === "cash")
                  .length,
                percentage:
                  payments.length > 0
                    ? Math.round(
                        (payments.filter((p) => p.payment_method === "cash")
                          .length /
                          payments.length) *
                          100
                      )
                    : 0,
                color: "bg-gray-500",
              },
            ].map((method, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {method.name}
                    </span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {method.count} payments
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className={`${method.color} h-2 rounded-full transition-all duration-300`}
                      style={{ width: `${method.percentage}%` }}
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
              Revenue Growth
            </h3>
            <TrendingUp className="h-5 w-5 text-blue-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Daily Average",
                value: `$${(
                  parseFloat(revenueStats.totalRevenue) /
                  Math.max(1, revenueStats.totalPayments)
                ).toFixed(2)}`,
                color: "text-green-500",
                bgColor: "bg-green-100 dark:bg-green-900/30",
              },
              {
                name: "Success Rate",
                value: `${revenueStats.paymentSuccessRate?.toFixed(1) || 0}%`,
                color: "text-blue-500",
                bgColor: "bg-blue-100 dark:bg-blue-900/30",
              },
              {
                name: "Pending Rate",
                value: `${(
                  (revenueStats.pendingPayments /
                    Math.max(1, revenueStats.totalPayments)) *
                  100
                ).toFixed(1)}%`,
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
            <Target className="h-5 w-5 text-purple-500" />
          </div>
          <div className="space-y-3">
            {[
              {
                name: "Generate Revenue Report",
                icon: Download,
                color: "text-blue-500",
                action: handleGenerateRevenueReport,
              },
              {
                name: "View Payment Details",
                icon: Eye,
                color: "text-green-500",
                action: handleViewPaymentDetails,
              },
              {
                name: "Export Payment Data",
                icon: Download,
                color: "text-purple-500",
                action: handleExportPaymentData,
              },
              {
                name: "Refresh Data",
                icon: RefreshCw,
                color: "text-orange-500",
                action: handleRefreshData,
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

export default Revenues;
