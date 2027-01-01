"use client";
import { readTransactions, dashboardTotals, cents } from "@/lib/finance.mjs";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useCurrency } from "@/lib/CurrencyContext";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Stack,
  Alert,
} from "@mui/material";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,

  LabelList,
  Legend,
} from "recharts";
import {
  format,
  parseISO,
  subMonths,
  startOfMonth,
} from "date-fns";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884d8",
  "#82ca9d",
  "#ffc658",
];

function CustomTooltip({ active, payload, label }) {
    const { currency } = useCurrency();
    if (active && payload && payload.length) {
      return (
        <Paper sx={{ p: 2, border: "1px solid #ccc", boxShadow: 3 }}>
          <Typography variant="subtitle2" fontWeight="bold">
            {label}
          </Typography>
          {payload.map((entry, index) => (
            <Box
              key={index}
              sx={{
                color: entry.color || entry.fill,
                display: "flex",
                justifyContent: "space-between",
                gap: 2,
              }}
            >
              <Typography variant="body2">{entry.name}:</Typography>
              <Typography variant="body2" fontWeight="bold">
                {currency}
                {entry.value.toLocaleString()}
              </Typography>
            </Box>
          ))}
        </Paper>
      );
    }
    return null;
}

export default function Dashboard() {
  const { currency } = useCurrency();

  const [stats, setStats] = useState({
    income: 0,
    expense: 0,
    loan: 0,
    settlement: 0,
  });
  const [currentBankBalance, setBalance] = useState(null);
  const [error, setError] = useState("");
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in to view your balance.");
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("initial_balance, balance_updated_at")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      const today = new Date();
      const start = format(startOfMonth(subMonths(today, 11)), "yyyy-MM-dd");
      const rows = await readTransactions(supabase,
        "amount, date, created_at, category1:categories!category1_id(name), category2:categories!category2_id(name)");
      const { period, balance, stats } = dashboardTotals(rows, profile, start, format(today, "yyyy-MM-dd"));
      const catExpenseMap = {};
      const monthMap = {};
      for (let i = 0; i < 12; i++) {
        const d = subMonths(today, i);
        const key = format(d, "MMM yyyy");
        monthMap[key] = { name: key, Income: 0, Expense: 0, sortDate: d };
      }

      period.forEach((t) => {
        const type = t.category1?.name;
        const val = cents(t.amount);
        const dateObj = parseISO(t.date);
        const monthKey = format(dateObj, "MMM yyyy");


        if (monthMap[monthKey]) {
          if (type === "Income") monthMap[monthKey].Income += val;
          if (type === "Expense" || type === "Wife")
            monthMap[monthKey].Expense += val;
        }

        // FIXED: Removed the extra space in "Wife"
        if (type === "Expense" || type === "Wife") {
          const c2 = t.category2?.name;
          if (c2) catExpenseMap[c2] = (catExpenseMap[c2] || 0) + val;
        }

      });
      setStats(stats);
      setBalance(balance);

      const sortedMonths = Object.values(monthMap).sort(
        (a, b) => a.sortDate - b.sortDate,
      );
      setMonthlyData(sortedMonths.map(month => ({ ...month, Income: month.Income / 100, Expense: month.Expense / 100 })));
      const scatterArr = Object.keys(catExpenseMap).map((k) => ({
        name: k,
        value: catExpenseMap[k] / 100,
      }));
      setCategoryData(scatterArr);
    };

    loadData().catch(err => setError(err.message));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (currentBankBalance === null) return <Typography>Loading dashboard…</Typography>;

  return (
    <Box>
      {/* <Typography variant="h4" fontWeight="bold" gutterBottom>
        Dashboard
      </Typography> */}

      {/* BANK BALANCE CARD */}
      <Paper
        sx={{
          p: 3,
          mb: 4,
          borderRadius: 4,
          background: "linear-gradient(135deg, #1565c0 30%, #42a5f5 90%)",
          color: "white",
          boxShadow: 4,
        }}
      >
        <Stack direction="row" alignItems="center" gap={2}>
          <Box
            sx={{
              p: 1.5,
              bgcolor: "rgba(255,255,255,0.2)",
              borderRadius: "50%",
            }}
          >
            <AccountBalanceIcon sx={{ color: "white", fontSize: 32 }} />
          </Box>
          <Box>
            <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
              CURRENT BANK BALANCE
            </Typography>
            <Typography variant="h3" fontWeight="bold">
              {currency}
              {currentBankBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              Includes effective transactions across all reporting periods
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Summary Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 4, bgcolor: "#e8f5e9", height: "100%" }}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
              >
                <Box>
                  <Typography
                    color="textSecondary"
                    variant="subtitle2"
                    fontWeight="bold"
                  >
                    TOTAL INCOME
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight="bold"
                    sx={{ mt: 1, color: "#2e7d32" }}
                  >
                    {currency} {stats.income.toLocaleString()}
                  </Typography>
                </Box>
                <Box sx={{ p: 1, bgcolor: "#c8e6c9", borderRadius: "50%" }}>
                  <ArrowUpwardIcon sx={{ color: "#2e7d32" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 4, bgcolor: "#ffebee", height: "100%" }}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
              >
                <Box>
                  <Typography
                    color="textSecondary"
                    variant="subtitle2"
                    fontWeight="bold"
                  >
                    TOTAL EXPENSE
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight="bold"
                    sx={{ mt: 1, color: "#d32f2f" }}
                  >
                    {currency} {stats.expense.toLocaleString()}
                  </Typography>
                </Box>
                <Box sx={{ p: 1, bgcolor: "#ffcdd2", borderRadius: "50%" }}>
                  <ArrowDownwardIcon sx={{ color: "#d32f2f" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 4, bgcolor: "#e3f2fd", height: "100%" }}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
              >
                <Box>
                  <Typography
                    color="textSecondary"
                    variant="subtitle2"
                    fontWeight="bold"
                  >
                    NET BALANCE
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight="bold"
                    sx={{
                      mt: 1,
                      color:
                        stats.net >= 0
                          ? "#1565c0"
                          : "#d32f2f",
                    }}
                  >
                    {currency} {(stats.net).toLocaleString()}
                  </Typography>
                </Box>
                <Box sx={{ p: 1, bgcolor: "#bbdefb", borderRadius: "50%" }}>
                  <AccountBalanceWalletIcon sx={{ color: "#1565c0" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ borderRadius: 4, bgcolor: "#e0f2f1", height: "100%" }}>
            <CardContent>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="flex-start"
              >
                <Box>
                  <Typography
                    color="textSecondary"
                    variant="subtitle2"
                    fontWeight="bold"
                  >
                    TOTAL SETTLED
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight="bold"
                    sx={{ mt: 1, color: "#00695c" }}
                  >
                    {currency} {stats.settlement.toLocaleString()}
                  </Typography>
                </Box>
                <Box sx={{ p: 1, bgcolor: "#b2dfdb", borderRadius: "50%" }}>
                  <TaskAltIcon sx={{ color: "#00695c" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Advanced Charts */}
      <Grid container spacing={4}>
        <Grid size={12}>
          <Paper
            sx={{
              p: 4,
              borderRadius: 4,
              height: 500,
              width: 800,
              boxShadow: 3,
            }}
          >
            <Typography variant="h6" fontWeight="bold" mb={3}>
              Cash Flow Activity (Last 12 Months)
            </Typography>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart
                data={monthlyData}
                margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e0e0e0"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#666", fontSize: 13 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#666", fontSize: 13 }}
                  tickFormatter={(val) => `${currency}${val / 1000}k`}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "#f5f5f5" }}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ paddingTop: "20px" }}
                />
                <Bar
                  dataKey="Income"
                  name="Income"
                  fill="#4caf50"
                  radius={[6, 6, 0, 0]}
                  barSize={30}
                />
                <Bar
                  dataKey="Expense"
                  name="Expense"
                  fill="#ef5350"
                  radius={[6, 6, 0, 0]}
                  barSize={30}
                />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid size={12}>
          <Paper
            sx={{
              p: 4,
              borderRadius: 4,
              height: 500,
              width: 800,
              boxShadow: 3,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Typography variant="h6" fontWeight="bold" mb={3}>
              Expense Distribution (All Categories)
            </Typography>

            {categoryData.length > 0 ? (
              <Box sx={{ flexGrow: 1, width: "100%" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={categoryData}
                    margin={{ top: 20, right: 20, bottom: 100, left: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      interval={0}
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      tick={{ fontSize: 12, fill: "#666" }}
                    />
                    <YAxis
                      type="number"
                      tickFormatter={(val) =>
                        `${currency}${val.toLocaleString()}`
                      }
                      tick={{ fontSize: 13, fill: "#666" }}
                    />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3" }}
                      content={<CustomTooltip />}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#8884d8"
                      strokeWidth={3}
                      // Custom Dot to keep your Multi-Color Palette
                      dot={(props) => {
                        const { cx, cy, index } = props;
                        return (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={6}
                            fill={COLORS[index % COLORS.length]}
                            stroke="none"
                          />
                        );
                      }}
                    >
                      <LabelList
                        dataKey="value"
                        position="top"
                        formatter={(val) =>
                          val > 0 ? `${currency}${val.toLocaleString()}` : ""
                        }
                        style={{
                          fontSize: 11,
                          fontWeight: "bold",
                          fill: "#333",
                        }}
                        offset={10}
                      />
                    </Line>
                  </LineChart>
                </ResponsiveContainer>
              </Box>
            ) : (
              <Box
                height="100%"
                display="flex"
                alignItems="center"
                justifyContent="center"
              >
                <Typography color="textSecondary">
                  Loading categories...
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
