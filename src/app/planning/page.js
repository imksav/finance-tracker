"use client";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Grid, IconButton, LinearProgress, MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { supabase } from "@/lib/supabase";
import { useCurrency } from "@/lib/CurrencyContext";
import { readCategories } from "@/lib/categories.mjs";
import { cents, readTransactions } from "@/lib/finance.mjs";
import { planPeriod, planProgress } from "@/lib/planning.mjs";

const durations = [["week", "Week"], ["1", "Month"], ["6", "6 months"], ["12", "12 months"]];

export default function Planning() {
  const { currency } = useCurrency();
  const [data, setData] = useState(null);
  const [duration, setDuration] = useState("1");
  const [offset, setOffset] = useState(0);
  const [plans, setPlans] = useState({});
  const [edit, setEdit] = useState(null);
  const [error, setError] = useState("");
  const today = new Date();
  const period = planPeriod(today, duration, offset);
  const key = duration + "/" + period.start;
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
  const progress = planProgress(data.rows, limits, period, format(today, "yyyy-MM-dd"));
  const available = data.categories.filter(item => !limits.some(limit => limit.id === String(item.id)));
  const save = event => {
    event.preventDefault();
    try {
      const current = JSON.parse(localStorage.getItem(data.storage) || "{}");
      const items = (current[key] ?? []).filter(item => item.id !== edit.id);
      if (!edit.remove) {
        const limit = cents(edit.amount);
        if (limit <= 0) throw new Error("Enter a positive limit.");
        items.push({ id: edit.id, limit, tag: edit.tag.trim() });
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
            <Button key={value} variant={duration === value ? "contained" : "outlined"}
              aria-pressed={duration === value} onClick={() => { setDuration(value); setOffset(0); }}>
              {label}
            </Button>
          ))}
        </Stack>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mt={2}>
          <IconButton aria-label="Previous plan" onClick={() => setOffset(offset + 1)}><ChevronLeft /></IconButton>
          <Typography textAlign="center" fontWeight={650}>
            {format(parseISO(period.start), "d MMM yyyy")} – {format(parseISO(period.end), "d MMM yyyy")}
          </Typography>
          <IconButton aria-label="Next plan" onClick={() => setOffset(offset - 1)}><ChevronRight /></IconButton>
        </Stack>
        <Typography variant="body2" color="text.secondary" mt={1}>
          {duration === "week" ? "Weeks start on Monday." : "Use the arrows to choose the starting month."} Each period has its own budget. Plans are saved in this browser for your account.
        </Typography>
      </Paper>
      <Grid container spacing={2}>
        {[
          ["Planned", progress.budget], ["Spent", progress.spent],
          [!limits.length ? "Remaining" : progress.remaining < 0 ? "Over budget" : "Remaining", Math.abs(progress.remaining)],
        ].map(([label, value]) => (
          <Grid key={label} size={{ xs: 12, sm: 4 }}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
              <Typography variant="h5" color={label === "Over budget" ? "error" : "text.primary"}>
                {!limits.length && label !== "Spent" ? "Not set" : money(value)}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Typography variant="h6">Category limits</Typography>
        <Button variant="contained" disabled={!available.length}
          onClick={() => setEdit({ id: String(available[0].id), tag: "", amount: "", adding: true })}>Add limit</Button>
      </Stack>
      {!limits.length && <Typography color="text.secondary">Set a spending limit for each category you want to plan.</Typography>}
      {!available.length && <Button href="/admin">Manage categories</Button>}
      {progress.items.map(item => (
        <Paper key={item.id} sx={{ p: 2.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
            <Box>
              <Typography fontWeight={650}>{data.categories.find(c => String(c.id) === item.id)?.name ?? "Removed category"}</Typography>
              {item.tag && <Typography variant="body2" color="text.secondary">{item.tag}</Typography>}
            </Box>
            <Button onClick={() => setEdit({ ...item, amount: String(item.limit / 100) })}>Edit</Button>
          </Stack>
          <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, item.spent * 10000 / item.limit))}
            aria-label="Budget used" color={item.remaining < 0 ? "error" : "primary"} sx={{ height: 8, borderRadius: 4, my: 1.5 }} />
          <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="space-between">
            <Typography variant="body2">{money(item.spent)} of {money(item.limit / 100)}</Typography>
            <Typography variant="body2" color={item.remaining < 0 ? "error" : "text.secondary"}>
              {money(Math.abs(item.remaining))} {item.remaining < 0 ? "over" : "left"}
            </Typography>
          </Stack>
        </Paper>
      ))}
      <Typography variant="body2" color="text.secondary">Spent includes all Expense and Wife entries through today, including categories without a limit.</Typography>
      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} fullWidth maxWidth="xs">
        {edit && <form onSubmit={save}>
          <DialogTitle>{edit.remove ? "Remove this limit?" : edit.adding ? "Add category limit" : "Edit limit"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} pt={1}>
              {edit.remove ? <Typography>Only the limit will be removed. Your transactions stay in place.</Typography> : <>
                {edit.adding && <TextField select label="Category" value={edit.id} onChange={event => setEdit({ ...edit, id: event.target.value })}>
                  {available.map(item => <MenuItem key={item.id} value={String(item.id)}>{item.name}</MenuItem>)}
                </TextField>}
                <TextField label={"Spending limit (" + currency + ")"} required type="number" value={edit.amount}
                  slotProps={{ htmlInput: { min: "0.01", step: "0.01" } }}
                  onChange={event => setEdit({ ...edit, amount: event.target.value })} />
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
