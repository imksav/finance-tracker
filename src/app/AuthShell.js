import Footer from "./Footer";
import Link from "next/link";
import { Box, Stack, Typography } from "@mui/material";
import AccountBalanceWalletRounded from "@mui/icons-material/AccountBalanceWalletRounded";
import styles from "./AuthShell.module.css";

export default function AuthShell({ title, description, children }) {
  return (
    <div className={styles.page}>
      <header>
        <Link href="/" className={styles.brand}><AccountBalanceWalletRounded />Finance Tracker</Link>
        <Link href="/">Back to home</Link>
      </header>
      <main>
        <aside>
          <div className={styles.illustration} aria-hidden="true">
            <div className={styles.orbit} />
            <div className={styles.card}>
              <AccountBalanceWalletRounded />
              <div className={styles.bars}>
                {[33, 55, 41, 70, 62, 88, 100].map(value => <span key={value} style={{ height: value + "%" }} />)}
              </div>
            </div>
          </div>
          <h2>Make room for what matters.</h2>
          <p>See what you’ve spent, set a budget and plan your next month.</p>
        </aside>
        <section>
          <h1>{title}</h1>
          <p>{description}</p>
          {children}
        </section>
      </main>
      <Footer />
    </div>
  );
}
