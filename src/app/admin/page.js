"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { readTransactions } from "@/lib/finance.mjs";
import { readCategories, canEditCategory } from "@/lib/categories.mjs";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, IconButton, MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import AddRounded from "@mui/icons-material/AddRounded";

const types = { c1: "Transaction type", c2: "Category" };

export default function Categories() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) throw error || new Error("Please sign in again.");
      const [categories, rows] = await Promise.all([
        readCategories(supabase, user.id),
        readTransactions(supabase, "category1_id, category2_id"),
      ]);
      const counts = {};
      for (const row of rows) {
        for (const id of [row.category1_id, row.category2_id]) {
          counts[id] = (counts[id] || 0) + 1;
        }
      }
      setData({ categories, counts, userId: user.id });
    } catch (error) {
      setData(null);
      setMessage({ severity: "error", text: error.message });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async event => {
    event.preventDefault();
    const { id, type, remove } = dialog;
    const name = dialog.name.trim();
    if (!remove && data.categories.some(c => c.id !== id && c.type === type &&
      c.name.trim().toLowerCase() === name.toLowerCase())) {
      setDialog({ ...dialog, error: "This name is already in use." });
      return;
    }
    setSaving(true);
    try {
      let request = supabase.from("categories");
      if (id != null) {
        if (!canEditCategory(dialog, data.userId, data.counts)) throw new Error("This entry is protected.");
        request = (remove ? request.delete() : request.update({ name }))
          .eq("id", id).eq("user_id", data.userId);
      } else {
        request = request.insert({ name, type, user_id: data.userId });
      }
      const { error } = await request.select("id").single();
      if (error) throw error;
      setDialog(null);
      setMessage({ severity: "success", text: remove ? "Removed." : "Saved." });
      setSearch("");
      setFilter("all");
      await load();
    } catch (error) {
      setDialog({ ...dialog, error: error.code === "23505" ? "This name is already in use." : error.message });
    } finally {
      setSaving(false);
    }
  };

  const visible = data?.categories.filter(c =>
    (filter === "all" || c.type === filter) && c.name.toLowerCase().includes(search.trim().toLowerCase())
  ) ?? [];
  return (
    <Stack spacing={2.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
        <Typography component="h1" variant="h4">Categories</Typography>
        <Button variant="contained" startIcon={<AddRounded />} disabled={!data || saving}
          onClick={() => setDialog({ name: "", type: filter === "c1" ? "c1" : "c2" })}>Add</Button>
      </Stack>
      {message && <Alert severity={message.severity} onClose={data ? () => setMessage(null) : undefined}>{message.text}</Alert>}
      {data ? (
        <Paper sx={{ overflow: "hidden" }}>
          <Stack direction={{ xs: "column", sm: "row" }} gap={2} p={2}>
            <TextField size="small" fullWidth label="Search categories" value={search}
              onChange={e => setSearch(e.target.value)} />
            <TextField size="small" select label="Show" value={filter} onChange={e => setFilter(e.target.value)}
              sx={{ minWidth: 200 }}>
              <MenuItem value="all">All entries</MenuItem>
              <MenuItem value="c1">Transaction types</MenuItem>
              <MenuItem value="c2">Categories</MenuItem>
            </TextField>
          </Stack>
          <Typography variant="body2" color="text.secondary" px={2} pb={2}>
            Shared entries and entries used in transactions are protected.
          </Typography>
          {!visible.length && <Typography p={3} textAlign="center">No matching entries.</Typography>}
          {visible.map(c => {
            const count = data.counts[c.id] || 0;
            return (
              <Stack key={c.id} direction="row" alignItems="center" gap={1}
                sx={{ borderTop: "1px solid", borderColor: "divider", p: 2 }}>
                <Box flex={1} minWidth={0}>
                  <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
                    <Typography fontWeight={650}>{c.name}</Typography>
                    {c.user_id === null && <Chip size="small" label="Shared" />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {types[c.type]} · {count} {count === 1 ? "transaction" : "transactions"}
                  </Typography>
                </Box>
                {canEditCategory(c, data.userId, data.counts) && <>
                  <IconButton aria-label={"Rename " + c.name} onClick={() => setDialog(c)}><EditOutlined /></IconButton>
                  <IconButton aria-label={"Delete " + c.name} onClick={() => setDialog({ ...c, remove: true })}><DeleteOutline /></IconButton>
                </>}
              </Stack>
            );
          })}
        </Paper>
      ) : message ? <Button onClick={load}>Retry</Button> : <CircularProgress aria-label="Loading categories" />}
      <Dialog open={Boolean(dialog)} onClose={() => !saving && setDialog(null)} fullWidth maxWidth="xs">
        {dialog && <form onSubmit={save}>
          <DialogTitle>{dialog.remove ? "Delete entry" : dialog.id != null ? "Rename entry" : "Add entry"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} pt={1}>
              {dialog.remove ? <Typography>Delete “{dialog.name}”?</Typography> : <>
                <TextField select label="Kind" value={dialog.type} disabled={dialog.id != null || saving}
                  onChange={e => setDialog({ ...dialog, type: e.target.value, error: "" })}>
                  {Object.entries(types).map(([id, label]) => <MenuItem key={id} value={id}>{label}</MenuItem>)}
                </TextField>
                <TextField label="Name" required autoFocus disabled={saving} value={dialog.name}
                  onChange={e => setDialog({ ...dialog, name: e.target.value, error: "" })} />
              </>}
              {dialog.error && <Alert severity="error">{dialog.error}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={saving} onClick={() => setDialog(null)}>Cancel</Button>
            <Button type="submit" variant="contained" color={dialog.remove ? "error" : "primary"}
              disabled={saving || !dialog.name.trim()}>{dialog.remove ? "Delete" : "Save"}</Button>
          </DialogActions>
        </form>}
      </Dialog>
    </Stack>
  );
}
