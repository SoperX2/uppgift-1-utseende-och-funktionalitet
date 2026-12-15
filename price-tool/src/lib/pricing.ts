// Prisregler för prisverktyget. Ren logik utan anrop mot Shopify,
// så att den kan testas för sig och användas både i förhandsvisning och körning.

// Procentuell ändring: value 10 höjer med 10 %, value -15 sänker med 15 %.
// Fler regeltyper (kronor, sätt pris, rea) kan läggas till i unionen senare.
export type PriceRule = { type: "percent"; value: number };

// Lägsta pris som verktyget någonsin sätter, i kronor.
export const MIN_PRICE = 1;

// Tillåtet intervall för procentändringen i formuläret.
export const MIN_PERCENT = -99;
export const MAX_PERCENT = 500;

// Tolkar procentfältet från formuläret. Returnerar talet, eller null om värdet
// saknas, inte är ett tal, är 0 eller ligger utanför intervallet.
// Tar emot både "10.5" och "10,5" (svenskt decimaltecken).
export function parsePercent(input: unknown): number | null {
  if (typeof input !== "string" || input.trim() === "") return null;
  const value = Number(input.trim().replace(",", "."));
  if (!Number.isFinite(value) || value === 0) return null;
  if (value < MIN_PERCENT || value > MAX_PERCENT) return null;
  return value;
}

// Räknar ut nytt pris enligt regeln, avrundat till hela kronor och aldrig under 1 kr.
export function calculateNewPrice(price: number, rule: PriceRule): number {
  if (!Number.isFinite(price) || price < 0) {
    throw new Error(`Ogiltigt pris: ${price}`);
  }
  if (!Number.isFinite(rule.value)) {
    throw new Error(`Ogiltigt procentvärde: ${rule.value}`);
  }

  // price * (100 + procent) / 100 i stället för price * 1.1 osv.: med heltal blir
  // mellanresultatet exakt, så att t.ex. 31,5 avrundas till 32 och inte till 31
  // på grund av flyttalsfel.
  const raw = (price * (100 + rule.value)) / 100;
  return Math.max(MIN_PRICE, Math.round(raw));
}
