# Version 2 architecture

## Current phase

The shared finance module reads ordered transaction pages and computes totals in integer cents. The dashboard applies the effective date before calculating current funds, then limits charts to twelve months. Existing checkpoints still use creation time. Without a checkpoint, all effective entries contribute. Income adds funds. Expense, Wife and Settlement subtract funds. Legacy Loan entries have no cash impact. Reports use the same net calculation.

## Proposed ledger

Use PostgreSQL numeric amounts and financial dates with owner, account and currency keys. Enforce ownership through RLS and matching foreign keys. Group paired transfer legs in one atomic operation and exclude them from income and spending. Require explicit direction for new loans. Preserve legacy classifications. Aggregate by owner, account, currency and effective date on the server.

Use immutable revisions for edits and reversible deletion, with separate reconciliation checkpoints. Validate imports before committing an idempotent batch. Track duplicate candidates for review. Backups must carry schema versions and restore through a validated preview. Use consistent snapshots for exports and balances.
