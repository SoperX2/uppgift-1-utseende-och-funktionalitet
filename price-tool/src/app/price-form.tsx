import Form from "next/form";
import { getCollections } from "@/lib/collections";
import { MAX_PERCENT, MIN_PERCENT } from "@/lib/pricing";
import styles from "./page.module.css";

// Formuläret för prisändring. Det skickas med GET till samma sida, så att valet
// hamnar i URL:en (?collection=...&percent=...) och förhandsvisningen kan läsa det.
// Ingenting ändras i Shopify härifrån.
export async function PriceForm({
  collection,
  percent,
}: {
  collection: string;
  percent: string;
}) {
  const collections = await getCollections();

  return (
    <Form action="" className={styles.form}>
      <div className={styles.field}>
        <label htmlFor="collection">Kollektion</label>
        <select id="collection" name="collection" defaultValue={collection} required>
          <option value="" disabled>
            Välj kollektion
          </option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.productsCount})
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor="percent">Ändring i procent</label>
        <input
          id="percent"
          name="percent"
          type="number"
          step="0.1"
          min={MIN_PERCENT}
          max={MAX_PERCENT}
          defaultValue={percent}
          placeholder="t.ex. -10"
          aria-describedby="percent-hint"
          required
        />
      </div>

      <button type="submit" className={styles.button}>
        Förhandsvisa
      </button>

      <p id="percent-hint" className={styles.hint}>
        Positivt värde höjer, negativt sänker. Nya priser avrundas till hela kronor och blir
        aldrig lägre än 1 kr.
      </p>
    </Form>
  );
}
