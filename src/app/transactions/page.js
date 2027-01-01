"use client";
import { readCategories } from "@/lib/categories.mjs";
import { previewImport } from "@/lib/import.mjs";
import { readTransactions } from "@/lib/finance.mjs";
import { useState, useEffect, useCallback, useRef } from "react"; // Added useRef
import { supabase } from "@/lib/supabase";
import { useCurrency } from "@/lib/CurrencyContext";
import {
  Box,
  Button,
  TextField,
  MenuItem,
  Typography,
  Paper,
  IconButton,
  Chip,
  Stack,
  Card,
  CardContent,
  Divider,
  InputAdornment,
  Pagination,
  CircularProgress,
  Container,
  Alert,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import FavoriteIcon from "@mui/icons-material/Favorite"; // You can also use Face3Icon if you prefer an avatar
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import FlightIcon from "@mui/icons-material/Flight";
import * as XLSX from "xlsx";
import { exportRows } from "@/lib/exports.mjs";
import { format, parseISO } from "date-fns";

export default function Transactions() {
  const { currency } = useCurrency();
  const fileInputRef = useRef(null); // Reference for hidden file input

  const [transactions, setTransactions] = useState([]);
  const [cats1, setCats1] = useState([]); // Types (Income/Expense)
  const [cats2, setCats2] = useState([]); // Categories (Rent/Food)
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [importMsg, setImportMsg] = useState(null); // Feedback for import

  // Form State
  const [form, setForm] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    amount: "",
    note: "",
    c1: "",
    c2: "",
  });

  const fetchData = useCallback(async () => {
    setFetching(true);
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) throw error || new Error("Please sign in again.");
      const categories = await readCategories(supabase, user.id);
      setCats1(categories.filter(c => c.type === "c1"));
      setCats2(categories.filter(c => c.type === "c2"));
      const rows = await readTransactions(supabase,
        "date, amount, note, created_at, category1_id, category2_id, category1:categories!category1_id(name), category2:categories!category2_id(name)");
      setTransactions(rows);
      setPage(1);
    } catch (error) {
      setCats1([]);
      setCats2([]);
      setTransactions([]);
      setImportMsg({ type: "error", text: error.message });
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || !form.c1 || !form.c2)
      return alert("Please fill all required fields");
    setLoading(true);

    const { error } = await supabase.from("transactions").insert({
      date: form.date,
      amount: form.amount,
      note: form.note,
      category1_id: form.c1,
      category2_id: form.c2,
    });

    if (error) {
      alert(error.message);
    } else {
      setForm({ ...form, amount: "", note: "" });
      fetchData();
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this transaction?")) return;
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) return setImportMsg({ type: "error", text: error.message });
    fetchData();
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(exportRows(transactions));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, "finance_data.xlsx");
  };

  const handleFileChange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = "";
    setLoading(true);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { raw: false, dateNF: "yyyy-mm-dd" });
      if (!rows.length) throw new Error("The worksheet is empty.");
      const current = await readTransactions(supabase, "date, amount, note, category1_id, category2_id");
      setPreview(previewImport(rows, cats1, cats2, current));
    } catch (error) {
      setImportMsg({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const ready = preview.filter(item => item.row);
  const confirmImport = async () => {
    setLoading(true);
    try {
      const current = await readTransactions(supabase, "date, amount, note, category1_id, category2_id");
      const checked = previewImport(ready.map(item => item.fields), cats1, cats2, current);
      if (checked.some(item => item.issue)) {
        setPreview(previewImport(preview.map(item => item.fields), cats1, cats2, current));
        return;
      }
      const { error } = await supabase.from("transactions").insert(ready.map(item => item.row));
      if (error) throw error;
      setPreview([]);
      setImportMsg({ type: "success", text: `Imported ${ready.length} transactions.` });
      await fetchData();
    } catch (error) {
      setPreview([]);
      setImportMsg({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const getTypeStyles = (typeName) => {
    if (typeName === "Income")
      return { color: "success.main", icon: <TrendingUpIcon />, bg: "#e8f5e9" };
    if (typeName === "Expense")
      return { color: "error.main", icon: <TrendingDownIcon />, bg: "#ffebee" };
    // Settlement gets a specific Look (Teal/Blue)
    if (typeName === "Settlement")
      return {
        color: "#00695c",
        icon: <FlightIcon sx={{ transform: "rotate(45deg)" }} />,
        bg: "#e0f2f1",
      };
    if (typeName === "Loan")
      return {
        color: "warning.main",
        icon: <AttachMoneyIcon />,
        bg: "#fff3e0",
      };
    if (typeName === "Wife")
      return { color: "#e91e63", icon: <FavoriteIcon />, bg: "#fce4ec" };

    return {
      color: "text.secondary",
      icon: <AttachMoneyIcon />,
      bg: "#f5f5f5",
    };
  };

  const matches = transactions.filter(row => [row.date, row.note, row.amount, row.category1?.name, row.category2?.name].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const pageSize = 20;
  return (
    <Container maxWidth="lg" disableGutters>
      <Box>
        {/* Header Section */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          gap={2}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          mb={3}
        >
          <Typography variant="h4" component="h1">
            Transactions
          </Typography>
          <Stack direction="row" spacing={1}>
            {/* Hidden Input */}
            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            {/* Import Button */}
            <Button
              variant="outlined"
              startIcon={<UploadFileIcon />}
              disabled={loading || fetching || !cats1.length || !cats2.length}
              onClick={() => fileInputRef.current.click()}
              size="small"
            >
              Import
            </Button>
            {/* Export Button */}
            <Button
              variant="outlined"
              startIcon={<FileDownloadIcon />}
              disabled={fetching || !transactions.length}
              onClick={exportToExcel}
              size="small"
            >
              Export
            </Button>
          </Stack>
        </Stack>

        <Dialog open={preview.length > 0} onClose={() => !loading && setPreview([])} fullWidth>
          <DialogTitle>Review import</DialogTitle>
          <DialogContent dividers>
            <Typography gutterBottom>{ready.length} ready, {preview.length - ready.length} skipped</Typography>
            {preview.map(({ line, fields, issue }) => (
              <Box key={line} sx={{ py: 1, overflowWrap: "any" }}>
                <Typography>Row {line} · {fields.date} · {fields.type} · {fields.category} · {fields.amount}</Typography>
                {fields.note && <Typography variant="body2">{fields.note}</Typography>}
                {issue && <Typography color="error">{issue}</Typography>}
              </Box>
            ))}
          </DialogContent>
          <DialogActions>
            <Button disabled={loading} onClick={() => setPreview([])}>Cancel</Button>
            <Button disabled={loading || !ready.length} onClick={confirmImport}>Import {ready.length} rows</Button>
          </DialogActions>
        </Dialog>
        {importMsg && (
          <Alert
            severity={importMsg.type}
            onClose={() => setImportMsg(null)}
            sx={{ mb: 2 }}
          >
            {importMsg.text}
          </Alert>
        )}

        {/* Add Form */}
        <Paper elevation={3} sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3 }}>
          <Typography
            variant="subtitle1"
            fontWeight="bold"
            mb={2}
            display="flex"
            alignItems="center"
            gap={1}
          >
            <AddCircleIcon color="primary" /> New Entry
          </Typography>
          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Amount"
                  type="number"
                  slotProps={{ htmlInput: { step: "0.01", min: "0.01" } }}
                  fullWidth
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        {currency}
                      </InputAdornment>
                    ),
                  }}
                />
                <TextField
                  type="date"
                  label="Date"
                  slotProps={{ inputLabel: { shrink: true } }}
                  fullWidth
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  select
                  label="Type"
                  fullWidth
                  required
                  value={form.c1}
                  onChange={(e) => setForm({ ...form, c1: e.target.value })}
                >
                  {cats1.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  label="Category"
                  fullWidth
                  required
                  value={form.c2}
                  onChange={(e) => setForm({ ...form, c2: e.target.value })}
                >
                  {cats2.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="Note"
                  fullWidth
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="What was this for?"
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading}
                  sx={{ minWidth: 120, height: 56 }}
                >
                  {loading ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    "Save"
                  )}
                </Button>
              </Stack>
            </Stack>
          </form>
        </Paper>

        {/* Transaction List */}
        <Typography variant="h6" sx={{ mb: 2, opacity: 0.8 }}>
          History
        </Typography>

        <TextField fullWidth size="small" label="Search transactions" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} sx={{ mb: 2 }} />
        {fetching ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
          <Stack spacing={2} sx={{ pb: 10 }}>

            {matches.slice((page - 1) * pageSize, page * pageSize).map((t) => {
              const styles = getTypeStyles(t.category1?.name);
              return (
                <Card
                  key={t.id}
                  elevation={1}
                  sx={{
                    borderRadius: 3,
                    borderLeft: `6px solid`,
                    borderLeftColor: styles.color,
                    transition: "0.2s",
                    "&:hover": { transform: "translateY(-2px)", boxShadow: 3 },
                  }}
                >
                  <CardContent
                    sx={{
                      p: "16px !important",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap", gap: 1,
                    }}
                  >
                    <Box display="flex" alignItems="center" gap={2} minWidth={0}>
                      <Box
                        sx={{
                          bgcolor: styles.bg,
                          p: 1.5,
                          borderRadius: "50%",
                          display: "flex",
                          color: styles.color,
                        }}
                      >
                        {styles.icon}
                      </Box>
                      <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {t.category2?.name || "Uncategorized"}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {t.note || t.category1?.name}
                        </Typography>
                        <Typography variant="caption" color="text.disabled">
                          {format(parseISO(t.date), "MMM dd, yyyy")}
                        </Typography>
                      </Box>
                    </Box>
                    <Box display="flex" alignItems="center" gap={1} ml="auto">
                      <Box textAlign="right">
                        <Typography
                          variant="h6"
                          fontWeight="bold"
                          sx={{ color: styles.color }}
                        >
                          {t.category1?.name === "Income"
                            ? "+"
                            : ["Expense", "Wife", "Settlement"].includes(t.category1?.name)
                              ? "-"
                              : ""}
                          {currency}
                          {t.amount}
                        </Typography>
                      </Box>
                      <IconButton
                        aria-label="Delete transaction"
                        onClick={() => handleDelete(t.id)}
                        size="small"
                        sx={{
                          opacity: 0.5,
                          "&:hover": { opacity: 1, color: "error.main" },
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              );
            })}
            {matches.length > pageSize && <Pagination count={Math.ceil(matches.length / pageSize)} page={page} onChange={(_, value) => setPage(value)} siblingCount={0} color="primary" />}
            {matches.length === 0 && (
              <Box textAlign="center" py={5} color="text.secondary">
                <Typography>No transactions found.</Typography>
              </Box>
            )}
          </Stack>
        )}
      </Box>
    </Container>
  );
}
