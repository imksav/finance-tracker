# Rollback

For the account draft, roll back the app first. Preserve any new account data. On a disposable rehearsal database only, remove the restrictive policy and the newly created view, trigger, functions and tables in dependency order after verifying the tables are empty. Never remove populated tables to roll back a release.

For this phase, redeploy the previous application revision or revert the phase commit on a separate branch. No schema changes are required. Preserve transactions and profile settings written since the release. The older application has the original rollover and checkpoint bugs.

For future migrations, retain the original records and verify a backup before cutover. Rehearse switching reads back and reconciling new writes before reverting. Do not drop ledger data or overwrite newer records.
