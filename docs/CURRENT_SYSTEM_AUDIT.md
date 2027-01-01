# Current system audit

Next.js App Router uses React, Material UI, Supabase Auth and a browser client. The layout checks sessions and the login route handles authentication. The middleware file under src/app is outside the normal middleware entry point and imports an absent dependency. Database policies must enforce ownership. No schema or policies are committed, so their actual behavior remains unverified.

The original dashboard had two loaders and applied the chart window before the checkpoint calculation. Profiles saved the checkpoint time on every preference update. Transactions, reports and admin usage counts read one page. Reports omitted Wife and Settlement from net totals. Excel import matches category names and inserts a batch without duplicate review. Deletion is permanent. Admin distinguishes shared and personal categories in the UI. Currency preferences change a display symbol only.

The first phase addresses the calculation, paging and settings defects. Remaining risks include concurrent writes during offset paging, category limits, backdated imports after a checkpoint, unverified ownership, and ambiguous loan directions.
