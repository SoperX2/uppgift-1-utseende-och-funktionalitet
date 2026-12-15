import { describe, expect, it } from "vitest";
import {
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifyPassword,
  verifySessionToken,
} from "./auth-crypto";

const SECRET = "test-hemlighet-som-ar-minst-32-tecken-lang";
const NOW = 1_800_000_000_000;

describe("verifyPassword", () => {
  it("godkänner rätt lösenord", () => {
    expect(verifyPassword("hemligt", "hemligt")).toBe(true);
  });

  it("avvisar fel lösenord, även med annan längd", () => {
    expect(verifyPassword("hemligT", "hemligt")).toBe(false);
    expect(verifyPassword("hem", "hemligt")).toBe(false);
    expect(verifyPassword("", "hemligt")).toBe(false);
  });

  it("avvisar allt om inget lösenord är inställt", () => {
    expect(verifyPassword("", "")).toBe(false);
  });
});

describe("sessionstoken", () => {
  it("godkänner en ny token", () => {
    const token = createSessionToken(SECRET, NOW);
    expect(verifySessionToken(token, SECRET, NOW + 1000)).toBe(true);
  });

  it("avvisar en token efter 8 timmar", () => {
    const token = createSessionToken(SECRET, NOW);
    const later = NOW + SESSION_MAX_AGE_SECONDS * 1000;
    expect(verifySessionToken(token, SECRET, later)).toBe(false);
  });

  it("avvisar en token signerad med en annan hemlighet", () => {
    const token = createSessionToken("en-helt-annan-hemlighet-med-32-tecken!", NOW);
    expect(verifySessionToken(token, SECRET, NOW)).toBe(false);
  });

  it("avvisar en token där utgångstiden har ändrats", () => {
    const [, signature] = createSessionToken(SECRET, NOW).split(".");
    const forged = `${NOW + 365 * 24 * 60 * 60 * 1000}.${signature}`;
    expect(verifySessionToken(forged, SECRET, NOW)).toBe(false);
  });

  it("avvisar saknade och trasiga värden", () => {
    expect(verifySessionToken(undefined, SECRET, NOW)).toBe(false);
    expect(verifySessionToken("", SECRET, NOW)).toBe(false);
    expect(verifySessionToken("abc", SECRET, NOW)).toBe(false);
    expect(verifySessionToken("123.abc.def", SECRET, NOW)).toBe(false);
  });
});
