import { addMonths, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subMonths, subWeeks } from "date-fns";
import { cents } from "./finance.mjs";

export function planPeriod(today, duration, offset) {
  const weekly = duration === "week";
  const months = weekly ? 0 : Number(duration);
  const reference = weekly ? subWeeks(today, offset) : subMonths(today, offset);
  const start = weekly ? startOfWeek(reference, { weekStartsOn: 1 }) : startOfMonth(reference);
  const end = weekly ? endOfWeek(start, { weekStartsOn: 1 }) : endOfMonth(addMonths(start, months - 1));
  return { start: format(start, "yyyy-MM-dd"), end: format(end, "yyyy-MM-dd") };
}

export function planProgress(rows, limits, period, today) {
  const spent = new Map();
  let total = 0;
  for (const row of rows) {
    if (row.date < period.start || row.date > period.end || row.date > today) continue;
    if (!["Expense", "Wife"].includes(row.category1?.name)) continue;
    const amount = cents(row.amount);
    const id = String(row.category2_id);
    spent.set(id, (spent.get(id) ?? 0) + amount);
    total += amount;
  }
  const budget = limits.reduce((sum, item) => sum + item.limit, 0);
  return {
    budget: budget / 100,
    spent: total / 100,
    remaining: (budget - total) / 100,
    items: limits.map(item => ({
      ...item, spent: (spent.get(item.id) ?? 0) / 100,
      remaining: (item.limit - (spent.get(item.id) ?? 0)) / 100,
    })),
  };
}
