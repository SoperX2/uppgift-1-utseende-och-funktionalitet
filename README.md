# Uppgift 1 – Utseende och funktionalitet

**Panel & Brick** är en Shopify-butik för samlare som säljer serietidningar, graderade serietidningar (CGC/CBCS) och LEGO-minifigurer. Butiken har ett eget tema, mäts med Google Analytics 4 via Google Tag Manager och har ett eget **prisverktyg** som ändrar priser på en hel kollektion samtidigt via Shopify Admin API.

## Länkar

| Vad | Adress |
|---|---|
| Butik | https://uppgift-1-butik.myshopify.com (dev store, lösenordsskyddad, lösenordet lämnas separat) |
| Prisverktyg | https://uppgift-1-utseende-och-funktionalit.vercel.app (kräver inloggning, lösenordet lämnas separat) |
| Repo | https://github.com/SoperX2/uppgift-1-utseende-och-funktionalitet |

## Krav och hur de uppfylls

### Betyg G

| Krav | Lösning | Bevis |
|---|---|---|
| Valfri e-handelsplattform | Shopify (dev store) | Butikens adress ovan |
| Produkter administreras i plattformens admin | Alla produkter och kollektioner skapas och redigeras i Shopify admin. Temat hämtar allt dynamiskt, inga produkter är hårdkodade | Butiken och Shopify admin |
| Eget tema | Temat **Panel & Brick** i `theme/`, byggt från Shopifys minimala Skeleton-tema med egen design, egna sektioner och svenska texter. Publicerat som butikens live-tema | `theme/`, butiken |
| Google Analytics via Google Tag Manager | GTM-containern laddas i `theme/layout/theme.liquid` och ID:t styrs av temainställningen `gtm_id`. GA4 är en Google-tagg i GTM som körs på alla sidor | [`docs/gtm-version.png`](docs/gtm-version.png), [`docs/ga4-realtid.png`](docs/ga4-realtid.png) |
| Egen funktionalitet via API eller kod | Prisverktyget i `price-tool/` läser produkter och ändrar priser via Shopify Admin GraphQL API | `price-tool/`, verktygets adress ovan |
| Projektet är deployat | Temat är publicerat i butiken, prisverktyget ligger på Vercel | Båda adresserna ovan |

### Betyg VG

| Krav | Status |
|---|---|
| Loggning av allt verktyget gör, på en egen URL | Pågår |
| Batch: administratören väljer vilka produkter som ändras och hur | Pågår. Prisändring per kollektion finns redan |

## Projektstruktur

```
theme/        Shopify-temat Panel & Brick (Liquid, CSS, lite JavaScript)
price-tool/   Prisverktyget: Next.js-app på Vercel
docs/         Skärmdumpar som bevis
```

## Temat (`theme/`)

Temat utgår från Shopifys Skeleton-tema (MIT-licens, se `theme/LICENSE.md`), men design och sektioner är egna:

- **Designtokens**: färger, avstånd och typografi som CSS-variabler i `snippets/css-variables.liquid`. Färgerna går att ändra i temaredigeraren.
- **Startsida**: annonsrad, hero, kategorikort, "Senast inkommet" och trygghetsrad.
- **Kollektionssida**: sortering, filter (via Search & Discovery) och paginering.
- **Produktsida**: bildgalleri, märken för CGC/CBCS/Rea, lagerstatus och "Mer från kollektionen".
- **Varukorg**: lagergräns per rad och tomt läge.
- **Återanvända snippets**: `product-card`, `product-badges`, `collection-card` och `pagination`.
- **Svenska och engelska** texter i `locales/`.
- **Google Tag Manager** via temainställningen `gtm_id` i `layout/theme.liquid`.

Kör temat lokalt (kräver Shopify CLI och åtkomst till butiken):

```bash
shopify theme dev --store uppgift-1-butik --path theme
```

## Prisverktyget (`price-tool/`)

Se [`price-tool/README.md`](price-tool/README.md) för hur verktyget fungerar och körs.

I korthet: administratören loggar in, väljer kollektion och procent, ser en förhandsvisning med nuvarande och nytt pris, och genomför ändringen. Priserna uppdateras direkt i Shopify och syns i butiken.

## Arbetssätt

- Koden versionshanteras i det här repot, med minst en commit varje dag jag har arbetat med uppgiften.
- Hemligheter (Shopify-nycklar, lösenord) ligger aldrig i repot, bara i `.env.local` lokalt och i Vercels miljövariabler.