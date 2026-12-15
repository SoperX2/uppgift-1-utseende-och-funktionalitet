import { isCollectionId } from "@/lib/collections";
import { formatPrice, variantLabel } from "@/lib/format";
import { buildPricePlan } from "@/lib/price-plan";
import { MAX_PERCENT, MIN_PERCENT, parsePercent } from "@/lib/pricing";
import { ApplyPanel } from "./apply-panel";
import styles from "./page.module.css";

// Förhandsvisning: visar nuvarande och nytt pris för varje variant i vald kollektion.
// Själva förhandsvisningen läser bara från Shopify. Ändringen görs först när
// admin klickar på Genomför i ApplyPanel.
export async function PricePreview({
  collection,
  percent,
}: {
  collection: string;
  percent: string;
}) {
  // Inget valt än: visa ingenting.
  if (!collection && !percent) return null;

  const value = parsePercent(percent);
  if (!isCollectionId(collection) || value === null) {
    return (
      <p className={styles.error} role="alert">
        Välj en kollektion och ange en procentsats mellan {MIN_PERCENT} och {MAX_PERCENT} (inte 0).
      </p>
    );
  }

  const plan = await buildPricePlan(collection, { type: "percent", value });
  if (!plan) {
    return (
      <p className={styles.error} role="alert">
        Kollektionen hittades inte i Shopify.
      </p>
    );
  }
  if (plan.variantCount === 0) {
    return <p className={styles.muted}>Kollektionen {plan.collectionTitle} har inga produkter.</p>;
  }

  const sign = value > 0 ? "+" : "";

  return (
    <section aria-labelledby="preview-heading" className={styles.preview}>
      <h2 id="preview-heading">Förhandsvisning</h2>
      <ApplyPanel
        collection={collection}
        percent={String(value)}
        fingerprint={plan.fingerprint}
        changedCount={plan.changedCount}
      >
        <p className={styles.muted}>
          {plan.collectionTitle}, {sign}
          {value.toLocaleString("sv-SE")} %: {plan.changedCount} av {plan.variantCount} varianter
          får nytt pris. Inget har sparats än.
        </p>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Produkt</th>
              <th scope="col">Variant</th>
              <th scope="col" className={styles.num}>Nuvarande pris</th>
              <th scope="col" className={styles.num}>Nytt pris</th>
            </tr>
          </thead>
          <tbody>
            {plan.products.map((product) =>
              product.variants.map((variant, i) => (
                <tr key={variant.id} className={i === 0 ? styles.firstRow : undefined}>
                  {i === 0 && (
                    <td rowSpan={product.variants.length} className={styles.title}>
                      {product.title}
                    </td>
                  )}
                  <td>{variantLabel(variant.title)}</td>
                  <td className={styles.num}>{formatPrice(variant.oldPrice, plan.currencyCode)}</td>
                  <td className={`${styles.num} ${styles.newPrice}`}>
                    {variant.newPrice === variant.oldPrice
                      ? "oförändrat"
                      : formatPrice(variant.newPrice, plan.currencyCode)}
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </ApplyPanel>
    </section>
  );
}
