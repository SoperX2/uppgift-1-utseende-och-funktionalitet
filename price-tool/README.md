# Prisverktyget

Ett internt verktyg för butiken **Panel & Brick**. Administratören väljer en kollektion och en procentsats, ser en förhandsvisning av de nya priserna och genomför ändringen. Priserna uppdateras direkt i Shopify via Admin GraphQL API.

**Live:** https://uppgift-1-utseende-och-funktionalit.vercel.app (kräver inloggning)

## Så används det

1. Logga in med administratörslösenordet.
2. Välj en **kollektion** (listan hämtas från Shopify) och ange **ändring i procent**. Positivt värde höjer priset, negativt sänker.
3. Klicka **Förhandsvisa**. En tabell visar varje produkt och variant med nuvarande och nytt pris. Inget har sparats än.
4. Klicka **Genomför**. Priserna uppdateras i Shopify, och en resultatruta visar hur många varianter som fick nytt pris och eventuella fel.
5. Produktlistan längst ner visar alltid aktuella priser direkt från Shopify.

Regler för nya priser: de avrundas till hela kronor och blir aldrig lägre än 1 kr. Procentsatsen måste ligga mellan −99 och 500.

## Teknik

- **Next.js 16** (App Router, TypeScript, server components och server actions), deployat på **Vercel**
- **Shopify Admin GraphQL API**: `products` och `collections` för att läsa, `productVariantsBulkUpdate` för att ändra priser
- **Vitest** för enhetstester

## Hur det fungerar

### Åtkomst till Shopify (`src/lib/shopify.ts`)
Verktyget är en app skapad i Shopify Dev Dashboard med behörigheterna `read_products` och `write_products`, installerad på butiken. Servern byter appens Client ID och Client secret mot en access token med **client credentials grant**. Tokenet gäller cirka 24 timmar, cachas i minnet och hämtas automatiskt på nytt en minut före utgång, eller direkt om Shopify svarar 401. Alla anrop går genom `adminGraphql()`, som bara körs på servern (`server-only`), så att secret och token aldrig når webbläsaren.

### Prisberäkning (`src/lib/pricing.ts`)
`calculateNewPrice(price, rule)` är en ren funktion utan sidoeffekter. Den räknar med `price * (100 + procent) / 100` i stället för till exempel `price * 1.05`, så att flyttalsfel inte ger fel avrundning. Funktionen är enhetstestad.

### Förhandsvisning och genomförande (`src/lib/price-plan.ts`, `src/app/actions.ts`)
Förhandsvisningen och genomförandet använder samma funktion, `buildPricePlan`. När administratören klickar **Genomför** litar servern inte på något som skickas från webbläsaren:
- kollektion och procent kontrolleras igen
- de nya priserna räknas om från färska Shopify-data
- en **kontrollsumma** över priserna i förhandsvisningen jämförs med de aktuella priserna. Har priserna ändrats sedan dess (till exempel om knappen tryckts två gånger, eller någon ändrat i Shopify) stoppas körningen och inget sparas.

Uppdateringen görs med ett anrop per produkt, i tur och ordning för att hålla sig inom Shopifys anropsgräns. Bara varianter vars pris faktiskt ändras skickas.

### Inloggning (`src/proxy.ts`, `src/lib/auth-crypto.ts`, `src/lib/session.ts`)
- Lösenordet jämförs med `ADMIN_PASSWORD` med en tidskonstant jämförelse (`timingSafeEqual`).
- Vid rätt lösenord sätts cookien `pt_session` (httpOnly, secure, sameSite=lax, 8 timmar). Värdet är en utgångstid signerad med HMAC-SHA256 och `SESSION_SECRET`, så den kan inte förfalskas eller förlängas.
- `src/proxy.ts` (Next.js 16:s namn på middleware) skickar alla utan giltig session till `/login`.
- Server action `applyPriceChange` kontrollerar sessionen igen, så att proxyn inte är det enda skyddet.

## Köra lokalt

Kräver Node.js 22 och åtkomst till Shopify-appens nycklar.

```bash
cd price-tool
npm install
cp .env.example .env.local   # fyll i värdena
npm run dev                  # http://localhost:3000
```

| Miljövariabel | Beskrivning |
|---|---|
| `SHOPIFY_SHOP` | Butikens namn, `uppgift-1-butik` |
| `SHOPIFY_CLIENT_ID` | Client ID från Shopify Dev Dashboard |
| `SHOPIFY_CLIENT_SECRET` | Client secret från Shopify Dev Dashboard |
| `SHOPIFY_API_VERSION` | Admin API-version, `2026-10` |
| `ADMIN_PASSWORD` | Lösenordet för att logga in i verktyget |
| `SESSION_SECRET` | Slumpmässig sträng på minst 32 tecken som signerar sessionscookien |

`.env.local` committas aldrig. I produktion ligger samma variabler i Vercels miljövariabler.

## Kommandon

```bash
npm run dev     # utvecklingsserver
npm test        # enhetstester (Vitest)
npm run lint    # ESLint
npm run build   # produktionsbygge
```

## Deploy

Vercel är kopplat till GitHub-repot med **Root Directory** `price-tool`. Varje push till `main` deployas automatiskt.