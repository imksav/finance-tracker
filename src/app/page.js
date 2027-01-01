"use client";
import { readTransactions, dashboardTotals, summarize, cashFlowBars } from "@/lib/finance.mjs";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useCurrency } from "@/lib/CurrencyContext";
import CategoryOverview from "./CategoryOverview";
import { categoryTotals } from "@/lib/spending.mjs";
import Link from "next/link";
import { Button, TextField } from "@mui/material";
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
  LineChart,
  Line,
  ReferenceLine,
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
  const [range, setRange] = useState(null);
  const [currentBankBalance, setBalance] = useState(null);
  const [error, setError] = useState("");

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
      const { balance } = dashboardTotals(rows, profile, start, end);
      setHistory(rows);
      setSummary({ stats: summarize(rows), start, end });
      setRange({ start, end });
      setBalance(balance);
    };

    loadData().catch(err => setError(err.message));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!summary || !range || currentBankBalance === null) return <Typography>Loading dashboard…</Typography>;
  const { stats } = summary;
  const money = value => currency + value.toLocaleString(undefined, { minimumFractionDigits: 2 });
  const validRange = range.start && range.end && range.start <= range.end;
  const chartData = validRange ? cashFlowBars(history, range.start, range.end) : [];
  const spending = validRange
    ? categoryTotals(history, range.start, range.end).categories
      .filter(item => item.expense > 0).map(item => ({ name: item.name, amount: item.expense }))
    : [];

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
      <Typography variant="h6" mb={1.5}>All transactions · {history.length} {history.length === 1 ? "entry" : "entries"}</Typography>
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
      <CategoryOverview rows={history} currency={currency} />
      <Grid container spacing={2}>
        <Grid size={12} sx={{ minWidth: 0 }}>
          <Paper
            sx={{
              p: { xs: 1.5, sm: 3 },
            }}
          >
            <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} gap={2} mb={3}>
              <Typography variant="h6" sx={{ flexGrow: 1 }}>Cash flow</Typography>
              <Button variant="outlined" onClick={() => setRange({ start: summary.start, end: summary.end })}>
                Last 12 months
              </Button>
              {["start", "end"].map(key => (
                <TextField key={key} label={key === "start" ? "From" : "To"} type="date" size="small"
                  value={range[key]} onChange={event => setRange({ ...range, [key]: event.target.value })}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: "0001-01-01", max: "9999-12-31" } }} />
              ))}
            </Stack>
            {!validRange ? <Alert severity="warning">Choose a start date on or before the end date.</Alert> :
              <ResponsiveContainer width="100%" height={310}>
              <BarChart
                data={chartData}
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
                  tickFormatter={value => value.length === 4 ? value : value.slice(0, 3) + " " + value.slice(-2)}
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
            </ResponsiveContainer>}
          </Paper>
        </Grid>
        {validRange && <Grid size={{ xs: 12, lg: 7 }} sx={{ minWidth: 0 }}>
          <Paper sx={{ p: 2.5, height: "100%" }}>
            <Typography variant="h6" mb={1}>Net cash flow</Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Income less expenses and settlements
            </Typography>
            <ResponsiveContainer width="100%" height={245}>
              <LineChart data={chartData} margin={{ left: 0, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} stroke="#e0e0e0" />
                <XAxis dataKey="name" minTickGap={16} tick={{ fontSize: 12 }} tickFormatter={value => value.length === 4 ? value : value.slice(0, 3) + " " + value.slice(-2)} />
                <YAxis width={54} tick={{ fontSize: 12 }} tickFormatter={val => val.toLocaleString(undefined, { notation: "compact" })} />
                <ReferenceLine y={0} stroke="#7b8d96" />
                <Tooltip content={<CustomTooltip />} />
                <Line type="linear" dataKey="Net" stroke="#375784" strokeWidth={3} dot={chartData.length < 18} />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>}
        {validRange && <Grid size={{ xs: 12, lg: 5 }} sx={{ minWidth: 0 }}>
          <Paper sx={{ p: 2.5, height: "100%" }}>
            <Typography variant="h6" mb={1}>Where you spent</Typography>
            <Typography variant="body2" color="text.secondary" mb={2}>Expenses by category in the chart range</Typography>
            <Stack spacing={2} sx={{ maxHeight: 245, overflowY: "auto" }}>
              {spending.length === 0 && <Typography color="text.secondary">No expenses in this range.</Typography>}
              {spending.map(({ name, amount }) => (
                <Box key={name}>
                  <Stack direction="row" gap={1} justifyContent="space-between" mb={0.5}>
                    <Typography variant="body2">{name}</Typography>
                    <Typography variant="body2" fontWeight={650}>{money(amount)}</Typography>
                  </Stack>
                  <Box sx={{ height: 8, borderRadius: 4, bgcolor: "#edf1f3" }}>
                    <Box sx={{ height: 8, borderRadius: 4, bgcolor: "#dd795f", width: Math.min(100, Math.max(0, 100 * amount / spending[0].amount)) + "%" }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>}
      </Grid>
    </Box>
  );
}
