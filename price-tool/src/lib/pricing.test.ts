import { describe, expect, it } from "vitest";
import { calculateNewPrice, parsePercent } from "./pricing";

describe("parsePercent", () => {
  it("tolkar heltal, negativa tal och decimaler med punkt eller komma", () => {
    expect(parsePercent("10")).toBe(10);
    expect(parsePercent("-15")).toBe(-15);
    expect(parsePercent("2.5")).toBe(2.5);
    expect(parsePercent(" 2,5 ")).toBe(2.5);
  });

  it("avvisar tomt, text, 0 och värden utanför intervallet", () => {
    expect(parsePercent(undefined)).toBeNull();
    expect(parsePercent("")).toBeNull();
    expect(parsePercent("abc")).toBeNull();
    expect(parsePercent("0")).toBeNull();
    expect(parsePercent("-100")).toBeNull();
    expect(parsePercent("501")).toBeNull();
  });
});

describe("calculateNewPrice (procent)", () => {
  it("höjer priset", () => {
    expect(calculateNewPrice(200, { type: "percent", value: 10 })).toBe(220);
  });

  it("sänker priset med negativt värde", () => {
    expect(calculateNewPrice(200, { type: "percent", value: -25 })).toBe(150);
  });

  it("lämnar priset oförändrat vid 0 %", () => {
    expect(calculateNewPrice(349, { type: "percent", value: 0 })).toBe(349);
  });

  it("avrundar till hela kronor", () => {
    // 199 * 1,10 = 218,9 → 219
    expect(calculateNewPrice(199, { type: "percent", value: 10 })).toBe(219);
    // 199 * 0,90 = 179,1 → 179
    expect(calculateNewPrice(199, { type: "percent", value: -10 })).toBe(179);
  });

  it("avrundar jämna halvor uppåt utan flyttalsfel", () => {
    // 30 * 1,05 = 31,5 → 32
    expect(calculateNewPrice(30, { type: "percent", value: 5 })).toBe(32);
  });

  it("hanterar priser med ören från Shopify", () => {
    // 99,50 * 1,20 = 119,4 → 119
    expect(calculateNewPrice(99.5, { type: "percent", value: 20 })).toBe(119);
  });

  it("går aldrig under 1 kr", () => {
    expect(calculateNewPrice(10, { type: "percent", value: -99 })).toBe(1);
    expect(calculateNewPrice(10, { type: "percent", value: -100 })).toBe(1);
    expect(calculateNewPrice(10, { type: "percent", value: -150 })).toBe(1);
    expect(calculateNewPrice(1, { type: "percent", value: -40 })).toBe(1);
  });

  it("kastar fel vid ogiltig indata", () => {
    expect(() => calculateNewPrice(Number.NaN, { type: "percent", value: 10 })).toThrow();
    expect(() => calculateNewPrice(-5, { type: "percent", value: 10 })).toThrow();
    expect(() => calculateNewPrice(100, { type: "percent", value: Number.NaN })).toThrow();
  });
});
