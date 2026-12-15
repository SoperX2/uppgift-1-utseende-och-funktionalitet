import "server-only";
import { connection } from "next/server";

// Klient mot Shopify Admin API. Körs bara på servern: client secret och
// access token får aldrig skickas till webbläsaren.

type CachedToken = { token: string; expiresAt: number };

// Tokenet sparas i minnet och återanvänds tills en minut före utgång.
let cachedToken: CachedToken | null = null;

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Miljövariabeln ${name} saknas. Fyll i den i .env.local.`);
  }
  return value;
}

function shopDomain(): string {
  return `${getEnv("SHOPIFY_SHOP")}.myshopify.com`;
}

// Hämtar en access token med client credentials (giltig cirka 24 h).
async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: getEnv("SHOPIFY_CLIENT_ID"),
    client_secret: getEnv("SHOPIFY_CLIENT_SECRET"),
  });

  const res = await fetch(`https://${shopDomain()}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  if (!res.ok) {
    // Svarstexten tas inte med, ifall den skulle innehålla känsliga uppgifter.
    throw new Error(`Kunde inte hämta access token från Shopify (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as { access_token: string; expires_in?: number };
  // Saknas expires_in antas 24 h. Byt token en minut före utgång.
  const lifetimeMs = (data.expires_in ?? 24 * 60 * 60) * 1000;
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + lifetimeMs - 60_000,
  };
  return cachedToken.token;
}

type GraphqlResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

// Kör en GraphQL-fråga mot Admin API och returnerar data, eller kastar ett tydligt fel.
export async function adminGraphql<T>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  // Allt från Shopify ska hämtas per förfrågan och aldrig bakas in i en
  // förrenderad sida (vid bygge eller prefetch). connection() väntar in en riktig
  // förfrågan; allt efter den hoppas över vid förrendering. Det gäller även
  // Date.now() i getAccessToken, som annars ger felet "Blocking Route".
  await connection();
  const token = await getAccessToken();
  const version = getEnv("SHOPIFY_API_VERSION");

  const res = await fetch(`https://${shopDomain()}/admin/api/${version}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (res.status === 401) {
    // Tokenet har slutat gälla i förtid: släng det så att nästa anrop hämtar ett nytt.
    cachedToken = null;
  }
  if (!res.ok) {
    throw new Error(`Shopify Admin API svarade med HTTP ${res.status}.`);
  }

  const json = (await res.json()) as GraphqlResponse<T>;
  if (json.errors?.length) {
    const messages = json.errors.map((e) => e.message).join("; ");
    throw new Error(`GraphQL-fel från Shopify: ${messages}`);
  }
  if (!json.data) {
    throw new Error("Shopify returnerade inget data.");
  }
  return json.data;
}
