import { format, parseISO, startOfWeek } from "date-fns";
import { cents } from "./finance.mjs";

export function spendingByPeriod(rows, interval) {
  const periods = new Map();
  for (const row of rows) {
    const type = row.category1?.name;
    if (type !== "Expense" && type !== "Wife") continue;
    const key = interval === "week"
      ? format(startOfWeek(parseISO(row.date), { weekStartsOn: 1 }), "yyyy-MM-dd")
      : row.date.slice(0, 7) + "-01";
    const period = periods.get(key) ?? { total: 0, categories: new Map() };
    const name = row.category2?.name || "Uncategorized";
    const amount = cents(row.amount);
    period.total += amount;
    period.categories.set(name, (period.categories.get(name) ?? 0) + amount);
    periods.set(key, period);
  }
  return [...periods].sort(([a], [b]) => b.localeCompare(a)).map(([start, period]) => ({
    start, total: period.total / 100,
    categories: [...period.categories].sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, amount: value / 100 })),
  }));
}
