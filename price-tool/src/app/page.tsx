import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { formatPrice, variantLabel } from "@/lib/format";
import { getAllProducts } from "@/lib/products";
import { LogoutButton } from "./logout-button";
import { PriceForm } from "./price-form";
import { PricePreview } from "./price-preview";
import styles from "./page.module.css";

// Startsidan: formulär för prisändring med förhandsvisning, och under det alla
// produkter i butiken med pris och jämförpris per variant.
// Allt hämtas i serverkomponenter, så token och client secret stannar på servern.

type SearchParams = PageProps<"/">["searchParams"];

// Ett sökparametervärde kan vara en lista (?a=1&a=2); vi använder bara det första.
function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// Läser valen ur URL:en och visar formuläret och förhandsvisningen.
async function PriceChange({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const collection = first(params.collection);
  const percent = first(params.percent);

  return (
    <>
      <PriceForm collection={collection} percent={percent} />
      <Suspense
        key={`${collection}|${percent}`}
        fallback={<p className={styles.muted}>Räknar ut nya priser…</p>}
      >
        <PricePreview collection={collection} percent={percent} />
      </Suspense>
    </>
  );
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
                <td>{variantLabel(variant.title)}</td>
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

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div>
          <h1>Prisverktyg</h1>
          <p className={styles.muted}>
            Panel &amp; Brick – ändra priser på en hel kollektion i Shopify.
          </p>
        </div>
        <LogoutButton />
      </header>

      <section aria-labelledby="change-heading" className={styles.section}>
        <h2 id="change-heading">Ändra pris</h2>
        <Suspense fallback={<p className={styles.muted}>Hämtar kollektioner från Shopify…</p>}>
          <PriceChange searchParams={searchParams} />
        </Suspense>
      </section>

      <section aria-labelledby="products-heading" className={styles.section}>
        <h2 id="products-heading">Alla produkter</h2>
        <Suspense fallback={<p className={styles.muted}>Hämtar produkter från Shopify…</p>}>
          <ProductTable />
        </Suspense>
      </section>
    </main>
  );
}
