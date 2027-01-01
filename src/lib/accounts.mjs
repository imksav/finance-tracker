import { cents, dashboardTotals, readTransactions, summarize } from "./finance.mjs";

export function previewLedger(rows, profile, today) {
  const effective = rows.filter(row => row.date <= today);
  const cutoff = profile?.balance_updated_at;
  const exceptions = { loans: 0, unknown: 0, backdated: 0, invalid: 0 };
  for (const row of rows) {
    const name = row.category1?.name;
    if (name === "Loan") exceptions.loans++;
    if (!["Income", "Expense", "Wife", "Settlement", "Loan"].includes(name)) exceptions.unknown++;
    if (cutoff && row.date < cutoff.slice(0, 10) && Date.parse(row.created_at) > Date.parse(cutoff)) {
      exceptions.backdated++;
    }
    try {
      if (cents(row.amount) <= 0) exceptions.invalid++;
    } catch {
      exceptions.invalid++;
    }
  }
  const preview = { exceptions, cutoff, count: rows.length, future: rows.length - effective.length,
    symbol: profile?.currency, checkpoint: profile?.initial_balance ?? 0 };
  try {
    const { balance } = dashboardTotals(rows, profile, today, today);
    const net = summarize(effective).net;
    return { ...preview, balance, net, difference: (cents(balance) - cents(net)) / 100 };
  } catch {
    return { ...preview, error: "Review amounts with more than two decimal places before comparing balances." };
  }
}

export async function loadAccounts(client, today) {
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) throw error || new Error("Please sign in again.");
  const [profile, rows, accounts] = await Promise.all([
    client.from("profiles").select("currency, initial_balance, balance_updated_at").eq("id", user.id).maybeSingle(),
    readTransactions(client, "date, amount, created_at, category1:categories!category1_id(name)"),
    client.from("finance_balances").select("id,name,kind,currency,balance").eq("user_id", user.id).order("name"),
  ]);
  if (profile.error) throw profile.error;
  if (accounts.error && !["PGRST205", "42P01"].includes(accounts.error.code)) throw accounts.error;
  return { preview: previewLedger(rows, profile.data, today), accounts: accounts.data };
}

export async function saveAccount(client, entry) {
  const { error } = await client.from("finance_accounts").insert({
    name: entry.name.trim(), kind: entry.kind, currency: entry.currency.trim().toUpperCase(),
  });
  if (error) throw error;
}

export async function recordMovement(client, entry, accounts) {
  const account = accounts.find(item => item.id === entry.account);
  if (!account || cents(entry.amount) <= 0) throw new Error("Select an account and enter a positive amount.");
  const { error } = await client.from("finance_entries").insert({
    id: entry.id, account_id: account.id, currency: account.currency, kind: entry.kind,
    effective_date: entry.date, amount: entry.amount, note: entry.note.trim(),
  });
  if (error) throw error;
}

export async function transfer(client, entry, accounts) {
  const from = accounts.find(account => account.id === entry.from);
  const to = accounts.find(account => account.id === entry.to);
  if (!from || !to || from === to || from.currency !== to.currency) throw new Error("Choose two accounts in the same currency.");
  if (cents(entry.amount) <= 0 || cents(entry.amount) > cents(from.balance)) throw new Error("Enter a positive amount within the available balance.");
  const { error } = await client.from("finance_entries").insert({
    id: entry.id, kind: "transfer", account_id: from.id, destination_id: to.id, currency: from.currency,
    amount: entry.amount, effective_date: entry.date, note: entry.note.trim(),
  });
  if (error) throw error;
}
