"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { Alert, Button, Divider, Stack, TextField } from "@mui/material";
import Google from "@mui/icons-material/Google";
import { authMessage } from "@/lib/authMessages.mjs";
import { googleEnabled, supabase } from "@/lib/supabase";
import AuthShell from "../AuthShell";
import styles from "../AuthShell.module.css";

const screens = {
  "/login": ["sign_in", "Welcome back", "Sign in to see your balances and plans."],
  "/signup": ["sign_up", "Create your account", "Start tracking your income and everyday spending."],
  "/recover": ["forgotten_password", "Reset your password", "Enter your email address to receive a password reset link."],
};

export default function Login() {
  const router = useRouter();
  const [view, title, description] = screens[usePathname()] ?? screens["/login"];
  const [expired, setExpired] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [googleStatus, setGoogleStatus] = useState("checking");
  const signup = view === "sign_up";

  useEffect(() => {
    if (view === "forgotten_password") return;
    const controller = new AbortController();
    googleEnabled(controller.signal)
      .then(enabled => setGoogleStatus(enabled ? "enabled" : "disabled"))
      .catch(() => {
        if (!controller.signal.aborted) setGoogleStatus("unavailable");
      });
    return () => controller.abort();
  }, [view]);

  async function authenticate(event, google = false) {
    event.preventDefault();
    const redirectTo = window.location.origin + "/login";
    setBusy(true);
    setNotice(null);
    try {
      if (google) {
        if (!await googleEnabled()) {
          setGoogleStatus("disabled");
          return;
        }
        const result = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
        setNotice(authMessage("google", result));
        return;
      }
      const fields = new FormData(event.currentTarget);
      const credentials = { email: fields.get("email").trim(), password: fields.get("password") };
      const result = signup
          ? await supabase.auth.signUp({ ...credentials, options: { emailRedirectTo: redirectTo } })
          : await supabase.auth.signInWithPassword(credentials);
      setNotice(authMessage(view, result));
    } catch {
      setNotice({ severity: "error", text: "Unable to connect. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && ["INITIAL_SESSION", "SIGNED_IN"].includes(event)) router.replace("/");
      if (!session && event === "INITIAL_SESSION") {
        setExpired(new URLSearchParams(window.location.hash.slice(1)).has("error"));
      }
    });
    return () => subscription.unsubscribe();
  }, [router]);

  return (
    <AuthShell title={title} description={description}>
      {expired && <Alert severity="warning">This link has expired or is invalid. Request a new link or sign in again.</Alert>}
      {view === "forgotten_password" ? <Auth
        key={view}
        view={view}
        showLinks={false}
        supabaseClient={supabase}
        redirectTo={typeof window === "undefined" ? undefined : window.location.origin + "/login"}
        appearance={{
          theme: ThemeSupa,
          variables: { default: { colors: { brand: "#087761", brandAccent: "#065746" } } },
          style: {
            input: { fontSize: 16, padding: "13px 14px", borderRadius: 10 },
            button: { fontSize: 15, fontWeight: 600, minHeight: 48, borderRadius: 10 },
            label: { color: "#233b48", fontWeight: 600 },
          },
        }}
        providers={[]}
      /> : <Stack component="form" spacing={2} onSubmit={authenticate}>
        {googleStatus === "enabled" && <>
        <Button type="button" onClick={event => authenticate(event, true)} variant="outlined" disabled={busy} startIcon={<Google />}>
          {signup ? "Continue with Google" : "Sign in with Google"}
        </Button>
        <Divider>or use email</Divider>
        </>}
        {googleStatus === "disabled" && <Alert severity="info">Google sign-in is disabled for this project. Use email and password instead.</Alert>}
        {googleStatus === "unavailable" && <Alert severity="warning">Google sign-in is temporarily unavailable. Try email or reload the page.</Alert>}
        <TextField name="email" label="Email address" type="email" autoComplete="email" required disabled={busy} />
        <TextField name="password" label={signup ? "Create a password" : "Password"} type="password"
          autoComplete={signup ? "new-password" : "current-password"} required disabled={busy}
          slotProps={{ htmlInput: { minLength: signup ? 6 : undefined } }} />
        {notice && <Alert severity={notice.severity}>{notice.text}</Alert>}
        <Button type="submit" variant="contained" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Sign up" : "Sign in"}
        </Button>
      </Stack>}
      <div className={styles.links}>
        {view === "sign_in" ? <>
          <Link href="/recover">Forgot password?</Link>
          <span>New here? <Link href="/signup">Sign up</Link></span>
        </> : <>
          <Link href="/login">Back to sign in</Link>
          {signup && <Link href="/recover">Reset password</Link>}
        </>}
      </div>
    </AuthShell>
  );
}
