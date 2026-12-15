import { redirect } from "next/navigation";
import { deleteSession } from "@/lib/session";
import styles from "./page.module.css";

// Loggar ut: tar bort sessionscookien och skickar tillbaka till /login.
// Formuläret fungerar även utan JavaScript.
export function LogoutButton() {
  async function logout() {
    "use server";
    await deleteSession();
    redirect("/login");
  }

  return (
    <form action={logout}>
      <button type="submit" className={styles.buttonSecondary}>
        Logga ut
      </button>
    </form>
  );
}
