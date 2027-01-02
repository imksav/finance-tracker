# Finance Tracker releases

## 2.1.1

Updated Supabase session handling and added clearer duplicate signup messages. Google sign-in checks provider availability before redirecting. Redesigned sign-in, signup and password recovery, expanded the footer and added browser and Apple touch icons.

## 2.1.0

Added a responsive public homepage with a sample dashboard, feature descriptions and a getting-started guide. Visitors can register at /signup or sign in at /login. Signed-in users open Overview directly, and signing out returns to the homepage. The workspace refreshes the display currency after sign-in.

## 2.0.0

Released the redesigned dashboard, all-time totals, selectable charts, recurring budgets, category management, password recovery and Vyshqora Technologies footer. Mobile navigation uses four primary destinations and a top-right menu. Accounts is hidden pending separate review. The release uses the existing database and does not run ledger SQL.

## Development history

## Phase 5

Reviewed the supplied schema and added a read-only ledger comparison, temporary account planning, draft account SQL, historical balances, transfers and weekly and monthly spending by category. The legacy ledger remains active. No live migration was executed.

The first SQL test failed on a reserved word in the test setting and lint caught an unclosed JSX expression. Both were corrected. Run node --test tests/*.test.mjs for the synthetic regression suite including the local PostgreSQL checks. Production policies, real account balances and concurrent writes require further review.

## Phase 4

Added searchable categories, personal entry management, ownership checks, password recovery and 13 Supabase email templates. Added a read-only schema review query for the SQL Editor. The category workflow assumes categories.user_id is nullable for shared entries. Verify the schema, RLS and foreign keys before release.

Fixed a login effect lint error. Lint, the isolated production build and eight tests passed. Hosted email settings, delivery, authenticated recovery and database policies remain unverified.

## Phase 3

Redesigned the application shell, sign-in, dashboard and responsive page layouts. Added history search, 20-row pagination and accessible labels. Exports still include all loaded transactions. Disabled the development badge because it overlapped mobile navigation.

Checked all signed-in routes with synthetic records at 320, 390, 768, 1024 and 1440 pixels. Verified sign-in layout, pagination and empty search. Seven tests and lint passed. The production build passed in an isolated copy using placeholder environment values. Real accounts and physical devices remain unverified.

## Phase 1

Separated current balance from reporting dates, removed the duplicate dashboard loader, added ordered paging, aligned report totals and protected profile checkpoints during currency changes. Added five synthetic regression tests.

The initial install failed on DNS and succeeded with network access. Build errors from client directives and admin effect placement were corrected. Lint and the local route checks passed. Authenticated database verification and ledger features remain pending.

## Phase 2

Added an Excel review dialog, validation and duplicate checks against the current history and the selected file. The user confirms valid rows before insertion. Duplicate detection is advisory because simultaneous imports can race. Matching rows may represent legitimate repeated payments.

Shared the Excel mapping and PDF totals, corrected local calendar dates and updated responsive Grid sizing. Seven tests, lint and build passed. An attempt to start a second dev server hit the Next.js lock. All six routes returned HTTP 200 on the existing server.

Supabase metadata returned HTTP 401. No live migrations ran. The npm audit reported 25 advisories including three critical. Dependency remediation, authenticated tests, ledger migration, accounts, transfers, reconciliation, audit history, recoverable deletion, import history and backup/restore remain pending.
