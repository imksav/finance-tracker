import { addMonths, addDays, differenceInCalendarDays, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek, subMonths, subWeeks } from "date-fns";
import { cents } from "./finance.mjs";

export function planPeriod(today, duration, offset) {
  const weekly = duration === "week";
  const months = weekly ? 0 : Number(duration);
  const reference = weekly ? subWeeks(today, offset) : subMonths(today, offset);
  const start = weekly ? startOfWeek(reference, { weekStartsOn: 1 }) : startOfMonth(reference);
  const end = weekly ? endOfWeek(start, { weekStartsOn: 1 }) : endOfMonth(addMonths(start, months - 1));
  return { start: format(start, "yyyy-MM-dd"), end: format(end, "yyyy-MM-dd") };
}

export const frequencies = [
  ["period", "Full period"], ["daily", "Daily"], ["weekdays", "Weekdays"],
  ["weekly", "Weekly"], ["monthly", "Monthly"], ["occasional", "Occasional"],
];

export function occurrences(item, period, today) {
  const frequency = item.frequency ?? "period";
  if (frequency === "period" || frequency === "occasional") {
    return { count: frequency === "period" ? 1 : item.count, next: null };
  }
  if (!item.first || item.first < period.start || item.first > period.end) return { count: 0, next: null };
  const first = parseISO(item.first);
  const end = parseISO(period.end);
  if (!Number.isFinite(first.getTime()) || !Number.isFinite(end.getTime())) return { count: 0, next: null };
  let count = 0;
  let next = null;
  for (let index = 0; ; index++) {
    const date = frequency === "monthly" ? addMonths(first, index) :
      addDays(first, index * (frequency === "weekly" ? 7 : 1));
    if (!Number.isFinite(date.getTime()) || date > end) break;
    if (frequency === "weekdays" && [0, 6].includes(date.getDay())) continue;
    count++;
    const key = format(date, "yyyy-MM-dd");
    if (!next && key >= today) next = key;
  }
  return { count, next };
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
  let budget = 0;
  let unplanned = total;
  let reserved = 0;
  const items = limits.map(item => {
    const schedule = occurrences(item, period, today);
    const planned = item.limit * schedule.count;
    const actual = spent.get(item.id) ?? 0;
    budget += planned;
    unplanned -= actual;
    if (item.frequency === "monthly") reserved += Math.max(0, planned - actual);
    return { ...item, ...schedule, planned: planned / 100, spent: actual / 100,
      remaining: (planned - actual) / 100 };
  });
  const daysLeft = Math.max(0, differenceInCalendarDays(parseISO(period.end),
    parseISO(today < period.start ? period.start : today)) + 1);
  return {
    budget: budget / 100,
    spent: total / 100,
    remaining: (budget - total) / 100,
    unplanned: unplanned / 100,
    reserved: reserved / 100,
    daysLeft,
    dailyAllowance: daysLeft ? Math.max(0, budget - total - reserved) / 100 / daysLeft : 0,
    items,
  };
}
