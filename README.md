# Finance Tracker 2.1.1

Personal finance tracking by [Vyshqora Technologies](https://www.vyshqora.org/). Record transactions, compare spending over time and plan recurring costs from a responsive dashboard.

[Live application](https://finance-tracker.keshavbhandari.com.np/) · [Release history](docs/CHANGELOG.md) · [Architecture](docs/V2_ARCHITECTURE.md)

## Using the app

The [public homepage](https://finance-tracker.keshavbhandari.com.np/) explains the features and shows an example dashboard with fictional figures. Select [Sign up](https://finance-tracker.keshavbhandari.com.np/signup) to create an account or [Sign in](https://finance-tracker.keshavbhandari.com.np/login) to return to your workspace. If email confirmation is enabled, follow the link in your inbox to finish registration.

The root page opens Overview when you have an active session. Signing out returns you to the public homepage. To see the visitor experience locally while signed in, use a private browser window.

| Page | What you can do |
| --- | --- |
| Overview | Check the bank balance, all-time totals, weekly and monthly category breakdowns, and cash flow charts. |
| Transactions | Record income, expenses, settlements, loans and Wife entries. Search history, browse 20 entries per page, import spreadsheets and export all transactions. |
| Planning | Set category budgets for a week, month, six months, twelve months or a custom range. Compare planned and actual spending. |
| Reports | Select dates, review totals and export the selected transactions as Excel or PDF. |
| Categories | Search transaction types and categories, check usage, and manage unused personal entries. Shared and in-use entries are protected in the interface. |
| Profile | Change the display currency, update a balance checkpoint and change your password. |

Sign in with email and password or Google when configured. On phones, the bottom bar contains Overview, Transactions, Planning and Reports. Open the top-right menu for Categories, Profile and Sign out.

## How balances work

The bank balance includes effective transactions through today. With a saved checkpoint, the app starts from the profile balance and applies entries created after the checkpoint timestamp. Without a timestamp, it includes the full effective history. A backdated import can therefore affect the current balance. Check whether the checkpoint already covered those payments before importing.

| Transaction type | Cash impact |
| --- | --- |
| Income | Adds funds |
| Expense and Wife | Reduce funds and count toward spending |
| Settlement | Reduces funds and appears separately from expenses |
| Loan | Recorded for reference. Legacy entries have no direction and are excluded from net cash flow. |

Net flow equals income minus expenses and settlements. All-time cards include future-dated records. Weeks start Monday. The charts default to the current month and the preceding eleven months through today. A custom range changes the charts only. Ranges covering more than 36 calendar months use yearly bars.

Changing the currency symbol changes display only. Changing the saved balance resets the checkpoint time. The app uses integer cents and expects amounts with at most two decimal places.

## Planning recurring costs

1. Choose a preset or enter start and end dates. Each range has its own plan.
2. Select **Add limit**, choose a category and enter a rate and frequency. Add an optional tag.
3. Set the first payment date for recurring costs. For occasional costs, enter the expected number of payments.
4. Review the projected total, actual spending and remaining amount. Edit or remove limits from the table.

Use monthly for rent and subscriptions, weekly for groceries, daily or weekdays for transport, and occasional for irregular trips. A full-period limit applies once. The daily estimate reserves unused monthly limits before dividing the rest across the remaining days, including today.

Each plan supports one limit per category. Plans are stored in browser local storage by signed-in user. They do not sync across devices. Clearing site data removes plans. Planning does not create transactions or initiate payments.

## Import and export

The Transactions export includes all dates, regardless of search or page. Reports exports use the generated report range. Keep exports private.

The import accepts XLSX, XLS or CSV. Use the first worksheet and these headers.

| Date | Type | Category | Amount | Note |
| --- | --- | --- | ---: | --- |
| 2026-01-05 | Expense | Groceries | 24.50 | Weekly shop |

Use a valid YYYY-MM-DD date, an existing type and category, and a positive amount with up to two decimals. Notes are optional. The preview flags invalid rows and possible duplicates using date, amount, type, category and normalized note. Review skipped rows before confirming. Concurrent imports can still race. Excel exports are not full database backups.

## Local setup

Use Node.js 24 LTS and npm. The application requires an existing compatible Supabase project. Use a separate test project for development that involves writes.

    git clone https://github.com/imksav/finance-tracker.git
    cd finance-tracker
    npm ci

Create .env.local in the project root with the public project URL and anonymous client key.

    NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
    NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY

Keep credentials and private exports out of Git. Never put a service-role key or database password in browser configuration.

    npm run dev

Open [localhost:3000](http://localhost:3000). Run one development server per checkout. If Next.js reports a development lock, stop the existing server with Ctrl+C in its terminal before restarting.

## Supabase requirements

The live app uses three existing public tables. The browser client relies on row-level security (RLS) for data isolation.

| Table | Required fields and behavior |
| --- | --- |
| profiles | User UUID in id, currency, initial_balance and balance_updated_at. Users read and update their own profile. |
| categories | Bigint id, name, type, user_id and created_at. Type c1 identifies transaction types and c2 identifies categories. A null owner means shared. |
| transactions | Bigint id, user_id, date, numeric amount, note, category1_id, category2_id and created_at. The owner defaults to auth.uid(). Category links reference categories.id. |

Configure email authentication and optional Google OAuth in Supabase. Set the correct site URL and allow the exact /login redirect for each approved origin. See the [email templates](supabase/templates/README.md) for setup and security notifications.

For Google sign-in, configure a web OAuth client with the app origins and the Supabase callback URL shown in the Google provider settings. Store the client secret in Supabase. The app checks provider availability before offering Google sign-in. Use the same hostname throughout the local login flow. For this project, the tested origin is http://localhost:3000 and the return URL is http://localhost:3000/login.

Use /recover to request a password reset link. If the session expires, sign in again. If signup reports an existing account, use the original sign-in method or reset the password.

The [schema review query](docs/schema-review.sql) reads metadata only. The [system audit](docs/CURRENT_SYSTEM_AUDIT.md) explains the current policies and category ownership gap. No automatic database setup or migration runs during installation or deployment.

## Testing

    npm run lint
    node --test tests/*.test.mjs
    npm run build
    npm start

The tests use synthetic data. Ledger tests run against isolated PostgreSQL through PGlite. They cover repeat application of draft SQL, ownership, currency isolation and transfers. Application tests cover balance rollover, pagination, exports, imports, planning and date boundaries. See the [test plan](docs/TEST_PLAN.md).

## Production deployment

The Vercel project deploys from master. Configure the two public Supabase variables for the target environment and use npm run build. Verify the live sign-in screen, navigation, reporting and account isolation with an approved test account. For rollback, restore the previous application deployment and preserve financial records. See the [rollback plan](docs/ROLLBACK_PLAN.md).

**Accounts and the new ledger are deferred.** The Accounts route redirects to Overview. The SQL in [supabase/review](supabase/review/) is for review and isolated testing. The v2.1 release uses the existing database. Historical mapping, currency identification, reconciliation and explicit approval are required before migration. See the [migration plan](docs/MIGRATION_PLAN.md).

## Project structure

- src/app contains Next.js routes, navigation and UI components.
- src/lib contains Supabase access, financial calculations, planning and import/export logic.
- supabase/templates contains hosted authentication email templates.
- supabase/review contains draft account and ledger SQL.
- tests contains the synthetic regression suite.
- docs contains the audit, architecture, migration, testing and rollback notes.

Built with Next.js 16, React 19, Material UI, Supabase, Recharts, date-fns, SheetJS and jsPDF.
