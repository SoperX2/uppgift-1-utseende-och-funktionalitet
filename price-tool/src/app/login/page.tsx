import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "Logga in – Prisverktyg",
};

// Inloggningssidan. Den enda sidan som går att nå utan inloggning (se src/proxy.ts).
export default function LoginPage() {
  return (
    <main className={styles.main}>
      <h1>Prisverktyg</h1>
      <p className={styles.muted}>Panel &amp; Brick. Logga in för att ändra priser.</p>
      <LoginForm />
    </main>
  );
}
