"use client";

import Link from "next/link";
import { useActionState } from "react";
import { applyPriceChange, type ApplyResult } from "./actions";
import styles from "./page.module.css";

const initialState: ApplyResult = { status: "idle" };

// Knappen "Genomför" och resultatet av körningen. children är förhandsvisningens
// tabell (renderad på servern). Den döljs när ändringen är gjord, eftersom priserna
// i den då inte längre är aktuella.
export function ApplyPanel({
  collection,
  percent,
  fingerprint,
  changedCount,
  children,
}: {
  collection: string;
  percent: string;
  fingerprint: string;
  changedCount: number;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(applyPriceChange, initialState);

  if (state.status === "done") {
    const ok = state.errors.length === 0;
    return (
      <div className={ok ? styles.resultOk : styles.resultError} role="status">
        <p>
          <strong>{ok ? "Klart." : "Klart, men med fel."}</strong> {state.collectionTitle}:{" "}
          {state.updatedVariants} varianter i {state.updatedProducts} produkter fick nytt pris.
          {state.failedProducts > 0 && ` ${state.failedProducts} produkter kunde inte uppdateras.`}
        </p>
        {state.errors.length > 0 && (
          <ul className={styles.errorList}>
            {state.errors.map((e, i) => (
              <li key={i}>
                {e.product}: {e.message}
              </li>
            ))}
          </ul>
        )}
        <p>
          Produktlistan nedan visar nu priserna från Shopify.{" "}
          <Link href="/">Gör en ny prisändring</Link>
        </p>
      </div>
    );
  }

  return (
    <>
      {children}
      {state.status === "error" && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}
      {changedCount > 0 && (
        <form action={formAction} className={styles.applyForm}>
          <input type="hidden" name="collection" value={collection} />
          <input type="hidden" name="percent" value={percent} />
          <input type="hidden" name="fingerprint" value={fingerprint} />
          <button type="submit" className={styles.button} disabled={pending}>
            {pending ? "Uppdaterar priser i Shopify…" : `Genomför (${changedCount} varianter)`}
          </button>
          <span className={styles.hint}>Priserna ändras direkt i butiken.</span>
        </form>
      )}
    </>
  );
}
