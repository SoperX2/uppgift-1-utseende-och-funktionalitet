import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAllProducts } from "@/lib/products";
import styles from "./page.module.css";

// Startsidan: listar alla produkter i butiken med pris och jämförpris per variant.
// Allt hämtas i serverkomponenter, så token och client secret stannar på servern.

function formatPrice(amount: string | null, currency: string): string {
  if (amount === null) return "–";
  return new Intl.NumberFormat("sv-SE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

async function ProductTable() {
  // Vänta på en riktig förfrågan: priserna ska alltid vara aktuella och
  // hämtas aldrig vid byggtid.
  await connection();
  const { currencyCode, products } = await getAllProducts();

  if (products.length === 0) {
    return <p className={styles.muted}>Inga produkter hittades i butiken.</p>;
  }

  return (
    <>
      <p className={styles.muted}>{products.length} produkter</p>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Bild</th>
            <th scope="col">Produkt</th>
            <th scope="col">Produkttyp</th>
            <th scope="col">Kollektioner</th>
            <th scope="col">Variant</th>
            <th scope="col" className={styles.num}>Pris</th>
            <th scope="col" className={styles.num}>Jämförpris</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) =>
            product.variants.map((variant, i) => (
              <tr key={variant.id} className={i === 0 ? styles.firstRow : undefined}>
                {i === 0 && (
                  <>
                    <td rowSpan={product.variants.length}>
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt={product.imageAlt}
                          width={56}
                          height={56}
                          className={styles.thumb}
                        />
                      ) : (
                        <div className={styles.thumbEmpty} aria-hidden="true" />
                      )}
                    </td>
                    <td rowSpan={product.variants.length} className={styles.title}>
                      {product.title}
                    </td>
                    <td rowSpan={product.variants.length}>{product.productType || "–"}</td>
                    <td rowSpan={product.variants.length}>
                      {product.collections.length ? product.collections.join(", ") : "–"}
                    </td>
                  </>
                )}
                <td>{variant.title === "Default Title" ? "Standard" : variant.title}</td>
                <td className={styles.num}>{formatPrice(variant.price, currencyCode)}</td>
                <td className={`${styles.num} ${variant.compareAtPrice ? styles.compare : ""}`}>
                  {formatPrice(variant.compareAtPrice, currencyCode)}
                </td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </>
  );
}

export default function Home() {
  return (
    <main className={styles.main}>
      <h1>Prisverktyg</h1>
      <p className={styles.muted}>Panel &amp; Brick – alla produkter och priser från Shopify.</p>
      <Suspense fallback={<p className={styles.muted}>Hämtar produkter från Shopify…</p>}>
        <ProductTable />
      </Suspense>
    </main>
  );
}
