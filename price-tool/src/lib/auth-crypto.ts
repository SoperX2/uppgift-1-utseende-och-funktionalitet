import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Kryptografi för inloggningen. Ren Node-kod utan Next-API:er, så att den kan
// användas både av proxyn och av server actions, och testas med Vitest.

// Sessionen gäller i 8 timmar.
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

// Jämför två strängar på konstant tid. Båda hashas först till 32 byte, så att
// timingSafeEqual alltid får lika långa värden och längden på lösenordet inte läcker.
function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

// Kontrollerar ett inskrivet lösenord mot det rätta.
export function verifyPassword(input: string, expected: string): boolean {
  if (!expected) return false;
  return safeEqual(input, expected);
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

// Skapar ett sessionsvärde till cookien: "<utgångstid i ms>.<HMAC-signatur>".
// Utgångstiden är signerad, så den kan inte ändras utan att signaturen slutar stämma.
export function createSessionToken(secret: string, now: number): string {
  const expiresAt = String(now + SESSION_MAX_AGE_SECONDS * 1000);
  return `${expiresAt}.${sign(`admin.${expiresAt}`, secret)}`;
}

// Godkänner bara ett sessionsvärde med rätt signatur som inte har gått ut.
export function verifySessionToken(
  token: string | undefined,
  secret: string,
  now: number,
): boolean {
  if (!token) return false;
  const [expiresAt, signature, ...rest] = token.split(".");
  if (rest.length > 0 || !expiresAt || !signature || !/^\d+$/.test(expiresAt)) return false;
  if (!safeEqual(signature, sign(`admin.${expiresAt}`, secret))) return false;
  return Number(expiresAt) > now;
}

// Läser SESSION_SECRET. Kräver minst 32 tecken så att signaturen inte kan gissas.
export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Miljövariabeln SESSION_SECRET saknas eller är kortare än 32 tecken.");
  }
  return secret;
}

export const SESSION_COOKIE = "pt_session";
