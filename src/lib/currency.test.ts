import { describe, expect, it } from "vitest";
import {
  isPriceStale,
  parseEcbGbpRateFromXml,
  resolveCurrencyFromLocale,
  resolveProductPrice,
} from "./currency";

describe("currency and pricing helpers", () => {
  it("parses GBP rate from ECB daily XML", () => {
    const sampleXml = `
      <gesmes:Envelope>
        <Cube><Cube time="2026-12-15">
          <Cube currency="USD" rate="1.055"/>
          <Cube currency="GBP" rate="0.8342"/>
        </Cube></Cube>
      </gesmes:Envelope>
    `;
    expect(parseEcbGbpRateFromXml(sampleXml)).toBe(0.8342);
    expect(parseEcbGbpRateFromXml("<Cube/>")).toBeNull();
  });

  it("resolves locale and cookie currency preference", () => {
    expect(resolveCurrencyFromLocale("GB", null)).toBe("GBP");
    expect(resolveCurrencyFromLocale("DE", null)).toBe("EUR");
    expect(resolveCurrencyFromLocale("GB", "EUR")).toBe("EUR");
    expect(resolveCurrencyFromLocale("FR", "GBP")).toBe("GBP");
  });

  it("returns explicit prices as Fixed or From, and derives missing currencies as Indicative", () => {
    const fixed = resolveProductPrice(
      { priceType: "FIXED", priceEUR: 420, priceGBP: null },
      "EUR",
      0.85,
    );
    expect(fixed.basis).toBe("FIXED");
    expect(fixed.basisLabel).toBe("Fixed");
    expect(fixed.amount).toBe(420);

    const derivedGbp = resolveProductPrice(
      { priceType: "FIXED", priceEUR: 400, priceGBP: null },
      "GBP",
      0.85,
    );
    expect(derivedGbp.basis).toBe("INDICATIVE");
    expect(derivedGbp.basisLabel).toBe("Indicative");
    expect(derivedGbp.amount).toBe(340);

    const fromPrice = resolveProductPrice(
      { priceType: "FROM", priceEUR: 300, priceGBP: 260 },
      "GBP",
      0.85,
    );
    expect(fromPrice.basis).toBe("FROM");
    expect(fromPrice.formatted).toContain("From");

    const onEtsy = resolveProductPrice(
      { priceType: "ON_ETSY", priceEUR: 500, priceGBP: 420 },
      "EUR",
      0.85,
    );
    expect(onEtsy.amount).toBeNull();
    expect(onEtsy.formatted).toBe("View price on Etsy");
  });

  it("flags unverified or >90-day old prices as stale", () => {
    const now = new Date("2026-12-15T00:00:00Z");
    expect(isPriceStale(null, now)).toBe(true);
    expect(isPriceStale("2026-12-01T00:00:00Z", now)).toBe(false);
    expect(isPriceStale("2026-08-01T00:00:00Z", now)).toBe(true);
  });
});
