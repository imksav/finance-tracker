import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const sql = name => readFileSync(new URL("../supabase/review/" + name + ".sql", import.meta.url), "utf8");
const owner = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";

test("account migration, isolation, transfers and read-only preview", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role authenticated;
    create role anon;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select current_setting('test.owner_id')::uuid $$;
    grant usage on schema auth to authenticated;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('${owner}'), ('${other}');
    create table profiles(id uuid primary key, currency text, initial_balance numeric, balance_updated_at timestamptz);
    create table categories(id bigint primary key, type text, name text, user_id uuid);
    create table transactions(id bigint primary key, user_id uuid default auth.uid(), date date, created_at timestamptz,
      amount numeric, category1_id bigint references categories, category2_id bigint references categories);
    grant select on profiles,categories,transactions to authenticated;
    grant insert on transactions to authenticated;
    alter table transactions enable row level security;
    create policy own on transactions using (user_id=auth.uid());
    insert into categories values (1,'c1','Income',null),(2,'c1','Expense',null),(3,'c1','Settlement',null),(4,'c2','Private','${other}');
    insert into transactions values
      (1,'${owner}','2025-01-01','2025-01-01',953.23,1,null),
      (2,'${owner}','2025-01-02','2025-01-02',370.28,2,null),
      (3,'${owner}','2025-01-03','2025-01-03',1270.15,3,null),
      (4,'${other}','2025-01-03','2025-01-03',100,1,null);
    insert into profiles values ('${owner}','£',1000,'2025-01-01 12:00+00');
  `);
  await db.exec(sql("01_accounts"));
  await db.exec(sql("01_accounts"));
  await db.exec(`set role authenticated; set test.owner_id='${owner}'`);
  const { rows: [preview] } = await db.query(sql("preview"));
  assert.equal(preview.dated_net_without_opening, "-687.20");
  assert.equal(preview.legacy_balance, "-640.43");
  assert.equal(Number(preview.rows_reviewed), 3);
  assert.equal((await db.query("select * from finance_entries")).rows.length, 0);
  await assert.rejects(db.exec("insert into transactions(id,category1_id,category2_id) values (5,1,4)"));
  const { rows: [bank, cash, otherCurrency] } = await db.query(
    "insert into finance_accounts(name,kind,currency) values ('Main','bank','GBP'),('Cash','cash','GBP'),('Other','bank','USD') returning id");
  const transfer = destination => db.query(
    "insert into finance_entries(account_id,destination_id,currency,kind,amount,effective_date) values ($1,$2,'GBP','transfer',12.34,current_date)",
    [bank.id,destination]);
  await assert.rejects(transfer(cash.id), /Insufficient account balance/);
  await assert.rejects(db.query("insert into finance_entries(account_id,currency,kind,amount,effective_date) values ($1,'GBP','opening',50,current_date)",[bank.id]));
  await db.exec("reset role");
  await db.query("insert into finance_entries(account_id,currency,kind,amount,effective_date) values ($1,'GBP','opening',50,current_date)",[bank.id]);
  await db.exec("set role authenticated");
  await transfer(cash.id);
  await assert.rejects(transfer(otherCurrency.id));
  await assert.rejects(transfer(bank.id));
  await db.query("insert into finance_entries(account_id,currency,kind,amount,effective_date) values ($1,'GBP','income',100,current_date+1)",[bank.id]);
  const balances = await db.query("select balance from finance_balances order by name");
  assert.deepEqual(balances.rows.map(r=>Number(r.balance)),[12.34,37.66,0]);
  const historical = await db.query("select balance from finance_balances_on(current_date-1)");
  assert.ok(historical.rows.every(row => Number(row.balance) === 0));
  await db.query("insert into finance_entries(account_id,currency,kind,amount,effective_date) values ($1,'GBP','loan_in',20,current_date),($1,'GBP','loan_out',5,current_date)",[bank.id]);
  assert.equal(Number((await db.query("select balance from finance_balances where id=$1",[bank.id])).rows[0].balance),52.66);
  await db.exec(`set test.owner_id='${other}'`);
  assert.equal((await db.query("select * from finance_balances")).rows.length,0);
  await assert.rejects(transfer(cash.id));
});
