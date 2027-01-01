import { useState } from "react";
import { Accordion, AccordionDetails, AccordionSummary, Box, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { format, parseISO, addDays } from "date-fns";
import { spendingByPeriod } from "@/lib/spending.mjs";

export default function Spending({ rows, currency }) {
  const [interval, setInterval] = useState("month");
  const periods = spendingByPeriod(rows, interval);
  const money = value => currency + value.toLocaleString(undefined, { minimumFractionDigits: 2 });
  return (
    <Paper sx={{ p: { xs: 1.5, sm: 3 }, mb: 3 }}>
      <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center" justifyContent="space-between">
        <Typography variant="h6">Spending by category</Typography>
        <ToggleButtonGroup exclusive size="small" value={interval} aria-label="Spending interval"
          onChange={(_, value) => value && setInterval(value)}>
          <ToggleButton value="month">Monthly</ToggleButton>
          <ToggleButton value="week">Weekly</ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <Typography variant="body2" color="text.secondary" my={2}>
        Expense and Wife transactions within the selected dates. Weeks start on Monday.
      </Typography>
      {!periods.length && <Typography>No expenses in this period.</Typography>}
      {periods.map(({ start, categories, total }, index) => (
        <Accordion key={start} defaultExpanded={index === 0} disableGutters>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" flexWrap="wrap" gap={1} flex={1} justifyContent="space-between" mr={1}>
              <Typography fontWeight={600}>
                {interval === "month" ? format(parseISO(start), "MMMM yyyy") :
                  format(parseISO(start), "MMM d, yyyy") + " – " + format(addDays(parseISO(start), 6), "MMM d, yyyy")}
              </Typography>
              <Typography fontWeight={700}>{money(total)}</Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Stack spacing={2}>
              {categories.map(({ name, amount }) => (
                <Box key={name}>
                  <Stack direction="row" justifyContent="space-between" gap={1} mb={0.5}>
                    <Typography variant="body2">{name}</Typography>
                    <Typography variant="body2" fontWeight={600}>{money(amount)}</Typography>
                  </Stack>
                  <Box sx={{ bgcolor: "#e7eeef", height: 6, borderRadius: 3 }}>
                    <Box sx={{ bgcolor: "#159579", height: 6, borderRadius: 3,
                      width: total > 0 ? Math.max(0, Math.min(100, amount / total * 100)) + "%" : 0 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      ))}
    </Paper>
  );
}
