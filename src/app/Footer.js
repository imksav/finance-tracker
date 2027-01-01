import { Box, Stack, Typography } from "@mui/material";

export default function Footer() {
  return (
    <Stack component="footer" direction="row" flexWrap="wrap" alignItems="center"
      justifyContent="space-between" gap={1} sx={{ mt: 4, pt: 2.5, borderTop: "1px solid", borderColor: "divider" }}>
      <Typography variant="body2" color="text.secondary">
        © {new Date().getFullYear()} <Box component="span" fontWeight={700} color="text.primary">Vyshqora</Box>
      </Typography>
      <Typography variant="body2" color="text.secondary">Finance Tracker v2.0</Typography>
    </Stack>
  );
}
