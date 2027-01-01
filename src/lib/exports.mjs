import { summarize } from "./finance.mjs";

export function exportRows(transactions) {
  return transactions.map(t => ({
    Date: t.date,
    Type: t.category1?.name,
    Category: t.category2?.name,
    Amount: t.amount,
    Note: t.note,
  }));
}

export function pdfSummary(transactions, currency) {
  const { income, outflow, net } = summarize(transactions);
  return [
    `Total Income: ${currency}${income.toFixed(2)}`,
    `Total Outflow: ${currency}${outflow.toFixed(2)}`,
    `Net Balance: ${currency}${net.toFixed(2)}`,
  ];
}
