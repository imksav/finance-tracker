import { eachMonthOfInterval, eachYearOfInterval, format, parseISO, differenceInCalendarMonths } from "date-fns";

export async function readTransactions(client, columns, { start, end } = {}) {
  const rows = [];
  const seen = new Set();
  const pageSize = 500;
  while (true) {
    let query = client.from("transactions").select("id, " + columns);
    if (start) query = query.gte("date", start);
    if (end) query = query.lte("date", end);
    const { data, error } = await query
      .order("date", { ascending: false })
      .order("id", { ascending: false })
      .range(rows.length, rows.length + pageSize - 1);
    if (error) throw error;
    if (!data.length) return rows;
    for (const row of data) {
      if (seen.has(row.id)) throw new Error("Transactions changed during loading. Retry.");
      seen.add(row.id);
      rows.push(row);
    }
  }
}

export function cents(value) {
  const amount = Number(value);
  const rounded = Math.round(amount * 100);
  if (!Number.isSafeInteger(rounded) || rounded / 100 !== amount) {
    throw new Error("Invalid monetary amount");
  }
  return rounded;
}

export function summarize(rows) {
  const totals = { income: 0, expense: 0, settlement: 0, loan: 0 };
  for (const row of rows) {
    const amount = cents(row.amount);
    switch (row.category1?.name) {
      case "Income": totals.income += amount; break;
      case "Expense":
      case "Wife": totals.expense += amount; break;
      case "Settlement": totals.settlement += amount; break;
      case "Loan": totals.loan += amount; break;
    }
  }
  const outflow = totals.expense + totals.settlement;
  return {
    income: totals.income / 100,
    expense: totals.expense / 100,
    loan: totals.loan / 100,
    settlement: totals.settlement / 100,
    outflow: outflow / 100,
    net: (totals.income - outflow) / 100,
  };
}

export function dashboardTotals(rows, profile, start, today) {
  const effective = rows.filter(row => row.date <= today);
  const period = effective.filter(row => row.date >= start);
  const checkpoint = profile?.balance_updated_at;
  const changes = checkpoint
    ? effective.filter(row => Date.parse(row.created_at) > Date.parse(checkpoint))
    : effective;
  const balance = cents(profile?.initial_balance ?? 0) + cents(summarize(changes).net);
  return { balance: balance / 100, period, stats: summarize(period) };
}

export function cashFlowBars(rows, start, end) {
  const interval = { start: parseISO(start), end: parseISO(end) };
  const yearly = differenceInCalendarMonths(interval.end, interval.start) >= 36;
  const periods = yearly ? eachYearOfInterval(interval) : eachMonthOfInterval(interval);
  const keyLength = yearly ? 4 : 7;
  const bars = new Map(periods.map(date => [
    format(date, yearly ? "yyyy" : "yyyy-MM"),
    { name: format(date, yearly ? "yyyy" : "MMM yyyy"), Income: 0, Expense: 0, settlement: 0 },
  ]));
  for (const row of rows) {
    if (row.date < start || row.date > end) continue;
    const bar = bars.get(row.date.slice(0, keyLength));
    const type = row.category1?.name;
    if (type === "Income") bar.Income += cents(row.amount);
    if (type === "Expense" || type === "Wife") bar.Expense += cents(row.amount);
    if (type === "Settlement") bar.settlement += cents(row.amount);
  }
  return [...bars.values()].map(bar => ({
    name: bar.name, Income: bar.Income / 100, Expense: bar.Expense / 100,
    Net: (bar.Income - bar.Expense - bar.settlement) / 100,
  }));
}

export function profileSettings(id, currency, balance, savedBalance, timestamp) {
  const settings = { id, currency: currency.trim() };
  if (cents(balance) !== cents(savedBalance)) {
    settings.initial_balance = cents(balance) / 100;
    settings.balance_updated_at = timestamp;
  }
  return settings;
}
