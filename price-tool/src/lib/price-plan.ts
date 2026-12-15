import "server-only";
import { createHash } from "node:crypto";
import { getCollectionProducts } from "./collections";
import { calculateNewPrice, type PriceRule } from "./pricing";

export type PlannedVariant = {
  id: string;
  title: string;
  oldPrice: number;
  newPrice: number;
};

export type PlannedProduct = {
  id: string;
  title: string;
  variants: PlannedVariant[];
};

export type PricePlan = {
  collectionTitle: string;
  currencyCode: string;
  products: PlannedProduct[];
  variantCount: number;
  changedCount: number;
  // Kort kontrollsumma över varianterna och deras nuvarande priser. Används för att
  // upptäcka om priserna har ändrats mellan förhandsvisning och körning.
  fingerprint: string;
};

// Bygger en plan över prisändringen: aktuella priser hämtas från Shopify och nya
// priser räknas ut med regeln. Planen används både till förhandsvisningen och
// till själva körningen, så att båda alltid bygger på samma beräkning.
// Inget sparas här.
export async function buildPricePlan(
  collectionId: string,
  rule: PriceRule,
): Promise<PricePlan | null> {
  const collection = await getCollectionProducts(collectionId);
  if (!collection) return null;

  let variantCount = 0;
  let changedCount = 0;

  const products = collection.products.map((product) => ({
    id: product.id,
    title: product.title,
    variants: product.variants.map((variant) => {
      const oldPrice = Number(variant.price);
      const newPrice = calculateNewPrice(oldPrice, rule);
      variantCount += 1;
      if (newPrice !== oldPrice) changedCount += 1;
      return { id: variant.id, title: variant.title, oldPrice, newPrice };
    }),
  }));

  const hash = createHash("sha256");
  for (const product of products) {
    for (const v of product.variants) hash.update(`${v.id}=${v.oldPrice};`);
  }

  return {
    collectionTitle: collection.title,
    currencyCode: collection.currencyCode,
    products,
    variantCount,
    changedCount,
    fingerprint: hash.digest("hex").slice(0, 16),
  };
}
