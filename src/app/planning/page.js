"use client";
import { useEffect, useState } from "react";
import { format, parseISO, differenceInCalendarDays } from "date-fns";
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Grid, IconButton, LinearProgress, MenuItem, Paper, Stack, TextField, Typography,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from "@mui/material";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { supabase } from "@/lib/supabase";
import { useCurrency } from "@/lib/CurrencyContext";
import { readCategories } from "@/lib/categories.mjs";
import { cents, readTransactions } from "@/lib/finance.mjs";
import { planPeriod, planProgress, frequencies, occurrences } from "@/lib/planning.mjs";

const durations = [["week", "Week"], ["1", "Month"], ["6", "6 months"], ["12", "12 months"]];

export default function Planning() {
  const { currency } = useCurrency();
  const [data, setData] = useState(null);
  const [duration, setDuration] = useState("1");
  const [offset, setOffset] = useState(0);
  const [custom, setCustom] = useState(null);
  const [plans, setPlans] = useState({});
  const [edit, setEdit] = useState(null);
  const [error, setError] = useState("");
  const today = new Date();
  const period = custom ?? planPeriod(today, duration, offset);
  const valid = period.start && period.end && period.start <= period.end &&
    differenceInCalendarDays(parseISO(period.end), parseISO(period.start)) <= 36600;
  const key = custom ? "custom/" + period.start + "/" + period.end : duration + "/" + period.start;
  const limits = plans[key] ?? [];
  const money = value => currency + value.toLocaleString(undefined, { minimumFractionDigits: 2 });

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) throw error || new Error("Please sign in again.");
      const storage = "finance-plans:" + user.id;
      const [categories, rows] = await Promise.all([
        readCategories(supabase, user.id),
        readTransactions(supabase, "date, amount, category2_id, category1:categories!category1_id(name)"),
      ]);
      if (!active) return;
      setPlans(JSON.parse(localStorage.getItem(storage) || "{}"));
      setData({ categories: categories.filter(item => item.type === "c2"), rows, storage });
    }
    load().catch(error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, []);

  if (!data) return error ? <Alert severity="error">{error}</Alert> : <CircularProgress aria-label="Loading plans" />;
  const todayKey = format(today, "yyyy-MM-dd");
  const progress = valid ? planProgress(data.rows, limits, period, todayKey) : null;
  const schedule = edit && !edit.remove ? occurrences(edit, period, todayKey) : null;
  const savedRanges = Object.keys(plans).filter(key => key.startsWith("custom/") && plans[key].length).sort().reverse();
  const available = data.categories.filter(item => !limits.some(limit => limit.id === String(item.id)));
  const save = event => {
    event.preventDefault();
    try {
      const current = JSON.parse(localStorage.getItem(data.storage) || "{}");
      const items = (current[key] ?? []).filter(item => item.id !== (edit.originalId ?? edit.id));
      if (!edit.remove) {
        const limit = cents(edit.amount);
        if (limit <= 0) throw new Error("Enter a positive limit.");
        if (!Number.isSafeInteger(schedule.count) || schedule.count <= 0 || !Number.isSafeInteger(schedule.count * limit)) {
          throw new Error("Check the payment schedule and amount.");
        }
        items.push({ id: edit.id, limit, tag: edit.tag.trim(), frequency: edit.frequency,
          first: edit.first, count: schedule.count });
      }
      const updated = { ...current, [key]: items };
      localStorage.setItem(data.storage, JSON.stringify(updated));
      setPlans(updated);
      setEdit(null);
      setError("");
    } catch (error) {
      setError(error.message);
    }
  };
  return (
    <Stack spacing={2.5}>
      <Typography variant="h4" component="h1">Planning</Typography>
      <Paper sx={{ p: 2.5 }}>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {durations.map(([value, label]) => (
            <Button key={value} variant={!custom && duration === value ? "contained" : "outlined"}
              aria-pressed={!custom && duration === value} onClick={() => { setCustom(null); setDuration(value); setOffset(0); }}>
              {label}
            </Button>
          ))}
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} mt={2} alignItems={{ sm: "center" }}>
          {!custom && <IconButton aria-label="Previous plan" onClick={() => setOffset(offset + 1)}><ChevronLeft /></IconButton>}
          {["start", "end"].map(field => (
            <TextField key={field} type="date" size="small" fullWidth label={field === "start" ? "From" : "To"}
              value={period[field]} onChange={event => setCustom({ ...period, [field]: event.target.value })}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: "0001-01-01", max: "9999-12-31" } }} />
          ))}
          {!custom && <IconButton aria-label="Next plan" onClick={() => setOffset(offset - 1)}><ChevronRight /></IconButton>}
        </Stack>
        {savedRanges.length > 0 && <TextField select label="Saved custom ranges" size="small" fullWidth sx={{ mt: 2 }}
          value={savedRanges.includes(key) ? key : ""} onChange={event => {
            const [, start, end] = event.target.value.split("/");
            setCustom({ start, end });
          }}>
          {savedRanges.map(value => <MenuItem key={value} value={value}>{value.slice(7).replace("/", " – ")}</MenuItem>)}
        </TextField>}
        <Typography variant="body2" color="text.secondary" mt={1.5}>
          Each date range has its own plan. Changing dates opens a different plan. Plans are saved in this browser.
        </Typography>
      </Paper>
      {!valid ? <Alert severity="warning">Choose a valid date range of up to 100 years.</Alert> : <>
      <Grid container spacing={2}>
        {[
          ["Planned", progress.budget], ["Spent", progress.spent],
          [!limits.length ? "Remaining" : progress.remaining < 0 ? "Over budget" : "Remaining", Math.abs(progress.remaining)],
          ["Outside plan", progress.unplanned],
        ].map(([label, value]) => (
          <Grid key={label} size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
              <Typography variant="h5" color={label === "Over budget" ? "error" : "text.primary"}>
                {!limits.length && !["Spent", "Outside plan"].includes(label) ? "Not set" : money(value)}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
      {limits.length > 0 && <Paper sx={{ p: 2.5 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={1}>
          <Typography fontWeight={600}>
            {progress.daysLeft ? money(progress.dailyAllowance) + " per day after monthly costs" : "Period ended"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {progress.daysLeft} days left · {money(progress.reserved)} reserved for monthly costs
          </Typography>
        </Stack>
        <LinearProgress variant="determinate" aria-label="Total budget used" sx={{ mt: 1.5, height: 8, borderRadius: 4 }}
          value={Math.min(100, Math.max(0, progress.spent / progress.budget * 100))}
          color={progress.remaining < 0 ? "error" : "primary"} />
        <Typography variant="caption" color="text.secondary">
          The daily estimate sets aside unused monthly limits, then divides the rest by days left, including today.
        </Typography>
      </Paper>}
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Typography variant="h6">Spending plan</Typography>
        <Button variant="contained" disabled={!available.length}
          onClick={() => setEdit({ id: String(available[0].id), tag: "", amount: "", frequency: "period", first: period.start, count: 1, adding: true })}>Add limit</Button>
      </Stack>
      {!available.length && <Button href="/admin">Manage categories</Button>}
      <TableContainer component={Paper} tabIndex={0} aria-label="Scroll to see all spending columns">
        <Table aria-label="Planned spending by category" size="small" sx={{
          minWidth: 820,
          "& th:first-of-type": { position: "sticky", left: 0, bgcolor: "background.paper", zIndex: 1 },
          "& thead th:first-of-type": { bgcolor: "#eef5f4" },
        }}>
          <TableHead sx={{ bgcolor: "#eef5f4" }}>
            <TableRow>
              <TableCell>Category</TableCell>
              <TableCell>Frequency</TableCell>
              <TableCell align="right">Rate × count</TableCell>
              <TableCell align="right">Planned</TableCell>
              <TableCell align="right">Spent</TableCell>
              <TableCell align="right">Remaining</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!limits.length && <TableRow><TableCell colSpan={7} sx={{ py: 3 }}>
              Add a limit for rent, groceries, transport or another category.
            </TableCell></TableRow>}
            {progress.items.map(item => (
              <TableRow key={item.id} hover>
                <TableCell component="th" scope="row" sx={{ minWidth: 140, maxWidth: 220 }}>
                  <Typography fontWeight={650} variant="body2">{data.categories.find(c => String(c.id) === item.id)?.name ?? "Removed category"}</Typography>
                  {item.tag && <Typography variant="caption" color="text.secondary">{item.tag}</Typography>}
                </TableCell>
                <TableCell>
                  {frequencies.find(([key]) => key === (item.frequency ?? "period"))?.[1]}
                  {item.next && <Typography display="block" variant="caption" color="text.secondary">
                    Next {format(parseISO(item.next), "d MMM")}
                  </Typography>}
                </TableCell>
                <TableCell align="right">{money(item.limit / 100)} × {item.count}</TableCell>
                <TableCell align="right">{money(item.planned)}</TableCell>
                <TableCell align="right">
                  {money(item.spent)}
                  <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, item.spent * 100 / item.planned))}
                    aria-label="Budget used" color={item.remaining < 0 ? "error" : "primary"} sx={{ height: 5, borderRadius: 4, mt: 0.5 }} />
                </TableCell>
                <TableCell align="right" sx={{ color: item.remaining < 0 ? "error.main" : "primary.main", fontWeight: 650 }}>
                  {money(Math.abs(item.remaining))}{item.remaining < 0 ? " over" : ""}
                </TableCell>
                <TableCell align="right">
                  <Button aria-label={"Edit " + (data.categories.find(c => String(c.id) === item.id)?.name ?? "limit")} onClick={() => setEdit({ ...item, originalId: item.id, frequency: item.frequency ?? "period",
                    first: item.first ?? period.start, amount: String(item.limit / 100) })}>Edit</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="body2" color="text.secondary">Spent includes Expense and Wife entries through today. Each category has one limit per plan.</Typography>
      </>}
      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} fullWidth maxWidth="xs">
        {edit && <form onSubmit={save}>
          <DialogTitle>{edit.remove ? "Remove this limit?" : edit.adding ? "Add category limit" : "Edit limit"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} pt={1}>
              {edit.remove ? <Typography>Only the limit will be removed. Your transactions stay in place.</Typography> : <>
                <TextField select label="Category" value={edit.id} onChange={event => setEdit({ ...edit, id: event.target.value })}>
                  {data.categories.filter(item => String(item.id) === edit.originalId || available.includes(item)).map(item => <MenuItem key={item.id} value={String(item.id)}>{item.name}</MenuItem>)}
                </TextField>
                <TextField select label="Frequency" value={edit.frequency} onChange={event => setEdit({ ...edit, frequency: event.target.value, count: 1 })}>
                  {frequencies.map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
                </TextField>
                {edit.frequency === "occasional" ? <TextField label="Expected payments" required type="number"
                  value={edit.count} onChange={event => setEdit({ ...edit, count: Number(event.target.value) })}
                  slotProps={{ htmlInput: { min: 1, step: 1, max: 100000 } }} /> :
                  edit.frequency !== "period" && <TextField label="First payment" required type="date" value={edit.first}
                    onChange={event => setEdit({ ...edit, first: event.target.value })}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: period.start, max: period.end } }} />}
                <TextField label={(edit.frequency === "period" ? "Spending limit" : "Amount per payment") + " (" + currency + ")"} required type="number" value={edit.amount}
                  slotProps={{ htmlInput: { min: "0.01", step: "0.01" } }}
                  onChange={event => setEdit({ ...edit, amount: event.target.value })} />
                <Typography variant="body2" fontWeight={600}>{schedule.count} planned payments · {money(Number(edit.amount) * schedule.count)}</Typography>
                <TextField label="Tag (optional)" value={edit.tag} onChange={event => setEdit({ ...edit, tag: event.target.value })}
                  slotProps={{ htmlInput: { maxLength: 50 } }} />
              </>}
              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            {!edit.adding && !edit.remove && <Button color="error" onClick={() => setEdit({ ...edit, remove: true })}>Remove</Button>}
            <Button onClick={() => { setEdit(null); setError(""); }}>Cancel</Button>
            <Button type="submit" variant="contained" color={edit.remove ? "error" : "primary"}>{edit.remove ? "Remove" : "Save"}</Button>
          </DialogActions>
        </form>}
      </Dialog>
    </Stack>
  );
}
