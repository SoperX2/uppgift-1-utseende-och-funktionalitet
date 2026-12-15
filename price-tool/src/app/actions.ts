"use server";

import { refresh } from "next/cache";
import { isCollectionId } from "@/lib/collections";
import { buildPricePlan } from "@/lib/price-plan";
import { updateVariantPrices } from "@/lib/price-update";
import { parsePercent } from "@/lib/pricing";
import { isAuthenticated } from "@/lib/session";

export type ApplyResult =
  | { status: "idle" }
  | { status: "error"; message: string }
  | {
      status: "done";
      collectionTitle: string;
      updatedProducts: number;
      updatedVariants: number;
      failedProducts: number;
      errors: { product: string; message: string }[];
    };

// Genomför prisändringen i Shopify. Används med useActionState i ApplyPanel.
//
// Server actions kan anropas med en direkt POST, så inget från formuläret litas på:
// kollektion och procent kontrolleras igen, och nya priser räknas om på servern från
// aktuella Shopify-data. Kontrollsumman stoppar körningen om priserna har ändrats
// sedan förhandsvisningen, t.ex. om samma ändring redan har genomförts.
// Sessionen kontrolleras först, så att ingen kan ändra priser utan att vara inloggad.
export async function applyPriceChange(
  _previous: ApplyResult,
  formData: FormData,
): Promise<ApplyResult> {
  if (!(await isAuthenticated())) {
    return { status: "error", message: "Du är inte inloggad. Ladda om sidan och logga in igen." };
  }

  const collection = formData.get("collection");
  const percent = parsePercent(formData.get("percent"));
  const fingerprint = formData.get("fingerprint");

  if (!isCollectionId(collection) || percent === null) {
    return { status: "error", message: "Ogiltig kollektion eller procentsats." };
  }

  const plan = await buildPricePlan(collection, { type: "percent", value: percent });
  if (!plan) {
    return { status: "error", message: "Kollektionen hittades inte i Shopify." };
  }
  if (plan.fingerprint !== fingerprint) {
    return {
      status: "error",
      message:
        "Priserna har ändrats sedan förhandsvisningen. Inget har sparats. Förhandsvisa igen innan du genomför.",
    };
  }

  let updatedProducts = 0;
  let updatedVariants = 0;
  const errors: { product: string; message: string }[] = [];

  // Ett anrop per produkt med alla dess varianter som får nytt pris.
  // Anropen görs i tur och ordning för att hålla sig inom Shopifys anropsgräns.
  for (const product of plan.products) {
    const changed = product.variants
      .filter((v) => v.newPrice !== v.oldPrice)
      .map((v) => ({ id: v.id, price: v.newPrice }));
    if (changed.length === 0) continue;

    try {
      const userErrors = await updateVariantPrices(product.id, changed);
      if (userErrors.length === 0) {
        updatedProducts += 1;
        updatedVariants += changed.length;
      } else {
        for (const message of userErrors) errors.push({ product: product.title, message });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Okänt fel";
      errors.push({ product: product.title, message });
    }
  }

  // Ladda om sidan så att produktlistan visar de nya priserna.
  refresh();

  return {
    status: "done",
    collectionTitle: plan.collectionTitle,
    updatedProducts,
    updatedVariants,
    failedProducts: new Set(errors.map((e) => e.product)).size,
    errors,
  };
}
