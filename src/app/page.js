"use client";
import { readTransactions, dashboardTotals, cents, exportComparison } from "@/lib/finance.mjs";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useCurrency } from "@/lib/CurrencyContext";
import CategoryOverview from "./CategoryOverview";
import Link from "next/link";
import { Button, ToggleButton, ToggleButtonGroup } from "@mui/material";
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

  const [summary, setSummary] = useState(null);
  const [scope, setScope] = useState("recent");
  const [currentBankBalance, setBalance] = useState(null);
  const [error, setError] = useState("");
  const [monthlyData, setMonthlyData] = useState([]);
  const [history, setHistory] = useState([]);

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
      const end = format(today, "yyyy-MM-dd");
      const { period, balance, stats } = dashboardTotals(rows, profile, start, end);
      setHistory(rows);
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

      });
      setSummary({ recent: stats, start, end, ...exportComparison(rows, start, end) });
      setBalance(balance);

      const sortedMonths = Object.values(monthMap).sort(
        (a, b) => a.sortDate - b.sortDate,
      );
      setMonthlyData(sortedMonths.map(month => ({ ...month, Income: month.Income / 100, Expense: month.Expense / 100 })));
    };

    loadData().catch(err => setError(err.message));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!summary || currentBankBalance === null) return <Typography>Loading dashboard…</Typography>;
  const stats = summary[scope];
  const money = value => currency + value.toLocaleString(undefined, { minimumFractionDigits: 2 });
  const first = format(parseISO(summary.start), "d MMM yyyy");
  const last = format(parseISO(summary.end), "d MMM yyyy");
  const labels = { earlier: "Before " + first, recent: first + " – " + last, future: "After " + last };

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3} gap={1}>
        <Typography variant="h4" component="h1">Overview</Typography>
        <Button component={Link} href="/transactions" variant="contained">+ New entry</Button>
      </Stack>
      <Paper sx={{
        px: { xs: 2.5, sm: 4 }, py: 3.5, mb: 2.5, color: "white", border: 0,
        background: "radial-gradient(ellipse at 95% 0%, #226e67, transparent 62%), #102838",
      }}>
        <Stack direction="row" gap={1} alignItems="center" color="#a8e6d4">
          <AccountBalanceIcon fontSize="small" />
          <Typography fontWeight={600}>Current bank balance</Typography>
        </Stack>
        <Typography sx={{ fontSize: "clamp(1.8rem, 5vw, 3.25rem)", letterSpacing: "-.045em", fontWeight: 700, mt: 1 }}>
          {currency}{currentBankBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </Typography>
        <Typography variant="body2" color="#c2d2dc">All transactions through today</Typography>
      </Paper>
      <CategoryOverview rows={history} currency={currency} />
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={1.5}>
        <Typography variant="h6">Transaction totals</Typography>
        <ToggleButtonGroup exclusive value={scope} size="small" aria-label="Transaction totals period"
          onChange={(_, value) => value && setScope(value)}>
          <ToggleButton value="recent">Last 12 months</ToggleButton>
          <ToggleButton value="all">All exported dates</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <Typography variant="body2" color="text.secondary" mb={1.5}>
        {scope === "recent" ? labels.recent : "All transactions in the Transactions Excel export, including future dates."}
      </Typography>
      <Grid container spacing={2} mb={3}>
        {[
          ["Income", stats.income, ArrowUpwardIcon, "#087761"],
          ["Expenses", stats.expense, ArrowDownwardIcon, "#b34442"],
          ["Settlements", stats.settlement, TaskAltIcon, "#88641b"],
          ["Net flow", stats.net, AccountBalanceWalletIcon, "#375784"],
        ].map(([label, amount, Icon, color]) => (
          <Grid size={{ xs: 6, lg: 3 }} key={label}>
            <Card sx={{ height: "100%" }}>
              <CardContent sx={{ p: { xs: 1.5, sm: 2.5 }, "&:last-child": { pb: 2 } }}>
                <Stack direction="row" gap={0.75} alignItems="center">
                  <Icon sx={{ color, fontSize: 18 }} />
                  <Typography variant="body2" color="text.secondary" fontWeight={600}>{label}</Typography>
                </Stack>
                <Typography sx={{ mt: 1, fontSize: "clamp(1rem, 2vw, 1.5rem)", fontWeight: 700, letterSpacing: "-.025em" }}>
                  {money(amount)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Typography variant="h6" mb={1}>Settlements in the Excel export</Typography>
        {summary.ranges.map(({ range, count, amount }) => (
          <Stack key={range} direction="row" justifyContent="space-between" gap={1} py={0.75}>
            <Typography variant="body2" color="text.secondary">
              {labels[range]} · {count} {count === 1 ? "entry" : "entries"}
            </Typography>
            <Typography variant="body2" fontWeight={600}>{money(amount)}</Typography>
          </Stack>
        ))}
        <Stack direction="row" justifyContent="space-between" gap={1} pt={1.5} mt={1}
          sx={{ borderTop: "1px solid", borderColor: "divider" }}>
          <Typography fontWeight={600}>All exported settlements</Typography>
          <Typography fontWeight={700}>{money(summary.all.settlement)}</Typography>
        </Stack>
      </Paper>
      <Grid container spacing={2}>
        <Grid size={12} sx={{ minWidth: 0 }}>
          <Paper
            sx={{
              p: { xs: 1.5, sm: 3 },
            }}
          >
            <Typography variant="h6" fontWeight="bold" mb={3}>
              Cash flow · Last 12 months
            </Typography>
            <ResponsiveContainer width="100%" height={310}>
              <BarChart
                data={monthlyData}
                margin={{ top: 20, right: 8, left: 0, bottom: 0 }}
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
                  minTickGap={14}
                  tickFormatter={value => value.slice(0, 3)}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#666", fontSize: 13 }}
                  width={55}
                  tickFormatter={val => val.toLocaleString(undefined, { notation: "compact" })}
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
                  fill="#159579"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="Expense"
                  name="Expense"
                  fill="#ec8c71"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
