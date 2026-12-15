"use server";

import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/auth-crypto";
import { createSession } from "@/lib/session";

export type LoginState = { error: string | null };

// Loggar in om lösenordet stämmer med ADMIN_PASSWORD, annars ett allmänt fel.
// Meddelandet säger aldrig mer än att inloggningen misslyckades.
export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const password = formData.get("password");
  const expected = process.env.ADMIN_PASSWORD ?? "";

  if (!expected) {
    // Syns bara i serverloggen, inte för den som försöker logga in.
    console.error("ADMIN_PASSWORD saknas: ingen kan logga in.");
  }

  if (typeof password !== "string" || !verifyPassword(password, expected)) {
    return { error: "Fel lösenord. Försök igen." };
  }

  await createSession();
  redirect("/");
}
