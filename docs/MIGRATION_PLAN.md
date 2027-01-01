# Migration plan

No production SQL has been applied. The supplied metadata confirms bigint transaction and category IDs, UUID owners, date-only financial dates, timestamptz creation times and unconstrained numeric amounts. Profiles default to a zero checkpoint with a current timestamp. A default timestamp alone cannot prove that a balance was reconciled.

## Review steps

1. Open Accounts while signed in. The browser comparison uses the local date and the legacy profile symbol. The independent SQL comparison in supabase/review/preview.sql uses the database date and must run with an authenticated owner context. A SQL Editor session without a JWT returns no rows. Check time zones and concurrent changes before comparing.
2. Review each account and currency code, original dates, checkpoint coverage and loan direction. Resolve missing category links, unknown types, negative amounts and excess precision. A display symbol cannot identify historical currencies. The difference between balances is a review value only.
3. Rehearse supabase/review/01_accounts.sql on a disposable project. It adds account tables, a historical balance function, a current balance view, RLS, transfer checks and a restrictive legacy category policy. It does not copy old transactions. The browser's temporary plans are discarded on navigation. New account records use a separate ledger, and existing reports still use legacy transactions.
4. Obtain explicit approval for a separate mapping and import plan. No historical import or cutover is included. Preserve identifiers through legacy_id and verify dates, categories, audit details and per-currency totals before changing dashboard or report reads. Require an independently confirmed opening value before writing any opening entry.

The local test exercises two applications of the SQL, account and currency isolation, transfer funding, historical balances and loan direction. Verify concurrent requests and policy behavior on a disposable Supabase project before approval.

Prepare additive migrations and a read-only preview comparing existing balances with proposed ledger totals per user and currency. Preserve original IDs, dates and timestamps. Identify historical entries covered by each checkpoint and flag ambiguous loans, currencies and backdated imports. Require explicit approval for any opening entry or adjustment. Never infer a missing amount from a discrepancy.

Rehearse twice to verify idempotency. Reconcile totals and counts, test isolation and rollback, then request approval before production changes.
