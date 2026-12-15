import "server-only";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  getSessionSecret,
  verifySessionToken,
} from "./auth-crypto";

// Sessionen för prisverktyget, lagrad i en signerad cookie.
// Används från server actions; proxyn läser cookien direkt från förfrågan.

export async function createSession(): Promise<void> {
  const token = createSessionToken(getSessionSecret(), Date.now());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // kan inte läsas av JavaScript i webbläsaren
    secure: process.env.NODE_ENV === "production", // bara över https i produktion
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAuthenticated(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySessionToken(token, getSessionSecret(), Date.now());
}
