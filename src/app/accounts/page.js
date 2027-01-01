"use client";
import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Grid, MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import { supabase } from "@/lib/supabase";
import { loadAccounts, recordMovement, saveAccount, transfer } from "@/lib/accounts.mjs";

export default function Accounts() {
  const [data, setData] = useState(null);
  const [drafts, setDrafts] = useState([]);
  const [history, setHistory] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const today = format(new Date(), "yyyy-MM-dd");
  const load = useCallback(async () => {
    try {
      setData(await loadAccounts(supabase, today));
    } catch (error) {
      setError(error.message);
    }
  }, [today]);
  useEffect(() => { load(); }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <CircularProgress aria-label="Loading accounts" />;
  const { preview, accounts } = data;
  const money = amount => (preview.symbol || "") + amount.toLocaleString(undefined, { minimumFractionDigits: 2 });
  const update = key => event => setDialog({ ...dialog, [key]: event.target.value, error: "" });
  const close = () => { if (!saving) setDialog(null); };
  const submit = async event => {
    event.preventDefault();
    setSaving(true);
    try {
      if (dialog.from) await transfer(supabase, dialog, accounts);
      else if (dialog.account) await recordMovement(supabase, dialog, accounts);
      else if (accounts) await saveAccount(supabase, dialog);
      else {
        const name = dialog.name.trim();
        const currency = dialog.currency.toUpperCase();
        if (drafts.some(item => item.name.toLowerCase() === name.toLowerCase() && item.currency === currency)) {
          throw new Error("This account already exists in your plan.");
        }
        setDrafts([...drafts, { name, currency, kind: dialog.kind, id: crypto.randomUUID() }]);
      }
      setDialog(null);
      setHistory(null);
      if (accounts) await load();
    } catch (error) {
      setDialog({ ...dialog, error: error.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
        <Typography variant="h4" component="h1">Accounts</Typography>
        <Button variant="contained" onClick={() => setDialog({ name: "", kind: "bank", currency: "" })}>
          {accounts ? "Add account" : "Plan account"}
        </Button>
      </Stack>
      {!accounts && <Alert severity="info">
        <Typography fontWeight={600}>Do I need separate accounts?</Typography>
        <Typography variant="body2" mt={0.5}>
          If you track one combined balance, you can keep using Overview and Transactions.
          Separate accounts help you see what is in the bank and what you hold in cash.
          Moving money between them leaves your total unchanged.
        </Typography>
        <Typography variant="body2" mt={1}>
          Plan account lets you try names, types and currencies. Drafts disappear when you leave.
          Review the comparison below before approving any move of historical transactions.
        </Typography>
      </Alert>}
      {accounts && <Stack gap={1}>
        <Alert severity="info">Account entries are separate from legacy transactions until migration. Record each payment only once.</Alert>
        <TextField label="Balances through" type="date" value={history?.date ?? today}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: today } }}
          onChange={async event => {
            const date = event.target.value;
            if (!date || date === today) return setHistory(null);
            const { data: balances, error } = await supabase.rpc("finance_balances_on", { as_of: date });
            if (error) setError(error.message);
            else setHistory({ date, balances });
          }} />
      </Stack>}
      <Grid container spacing={2}>
        {(history?.balances ?? accounts ?? drafts).map(account => (
          <Grid key={account.id} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="body2" color="text.secondary" textTransform="capitalize">{account.kind} · {account.currency}</Typography>
              <Typography variant="h6">{account.name}</Typography>
              {accounts ? <>
                <Typography variant="h5" my={1}>{account.currency} {Number(account.balance).toFixed(2)}</Typography>
                <Button disabled={Boolean(history)} onClick={() => setDialog({
                  account: account.id, kind: "income", amount: "", date: today, note: "", id: crypto.randomUUID(),
                })}>Add entry</Button>
                <Button disabled={Boolean(history) || !accounts.some(item => item.id !== account.id && item.currency === account.currency)}
                  onClick={() => setDialog({ from: account.id, to: "", amount: "", date: today, note: "", id: crypto.randomUUID() })}>
                  Transfer
                </Button>
              </> : <Button onClick={() => setDrafts(drafts.filter(item => item.id !== account.id))}>Remove draft</Button>}
            </Paper>
          </Grid>
        ))}
      </Grid>
      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h6">Ledger migration preview</Typography>
        <Typography variant="body2" color="text.secondary" my={1}>
          {preview.count} transactions reviewed · {preview.future} future entries excluded · Through {today}
        </Typography>
        {preview.error ? <Alert severity="warning">{preview.error}</Alert> : (
          <Grid container spacing={2} my={2}>
            {[
              ["Current balance", preview.balance],
              ["Dated transactions only", preview.net],
              ["Difference to review", preview.difference],
            ].map(([label, value]) => (
              <Grid key={label} size={{ xs: 12, sm: 4 }}>
                <Typography variant="body2" color="text.secondary">{label}</Typography>
                <Typography variant="h5">{money(value)}</Typography>
              </Grid>
            ))}
          </Grid>
        )}
        <Stack spacing={1}>
          <Typography>Profile checkpoint {money(Number(preview.checkpoint))} · {preview.cutoff ? new Date(preview.cutoff).toLocaleString() : "No saved date"}</Typography>
          <Typography variant="body2">
            {preview.exceptions.loans} loans need direction · {preview.exceptions.unknown} unknown types · {preview.exceptions.backdated} backdated entries · {preview.exceptions.invalid} invalid amounts
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Confirm the currency and account for each historical entry before migration. The difference is for review only. No opening amount has been assigned.
          </Typography>
        </Stack>
      </Paper>
      <Dialog open={Boolean(dialog)} onClose={close} fullWidth maxWidth="xs">
        {dialog && <form onSubmit={submit}>
          <DialogTitle>{dialog.from ? "Transfer between accounts" : dialog.account ? "Record account entry" : accounts ? "Add account" : "Plan account"}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} pt={1}>
              {dialog.from || dialog.account ? <>
                {dialog.account ? <>
                  <Typography>{accounts.find(item => item.id === dialog.account)?.name}</Typography>
                  <TextField label="Entry type" select value={dialog.kind} onChange={update("kind")}>
                    {Object.entries({ income: "Income", expense: "Expense", wife: "Wife", settlement: "Settlement", loan_in: "Loan received", loan_out: "Loan paid out" })
                      .map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
                  </TextField>
                </> : <>
                <Typography>From {accounts.find(item => item.id === dialog.from)?.name}</Typography>
                <TextField label="Destination" select required value={dialog.to} onChange={update("to")}>
                  {accounts.filter(item => item.id !== dialog.from && item.currency === accounts.find(a => a.id === dialog.from)?.currency)
                    .map(item => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
                </TextField>
                </>}
                <TextField label="Amount" required type="number" value={dialog.amount} onChange={update("amount")}
                  slotProps={{ htmlInput: { min: "0.01", step: "0.01" } }} />
                <TextField label="Date" required type="date" value={dialog.date} onChange={update("date")}
                  slotProps={{ htmlInput: { max: today }, inputLabel: { shrink: true } }} />
                <TextField label="Note" value={dialog.note} onChange={update("note")} />
              </> : <>
                <TextField label="Account name" required value={dialog.name} onChange={update("name")}
                  slotProps={{ htmlInput: { maxLength: 80 } }} />
                <TextField label="Type" select value={dialog.kind} onChange={update("kind")}>
                  <MenuItem value="bank">Bank</MenuItem>
                  <MenuItem value="savings">Savings</MenuItem>
                  <MenuItem value="cash">Cash</MenuItem>
                </TextField>
                <TextField label="Currency code" required value={dialog.currency} onChange={update("currency")}
                  helperText="Three letters, such as GBP, USD or NPR" slotProps={{ htmlInput: { pattern: "[A-Za-z]{3}" } }} />
              </>}
              {dialog.error && <Alert severity="error">{dialog.error}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={saving} onClick={close}>Cancel</Button>
            <Button disabled={saving || (!dialog.from && !dialog.account && !dialog.name.trim())} type="submit" variant="contained">
              {dialog.from ? "Confirm transfer" : accounts ? "Save" : "Add draft"}
            </Button>
          </DialogActions>
        </form>}
      </Dialog>
    </Stack>
  );
}
