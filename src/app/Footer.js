import { Box, Link, Stack, Typography } from "@mui/material";
import NextLink from "next/link";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";

const publicLinks = [
  ["/#features", "Features"], ["/#how-it-works", "How it works"],
  ["/login", "Sign in"], ["/signup", "Sign up"], ["/recover", "Reset password"],
];

export default function Footer({ links = publicLinks }) {
  return (
    <Box component="footer" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center",
      justifyContent: { xs: "center", lg: "space-between" }, gap: 1.5, width: "100%",
      mt: 4, pt: 2.5, borderTop: "1px solid", borderColor: "divider" }}>
        <Typography variant="body2" fontWeight={700}>Finance Tracker v2.1.1</Typography>
        <Stack component="nav" aria-label="Footer navigation" direction="row" gap={{ xs: 1.5, md: 2.5 }} flexWrap="wrap"
          justifyContent="center" sx={{ width: { xs: "100%", lg: "auto" } }}>
          {links.map(([href, name]) => (
            <Link key={href} component={NextLink} href={href} variant="body2" underline="hover"
              sx={{ py: 0.5, color: "text.secondary" }}>{name}</Link>
          ))}
        </Stack>
      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.75}>
        <Typography variant="body2" color="text.secondary">© {new Date().getFullYear()}</Typography>
        <Link href="https://www.vyshqora.org/" target="_blank" rel="noopener noreferrer" underline="hover"
          aria-label="Vyshqora Technologies website (opens in a new tab)"
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, fontWeight: 650, fontSize: 14, py: 1 }}>
          Vyshqora Technologies <OpenInNewRounded sx={{ fontSize: 15 }} />
        </Link>
      </Stack>
    </Box>
  );
}
