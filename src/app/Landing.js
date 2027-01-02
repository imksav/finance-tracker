import Link from "next/link";
import AccountBalanceWalletRounded from "@mui/icons-material/AccountBalanceWalletRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import SwapVertRounded from "@mui/icons-material/SwapVertRounded";
import BarChartRounded from "@mui/icons-material/BarChartRounded";
import Footer from "./Footer";
import styles from "./Landing.module.css";

const features = [
  [SwapVertRounded, "Transactions", "Record income, expenses, loans and settlements. Import a spreadsheet, review possible duplicates and search your history."],
  [CalendarMonthRounded, "Planning", "Set a weekly grocery budget or plan six months of rent. Choose a payment schedule and see how much you have left."],
  [BarChartRounded, "Reports", "Compare categories by week or month. Pick a date range for your cash flow charts and export reports to Excel or PDF."],
];

function Preview() {
  return (
    <figure className={styles.preview}>
      <figcaption>Overview <span>Sample data</span></figcaption>
      <div className={styles.balance}>
        Current bank balance
        <strong>£4,280.50</strong>
        <div><span>Income <b>£2,850</b></span><span>Expenses <b>£1,320</b></span></div>
      </div>
      <div className={styles.chartTitle}>Cash flow <span>Last 6 months</span></div>
      <div className={styles.chart} aria-hidden="true">
        {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => (
          <div key={month}>
            <i style={{ height: [62, 76, 58, 88, 71, 95][i] + "%" }} />
            <i style={{ height: [35, 46, 40, 53, 31, 44][i] + "%" }} />
            <span>{month}</span>
          </div>
        ))}
      </div>
      <div className={styles.budget}>
        <span>Groceries</span><b>£180 of £300</b>
        <progress value="180" max="300" aria-label="Groceries budget used" />
      </div>
    </figure>
  );
}

export default function Landing({ expired }) {
  return (
    <div className={styles.site}>
      <header>
        <Link href="/" className={styles.brand}><AccountBalanceWalletRounded />Finance Tracker</Link>
        <nav aria-label="Product">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className={styles.actions}>
          <Link href="/login">Sign in</Link>
          <Link className={styles.button} href="/signup">Sign up</Link>
        </div>
      </header>
      <main>
        {expired && <p role="alert">Your session expired. <Link href="/login">Sign in again</Link> to continue.</p>}
        <section className={styles.hero}>
          <div>
            <h1>Know where your money goes.</h1>
            <p>Track everyday spending, plan recurring bills and see what’s left for the week or month ahead.</p>
            <Link href="/signup" className={styles.button}>Create an account <ArrowForwardRounded /></Link>
          </div>
          <Preview />
        </section>
        <section id="features" className={styles.section}>
          <h2>What you can do</h2>
          <div className={styles.features}>
            {features.map(([Icon, title, copy]) => (
              <article key={title}><Icon /><h3>{title}</h3><p>{copy}</p></article>
            ))}
          </div>
        </section>
        <section id="how-it-works" className={styles.steps}>
          <div><h2>How it works</h2><Link href="/signup" className={styles.button}>Get started <ArrowForwardRounded /></Link></div>
          <ol>
            <li><h3>Sign up</h3><p>Use your email, or choose Google when available. If you receive a confirmation email, follow the link to open your workspace.</p></li>
            <li><h3>Add your first transaction</h3><p>Choose a date, type and category, then enter the amount. Set your currency and starting balance in Profile.</p></li>
            <li><h3>Plan ahead</h3><p>Set limits by category and compare them with actual expenses. Plans stay in this browser, so use the same device to revisit them.</p></li>
          </ol>
        </section>
      </main>
      <Footer />
    </div>
  );
}
