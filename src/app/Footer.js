import { Link, Stack, Typography } from "@mui/material";
import NextLink from "next/link";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";

export default function Footer({ links = [] }) {
  return (
    <Stack component="footer" spacing={2} sx={{ mt: 4, pt: 2.5, borderTop: "1px solid", borderColor: "divider" }}>
      <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1}>
        <Typography variant="body2" fontWeight={700}>Finance Tracker v2.0</Typography>
        {links.length > 0 && <Stack component="nav" aria-label="Footer navigation" direction="row" gap={2} flexWrap="wrap"
          sx={{ display: { xs: "none", md: "flex" } }}>
          {links.map(([href, name]) => (
            <Link key={href} component={NextLink} href={href} variant="body2" underline="hover"
              sx={{ py: 1, color: "text.secondary" }}>{name}</Link>
          ))}
        </Stack>}
      </Stack>
      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.75}>
        <Typography variant="body2" color="text.secondary">© {new Date().getFullYear()}</Typography>
        <Link href="https://www.vyshqora.org/" target="_blank" rel="noopener noreferrer" underline="hover"
          aria-label="Vyshqora Technologies website (opens in a new tab)"
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, fontWeight: 650, fontSize: 14, py: 1 }}>
          Vyshqora Technologies <OpenInNewRounded sx={{ fontSize: 15 }} />
        </Link>
      </Stack>
    </Stack>
  );
}
