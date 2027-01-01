"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Footer from "./Footer";
import PasswordForm from "./PasswordForm";
import { Paper } from "@mui/material";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CurrencyProvider } from "@/lib/CurrencyContext";
import {
  ThemeProvider, createTheme, CssBaseline, Box, Typography, Avatar, Stack,
  Button, IconButton, CircularProgress, Alert,
} from "@mui/material";
import GridViewRounded from "@mui/icons-material/GridViewRounded";
import SwapVertRounded from "@mui/icons-material/SwapVertRounded";
import BarChartRounded from "@mui/icons-material/BarChartRounded";
import CategoryRounded from "@mui/icons-material/CategoryRounded";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import AccountBalanceWalletRounded from "@mui/icons-material/AccountBalanceWalletRounded";

const theme = createTheme({
  palette: {
    primary: { main: "#087761" },
    background: { default: "#f4f7f8", paper: "#fff" },
    text: { primary: "#142c3b", secondary: "#526575" },
    divider: "#dce5e8",
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'Inter, "Segoe UI", system-ui, sans-serif',
    h4: { fontSize: "clamp(1.55rem, 3vw, 2rem)", fontWeight: 720, letterSpacing: "-.04em" },
    h5: { fontWeight: 700, letterSpacing: "-.025em" },
    h6: { fontWeight: 650, fontSize: "1.1rem" },
    button: { textTransform: "none", fontWeight: 650 },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none", boxShadow: "0 2px 6px #142c3b06", border: "1px solid #dce5e8", borderRadius: 18 } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 44, paddingInline: 18 } } },
    MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: "#fff", fontSize: "1rem" } } },
    MuiIconButton: { styleOverrides: { root: { minHeight: 44, minWidth: 44 } } },
  },
});

const links = [
  ["/", "Overview", GridViewRounded],
  ["/accounts", "Accounts", AccountBalanceWalletRounded],
  ["/transactions", "Transactions", SwapVertRounded],
  ["/planning", "Planning", CalendarMonthRounded],
  ["/reports", "Reports", BarChartRounded],
  ["/admin", "Categories", CategoryRounded],
  ["/profile", "Profile", PersonOutlineRounded],
];

function Workspace({ children }) {
  const router = useRouter();
  const path = usePathname();
  const [recovery, setRecovery] = useState(false);
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "PASSWORD_RECOVERY") sessionStorage.setItem("passwordRecovery", session.user.id);
      if (!session) sessionStorage.removeItem("passwordRecovery");
      setRecovery(Boolean(session && sessionStorage.getItem("passwordRecovery") === session.user.id));
      if (event === "SIGNED_OUT") router.replace("/login");
    });
    return () => subscription.unsubscribe();
  }, [router]);


  if (user === undefined) return <Box display="grid" minHeight="100dvh" sx={{ placeItems: "center" }}><CircularProgress aria-label="Loading session" /></Box>;
  if (recovery) return (
    <Box sx={{ display: "grid", placeItems: "center", minHeight: "100dvh", p: 2, bgcolor: "#102838" }}>
      <Paper sx={{ width: "100%", maxWidth: 440, p: 3 }}>
        <Typography variant="h5" mb={3}>Reset your password</Typography>
        <PasswordForm onSuccess={() => {
          sessionStorage.removeItem("passwordRecovery");
          setRecovery(false);
          router.replace("/");
        }} />
        <Button onClick={() => supabase.auth.signOut()} sx={{ mt: 1 }}>Cancel and sign out</Button>
        <Footer />
      </Paper>
    </Box>
  );
  if (path === "/login") return children;
  if (!user) return <Box display="grid" minHeight="100dvh" sx={{ placeItems: "center" }}>
    <Box sx={{ p: 2 }}>
      <Button component={Link} href="/login" variant="contained">Sign in to Finance Tracker</Button>
      <Footer />
    </Box>
  </Box>;

  return (
    <Box sx={{ "--rail": { xs: "0px", md: "232px", lg: "252px" } }}>
      <Box component="header" sx={{
        position: { md: "fixed" }, inset: { md: "0 auto 0 0" }, width: { md: "var(--rail)" },
        bgcolor: "#102838", color: "white", display: "flex", alignItems: { xs: "center", md: "stretch" },
        flexDirection: { md: "column" }, px: { xs: 2, md: 2.5 }, py: { xs: 1, md: 3 },
        overflowY: "auto", gap: 2,
      }}>
        <Stack direction="row" gap={1.25} alignItems="center" sx={{ flex: { xs: 1, md: "none" }, mb: { md: 3 } }}>
          <Box sx={{ bgcolor: "#8ee5c8", color: "#102838", borderRadius: 2.5, p: 1, display: "flex" }}>
            <AccountBalanceWalletRounded />
          </Box>
          <Typography fontWeight={700} letterSpacing="-.03em">Finance Tracker</Typography>
        </Stack>
        <Box component="nav" aria-label="Main navigation" sx={{
          display: "flex", flexDirection: { md: "column" }, gap: { xs: 0, md: 1 },
          overflowX: { xs: "auto", md: "visible" },
          position: { xs: "fixed", md: "static" }, bottom: 0, left: 0, right: 0, zIndex: 10,
          bgcolor: "#102838", pt: { xs: 0.75, md: 0 }, pb: { xs: "calc(6px + env(safe-area-inset-bottom))", md: 0 },
        }}>
          {links.map(([href, name, Icon]) => (
            <Button key={href} component={Link} href={href} aria-current={path === href ? "page" : undefined}
              sx={{
                flex: { xs: 1, md: "none" }, minWidth: { xs: 62, md: 0 }, px: { xs: 0, md: 2 }, gap: { xs: 0.25, md: 1.5 },
                flexDirection: { xs: "column", md: "row" }, justifyContent: { md: "flex-start" },
                fontSize: { xs: "clamp(10px, 2.8vw, 13px)", md: 15 }, minHeight: 50,
                color: path === href ? "#91ebcc" : "#c2d2dc", bgcolor: path === href ? "#214555" : "transparent",
                "&:hover": { bgcolor: "#214555" },
              }}>
              <Icon fontSize="small" />{name}
            </Button>
          ))}
        </Box>
        <Stack direction="row" alignItems="center" gap={1} sx={{ mt: { md: "auto" } }}>
          <Avatar sx={{ bgcolor: "#c3e6da", color: "#102838", width: 32, height: 32, display: { xs: "none", md: "flex" } }}>
            {user.email?.[0]?.toUpperCase()}
          </Avatar>
          <Typography variant="caption" noWrap sx={{ display: { xs: "none", md: "block" } }}>{user.email}</Typography>
          <IconButton aria-label="Sign out" color="inherit" onClick={async () => {
            const { error } = await supabase.auth.signOut();
            if (error) setError(error.message);
          }}><LogoutRounded fontSize="small" /></IconButton>
        </Stack>
      </Box>
      <Box component="main" sx={{ ml: "var(--rail)", px: { xs: 1.75, sm: 3, lg: 5 }, pt: { xs: 2.5, md: 4 }, pb: { xs: "calc(100px + env(safe-area-inset-bottom))", md: 5 } }}>
        <Box sx={{ maxWidth: 1220, mx: "auto", overflowWrap: "anywhere", minHeight: { md: "calc(100dvh - 72px)" }, display: "flex", flexDirection: "column" }}>
          {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>{children}</Box>
          <Footer links={links} />
        </Box>
      </Box>
    </Box>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <CurrencyProvider><Workspace>{children}</Workspace></CurrencyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
