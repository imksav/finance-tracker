"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { Box, Paper, Typography } from "@mui/material";

export default function Login() {
  const router = useRouter();

  useEffect(() => {
    // Check if already logged in
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) router.replace("/");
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
        <Auth
          supabaseClient={supabase}
          appearance={{ theme: ThemeSupa, variables: { default: { colors: { brand: "#087761", brandAccent: "#065746" }, radii: { buttonBorderRadius: "10px", inputBorderRadius: "10px" } } } }}
          providers={["google"]} // You can add 'github', 'apple', etc.
          theme="default"
        />
      </Paper>
    </Box>
  );
}
