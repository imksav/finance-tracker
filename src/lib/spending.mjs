import { format, startOfWeek, startOfMonth, endOfWeek, endOfMonth, subWeeks, subMonths } from "date-fns";
import { cents, summarize } from "./finance.mjs";

export function categoryOverview(rows, today, interval, offset = 0) {
  const weekly = interval === "week";
  const options = { weekStartsOn: 1 };
  const period = weekly ? subWeeks(today, offset) : subMonths(today, offset);
  const start = weekly ? startOfWeek(period, options) : startOfMonth(period);
  const end = offset === 0 ? today : weekly ? endOfWeek(period, options) : endOfMonth(period);
  const first = format(start, "yyyy-MM-dd");
  const last = format(end, "yyyy-MM-dd");
  return { start, end, ...categoryTotals(rows, first, last) };
}

export function categoryTotals(rows, first, last) {
  const selected = rows.filter(row => row.date >= first && row.date <= last);
  const categories = new Map();
  for (const row of selected) {
    const type = row.category1?.name;
    if (!["Income", "Expense", "Wife"].includes(type)) continue;
    const name = row.category2?.name || "Uncategorized";
    const totals = categories.get(name) ?? { name, income: 0, expense: 0 };
    totals[type === "Income" ? "income" : "expense"] += cents(row.amount);
    categories.set(name, totals);
  }
  return {
    stats: summarize(selected),
    categories: [...categories.values()]
      .sort((a, b) => b.expense - a.expense || b.income - a.income || a.name.localeCompare(b.name))
      .map(({ name, income, expense }) => ({ name, income: income / 100, expense: expense / 100 })),
  };
}
