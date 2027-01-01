import { useState } from "react";
import { Box, IconButton, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { format } from "date-fns";
import { categoryOverview } from "@/lib/spending.mjs";

export default function CategoryOverview({ rows, currency }) {
  const [interval, setInterval] = useState("month");
  const [offset, setOffset] = useState(0);
  const { start, end, stats, categories } = categoryOverview(rows, new Date(), interval, offset);
  const money = value => currency + value.toLocaleString(undefined, { minimumFractionDigits: 2 });
  const columns = { display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 1, py: 1.25, alignItems: "center" };
  return (
    <Paper sx={{ p: { xs: 1.75, sm: 3 }, mb: 3 }}>
      <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center" justifyContent="space-between">
        <Typography variant="h6">Income and expenses</Typography>
        <ToggleButtonGroup exclusive size="small" value={interval} aria-label="Overview interval"
          onChange={(_, value) => {
            if (value) {
              setInterval(value);
              setOffset(0);
            }
          }}>
          <ToggleButton value="month">Monthly</ToggleButton>
          <ToggleButton value="week">Weekly</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <Stack direction="row" alignItems="center" justifyContent="space-between" my={1}>
        <IconButton aria-label={"Previous " + interval} onClick={() => setOffset(offset + 1)}><ChevronLeft /></IconButton>
        <Typography variant="body2" fontWeight={600} textAlign="center" aria-live="polite">
          {interval === "month" ? format(start, "MMMM yyyy") : format(start, "d MMM yyyy") + " – " + format(end, "d MMM yyyy")}
        </Typography>
        <IconButton aria-label={"Next " + interval} disabled={!offset} onClick={() => setOffset(offset - 1)}><ChevronRight /></IconButton>
      </Stack>
      <Box sx={{ ...columns, px: 1, color: "text.secondary", textAlign: "right" }}>
        <Typography variant="body2" textAlign="left">Category</Typography>
        <Typography variant="body2">Income</Typography>
        <Typography variant="body2">Expenses</Typography>
      </Box>
      <Box sx={{ ...columns, bgcolor: "#eef5f4", px: 1, borderRadius: 1, textAlign: "right" }}>
        <Typography variant="body2" fontWeight={600} textAlign="left">Total</Typography>
        <Typography fontWeight={700} color="primary.main">{money(stats.income)}</Typography>
        <Typography fontWeight={700} color="#a33b38">{money(stats.expense)}</Typography>
      </Box>
      {!categories.length && <Typography color="text.secondary" textAlign="center" py={2}>No income or expenses this {interval}.</Typography>}
      {categories.map(({ name, income, expense }) => (
        <Box key={name} sx={{ ...columns, px: 1, borderTop: "1px solid", borderColor: "divider", textAlign: "right" }}>
          <Typography variant="body2" textAlign="left" fontWeight={600}>{name}</Typography>
          <Typography variant="body2">{income ? money(income) : "—"}</Typography>
          <Typography variant="body2">{expense ? money(expense) : "—"}</Typography>
        </Box>
      ))}
      <Typography variant="caption" color="text.secondary" display="block" mt={1}>
        Expenses include Wife transactions. Settlements are shown separately below.
      </Typography>
    </Paper>
  );
}
