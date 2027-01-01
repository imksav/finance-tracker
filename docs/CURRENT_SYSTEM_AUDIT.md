# Current system audit

## Supabase metadata review

The supplied CSV confirms RLS on profiles, transactions and categories. Profiles use auth.uid() = id. Transactions allow owner select, insert and delete with no update policy. Categories allow shared reads for null owners and owner-only writes. The ordinary update policies use their USING expressions as implicit checks. The CSV contains no public functions.

The category foreign keys restrict deletion but do not check ownership or category kind. The review SQL adds a restrictive insert policy for authenticated users. Existing links still require inspection. Table grants are broad for anon and authenticated roles, so effective access depends on RLS. Review unnecessary privileges separately. Nullable category links, case-sensitive names, unbounded numeric scale and mutable profile checkpoints are migration risks.

Next.js App Router uses React, Material UI, Supabase Auth and a browser client. The layout checks sessions and the login route handles authentication. The middleware file under src/app is outside the normal middleware entry point and imports an absent dependency. Database policies must enforce ownership. No schema or policies are committed, so their actual behavior remains unverified.

The original dashboard had two loaders and applied the chart window before the checkpoint calculation. Profiles saved the checkpoint time on every preference update. Transactions, reports and admin usage counts read one page. Reports omitted Wife and Settlement from net totals. Excel import matches category names and inserts a batch without duplicate review. Deletion is permanent. Admin distinguishes shared and personal categories in the UI. Currency preferences change a display symbol only.

The first phase addresses the calculation, paging and settings defects. Remaining risks include concurrent writes during offset paging, category limits, backdated imports after a checkpoint, unverified ownership, and ambiguous loan directions.
