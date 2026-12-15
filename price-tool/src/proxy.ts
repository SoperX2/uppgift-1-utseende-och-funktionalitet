import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, getSessionSecret, verifySessionToken } from "@/lib/auth-crypto";

// Proxy (hette middleware före Next.js 16) körs före varje förfrågan.
// Den kontrollerar bara den signerade cookien, ingen databas eller Shopify.
// Utan giltig session skickas besökaren till /login. Server actions kontrollerar
// sessionen igen själva, eftersom proxyn inte ska vara det enda skyddet.
export function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const loggedIn = verifySessionToken(token, getSessionSecret(), Date.now());
  const isLoginPage = request.nextUrl.pathname === "/login";

  if (!loggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (loggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

// Allt utom Next.js egna statiska filer och favicon går genom proxyn.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
