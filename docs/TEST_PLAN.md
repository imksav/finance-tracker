# Verification

Run node --test tests/finance.test.mjs, npm run lint and npm run build. Start npm run dev -- --hostname 127.0.0.1 and check all six routes. The first phase covers January rollover, legacy checkpoint handling, profile updates, capped pages, Excel round trips and request failures. Route checks cover HTTP responses only.

Pending authenticated checks on a disposable Supabase instance include sign-in, profile persistence, category permissions, filtered PDF and Excel content, interrupted imports and concurrent writes. Future ledger tests must cover opening entries, transfer neutrality, both loan directions, historical dates, edits, recovery, duplicate batches, restore, user and currency isolation, and repeat migrations.

Phase 2 adds synthetic tests for duplicate and invalid spreadsheet rows and the PDF summary. Verify cancel, confirmation, repeat uploads, ambiguous category names and invalid dates in the browser before release. Check both the transaction list and reports with more than 1,000 entries.
