# Migration plan

No SQL has been applied. Obtain a schema-only export with policies, triggers, constraints and defaults. Verify transaction ownership, numeric scale, date types, category links and profile defaults. Test on a disposable database with synthetic records.

Prepare additive migrations and a read-only preview comparing existing balances with proposed ledger totals per user and currency. Preserve original IDs, dates and timestamps. Identify historical entries covered by each checkpoint and flag ambiguous loans, currencies and backdated imports. Require explicit approval for any opening entry or adjustment. Never infer a missing amount from a discrepancy.

Rehearse twice to verify idempotency. Reconcile totals and counts, test isolation and rollback, then request approval before production changes.
