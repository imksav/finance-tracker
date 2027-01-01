"use client";
import { useState } from "react";
import { Alert, Button, Stack, TextField } from "@mui/material";
import { supabase } from "@/lib/supabase";

export default function PasswordForm({ onSuccess }) {
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = fields.get("password");
    if (password !== fields.get("confirm")) {
      setMessage({ severity: "error", text: "Passwords do not match." });
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      form.reset();
      setMessage({ severity: "success", text: "Password updated." });
      onSuccess?.();
    } catch (error) {
      setMessage({ severity: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack component="form" onSubmit={submit} spacing={2}>
      {message && <Alert severity={message.severity}>{message.text}</Alert>}
      <TextField name="password" label="New password" type="password" required
        autoComplete="new-password" disabled={saving} slotProps={{ htmlInput: { minLength: 6 } }} />
      <TextField name="confirm" label="Confirm password" type="password" required
        autoComplete="new-password" disabled={saving} />
      <Button type="submit" variant="contained" disabled={saving}>Update password</Button>
    </Stack>
  );
}
