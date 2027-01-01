import test from "node:test";
import assert from "node:assert/strict";
import XLSX from "xlsx";
import { planPeriod, planProgress, occurrences } from "../src/lib/planning.mjs";
import { categoryOverview } from "../src/lib/spending.mjs";
import { previewLedger } from "../src/lib/accounts.mjs";
import { canEditCategory } from "../src/lib/categories.mjs";
import { previewImport } from "../src/lib/import.mjs";
import { exportRows, pdfSummary } from "../src/lib/exports.mjs";
import { dashboardTotals, readTransactions, profileSettings, cashFlowBars, summarize } from "../src/lib/finance.mjs";

const entry = (name, amount, date = "2025-01-15") => ({
  category1: { name }, amount, date, created_at: "2025-02-01T12:00:00Z",
});

test("plans span calendar boundaries and count spending only through today", () => {
  const today = new Date(2025, 0, 1);
  assert.deepEqual(planPeriod(today, "week", 0), { start: "2024-12-30", end: "2025-01-05" });
  assert.deepEqual(planPeriod(today, "1", 0), { start: "2025-01-01", end: "2025-01-31" });
  assert.deepEqual(planPeriod(today, "6", 1), { start: "2024-12-01", end: "2025-05-31" });
  assert.deepEqual(planPeriod(today, "12", -1), { start: "2025-02-01", end: "2026-01-31" });
  const rows = [
    { ...entry("Expense", 12.30, "2024-12-30"), category2_id: 5 },
    { ...entry("Wife", 8.15, "2025-01-01"), category2_id: 5 },
    entry("Expense", 1, "2025-01-01"), entry("Settlement", 30, "2025-01-01"),
    entry("Expense", 100, "2025-01-02"),
  ];
  const result = planProgress(rows, [{ id: "5", limit: 2000 }], planPeriod(today, "week", 0), "2025-01-01");
  assert.equal(result.spent, 21.45);
  assert.equal(result.remaining, -1.45);
  assert.equal(result.items[0].remaining, -0.45);
});

test("recurring and occasional costs share a custom date range without losing month-end anchors", () => {
  const period = { start: "2024-01-31", end: "2024-03-31" };
  const today = "2024-02-01";
  const rent = { id: "1", limit: 80000, frequency: "monthly", first: period.start };
  assert.deepEqual(occurrences(rent, period, today), { count: 3, next: "2024-02-29" });
  assert.equal(occurrences(rent, period, "2024-03-01").next, "2024-03-31");
  const result = planProgress([], [
    rent,
    { id: "2", limit: 5000, frequency: "weekly", first: period.start },
    { id: "3", limit: 300, frequency: "daily", first: period.start },
    { id: "4", limit: 1500, frequency: "occasional", count: 2 },
    { id: "5", limit: 4000 },
  ], period, today);
  assert.deepEqual(result.items.map(item => item.count), [3, 9, 61, 2, 1]);
  assert.equal(result.budget, 3103);
  assert.equal(result.reserved, 2400);
  assert.equal(result.dailyAllowance, 703 / 60);
  assert.equal(occurrences({ frequency: "weekdays", first: period.start }, period, today).count, 43);
  assert.equal(occurrences({ frequency: "monthly", first: "" }, period, today).count, 0);
});

test("overall settlement total stays independent of the selected chart period", () => {
  const rows = [
    entry("Settlement", 100.12, "2024-12-31"),
    entry("Settlement", 2000, "2025-01-01"),
    entry("Settlement", 1000, "2025-12-15"),
    entry("Settlement", 35.01, "2025-12-16"),
    entry("Expense", 700),
  ];
  const result = summarize(rows);
  const exported = exportRows(rows).filter(row => row.Type === "Settlement");
  assert.equal(result.settlement, exported.reduce((sum, row) => sum + row.Amount, 0));
  assert.equal(dashboardTotals(rows, null, "2025-01-01", "2025-12-15").stats.settlement, 3000);
});

test("chart uses inclusive dates and separates partial months", () => {
  const rows = [
    entry("Income", 300, "2024-12-30"), entry("Income", 15, "2024-12-31"),
    entry("Wife", 3.25, "2025-01-01"), entry("Expense", 10, "2025-01-02"),
  ];
  assert.deepEqual(cashFlowBars(rows, "2024-12-31", "2025-01-01"), [
    { name: "Dec 2024", Income: 15, Expense: 0, Net: 15 },
    { name: "Jan 2025", Income: 0, Expense: 3.25, Net: -3.25 },
  ]);
  assert.equal(cashFlowBars(rows, "2020-01-01", "2025-01-01").length, 6);
});

test("weekly spending crosses calendar years and monthly totals break down by category", () => {
  const rows = [
    { ...entry("Expense", 12.32, "2024-12-30"), category2: { name: "Food" } },
    { ...entry("Wife", 2.10, "2025-01-05"), category2: { name: "Food" } },
    entry("Expense", 1, "2025-01-06"),
    entry("Settlement", 50), entry("Income", 20), entry("Loan", 17),
  ];
  const today = new Date(2025, 0, 15);
  const week = categoryOverview(rows, today, "week", 2);
  assert.equal(week.stats.expense, 14.42);
  assert.deepEqual(week.categories, [{ name: "Food", income: 0, expense: 14.42 }]);
  const month = categoryOverview(rows, today, "month");
  assert.equal(month.stats.expense, 3.1);
  assert.equal(month.stats.income, 20);
  assert.equal(month.categories.find(item => item.name === "Uncategorized").income, 20);
  assert.equal(categoryOverview(rows, today, "month", 1).stats.expense, 12.32);
  assert.equal(categoryOverview(rows, new Date(2025, 0, 1), "month").stats.expense, 0);
});

test("preview shows the difference without assigning an opening balance", () => {
  const rows = [entry("Income", 100), entry("Loan", 20), entry("Wife", 30, "2026-01-01")];
  const result = previewLedger(rows, { initial_balance: 50, balance_updated_at: "2025-01-31T00:00:00Z" }, "2025-03-01");
  assert.equal(result.balance, 150);
  assert.equal(result.net, 100);
  assert.equal(result.difference, 50);
  assert.equal(result.exceptions.loans, 1);
  assert.equal(result.future, 1);
  assert.equal(result.exceptions.backdated, 2);
  assert.equal(previewLedger([entry("Income", 0.125)], null, "2025-03-01").exceptions.invalid, 1);
});

test("category actions require ownership and a successful unused count", () => {
  const category = { id: 1, user_id: "owner" };
  assert.equal(canEditCategory(category, "owner", {}), true);
  assert.equal(canEditCategory(category, "owner", { 1: 2 }), false);
  assert.equal(canEditCategory(category, "owner", null), false);
  assert.equal(canEditCategory(category, "other", {}), false);
  assert.equal(canEditCategory({ ...category, user_id: null }, "owner", {}), false);
});

test("January leaves the charts without changing the balance", () => {
  const rows = [entry("Income", 953.23), entry("Expense", 370.28), entry("Settlement", 1270.15)];
  const before = dashboardTotals(rows, null, "2025-01-01", "2025-12-31");
  const after = dashboardTotals(rows, null, "2025-02-01", "2026-01-01");
  assert.equal(before.stats.net, -687.20);
  assert.equal(after.stats.net, 0);
  assert.equal(before.balance, -687.20);
  assert.equal(after.balance, before.balance);
});

test("checkpoint excludes prior entries, counts backdated Wife, skips future dates and legacy loans", () => {
  const rows = [
    { ...entry("Income", 500), created_at: "2024-12-31T00:00:00Z" },
    entry("Wife", 10), entry("Loan", 100), entry("Expense", 30, "2026-02-01"),
  ];
  const profile = { initial_balance: 200, balance_updated_at: "2025-01-31T00:00:00Z" };
  assert.equal(dashboardTotals(rows, profile, "2025-02-01", "2026-01-01").balance, 190);
});

test("currency-only updates omit both financial fields", () => {
  assert.deepEqual(profileSettings("user", "€", "12.00", 12, "now"), { id: "user", currency: "€" });
  assert.equal(profileSettings("user", "€", 0, 12, "now").balance_updated_at, "now");
});

function mockClient(fail = false) {
  const rows = Array.from({ length: 1205 }, (_, id) => ({ id, date: "2025-01-01", amount: 1 }));
  return {
    from() { return this; },
    select() { return this; },
    order() { return this; },
    range(start, end) {
      if (fail && start) return { error: new Error("Request failed") };
      return { data: rows.slice(start, Math.min(end + 1, start + 300)) };
    },
  };
}

test("server page caps still allow a complete Excel round trip", async () => {
  const rows = await readTransactions(mockClient(), "amount");
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(exportRows(rows)), "Transactions");
  const result = XLSX.read(XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
  assert.equal(XLSX.utils.sheet_to_json(result.Sheets.Transactions).length, 1205);
});

test("import review identifies existing and repeated entries and rejects malformed data", () => {
  const types = [{ id: 1, name: "Income" }];
  const categories = [{ id: 2, name: "Salary" }];
  const row = { Date: "2025-01-01", Type: "Income", Category: "Salary", Amount: "10.00" };
  const result = previewImport([row, row, { ...row, Date: "2025-02-30" },
    { ...row, Amount: "-1" }, { ...row, Category: "Unknown" }], types, categories, []);
  assert.equal(result.filter(item => item.row).length, 1);
  assert.equal(result[1].issue, "Possible duplicate");
  assert.equal(previewImport([row], types, categories, [result[0].row])[0].issue, "Possible duplicate");
});

test("PDF totals include Wife and Settlement without counting loans", () => {
  const rows = [entry("Income", 100), entry("Wife", 3), entry("Expense", 5),
    entry("Settlement", 10), entry("Loan", 20)];
  assert.deepEqual(pdfSummary(rows, "£"), [
    "Total Income: £100.00", "Total Outflow: £18.00", "Net Balance: £82.00",
  ]);
});

test("failed pages reject the whole result", async () => {
  await assert.rejects(readTransactions(mockClient(true), "amount"), /Request failed/);
});
