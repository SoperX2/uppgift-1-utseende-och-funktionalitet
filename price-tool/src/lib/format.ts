// Formaterar ett belopp som hela kronor, t.ex. "1 299 kr". null visas som "–".
export function formatPrice(amount: string | number | null, currency: string): string {
  if (amount === null) return "–";
  return new Intl.NumberFormat("sv-SE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

// Shopify kallar varianten på en produkt utan varianter för "Default Title".
export function variantLabel(title: string): string {
  return title === "Default Title" ? "Standard" : title;
}
