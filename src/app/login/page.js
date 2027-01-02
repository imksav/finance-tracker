"use client";
import Footer from "../Footer";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { Alert, Box, Paper, Typography } from "@mui/material";

export default function Login() {
  const router = useRouter();
  const signup = usePathname() === "/signup";
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) router.replace("/");
      else setExpired(new URLSearchParams(window.location.hash.slice(1)).has("error"));
    };

    // Listen for auth state changes (e.g., successful login)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") router.replace("/");
    });

    checkSession();
    return () => subscription.unsubscribe();
  }, [router]);

  return (
    <Box
      sx={{
        minHeight: "100dvh", p: 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(ellipse at top left, #20645f, #102838 65%)",
      }}
    >
      <Paper sx={{ p: { xs: 2.5, sm: 4 }, width: "100%", maxWidth: 440 }}>
        <Typography variant="h5" align="center" mb={3} fontWeight="bold">
          Finance Tracker
        </Typography>
        {expired && <Alert severity="warning">This link could not be verified. Request a new link or sign in again.</Alert>}
        <Auth
          view={signup ? "sign_up" : "sign_in"}
          supabaseClient={supabase}
          redirectTo={typeof window === "undefined" ? undefined : window.location.origin + "/login"}
          appearance={{ theme: ThemeSupa, variables: { default: { colors: { brand: "#087761", brandAccent: "#065746" }, radii: { buttonBorderRadius: "10px", inputBorderRadius: "10px" } } } }}
          providers={["google"]} // You can add 'github', 'apple', etc.
          theme="default"
        />
        <Typography variant="body2" align="center" mt={2}>
          <Link href="/">Back to Finance Tracker</Link>
        </Typography>
        <Footer />
      </Paper>
    </Box>
  );
}
