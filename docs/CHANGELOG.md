# Version 2.0 development

## Phase 1

Separated current balance from reporting dates, removed the duplicate dashboard loader, added ordered paging, aligned report totals and protected profile checkpoints during currency changes. Added five synthetic regression tests.

The initial install failed on DNS and succeeded with network access. Build errors from client directives and admin effect placement were corrected. Lint and the local route checks passed. Authenticated database verification and ledger features remain pending.

## Phase 2

Added an Excel review dialog, validation and duplicate checks against the current history and the selected file. The user confirms valid rows before insertion. Duplicate detection is advisory because simultaneous imports can race. Matching rows may represent legitimate repeated payments.

Shared the Excel mapping and PDF totals, corrected local calendar dates and updated responsive Grid sizing. Seven tests, lint and build passed. An attempt to start a second dev server hit the Next.js lock. All six routes returned HTTP 200 on the existing server.

Supabase metadata returned HTTP 401. No live migrations ran. The npm audit reported 25 advisories including three critical. Dependency remediation, authenticated tests, ledger migration, accounts, transfers, reconciliation, audit history, recoverable deletion, import history and backup/restore remain pending.
