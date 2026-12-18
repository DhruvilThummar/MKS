export type CurrencyCode = "EUR" | "GBP";
export type PriceBasis = "FIXED" | "FROM" | "INDICATIVE" | "ON_ETSY";

export const DEFAULT_CURRENCY: CurrencyCode = "EUR";
export const CURRENCY_COOKIE = "mks_currency";
export const INDICATIVE_PRICE_NOTE =
  "Prices shown are indicative. Final price, taxes, and shipping are confirmed at Etsy checkout.";

// Conservative fallback rate only used if ECB daily feed and DB cache are both unreachable
export const FALLBACK_EUR_TO_GBP_RATE = 0.855;

export function normalizeCurrency(value?: string | null): CurrencyCode {
  return value?.toUpperCase() === "GBP" ? "GBP" : "EUR";
}

export function resolveCurrencyFromLocale(
  countryCode?: string | null,
  cookieValue?: string | null,
  defaultCurrency: CurrencyCode = "EUR",
): CurrencyCode {
  if (cookieValue === "EUR" || cookieValue === "GBP") {
    return cookieValue;
  }
  if (countryCode?.toUpperCase() === "GB") {
    return "GBP";
  }
  return defaultCurrency;
}

/**
 * Parses the ECB daily XML feed for EUR -> GBP reference rate.
 */
export function parseEcbGbpRateFromXml(xml: string): number | null {
  const match = xml.match(/currency=['"]GBP['"]\s+rate=['"]([0-9]+(?:\.[0-9]+)?)/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0.2 && parsed < 5 ? parsed : null;
}

export type PriceInput = {
  priceType: "FIXED" | "FROM" | "ON_ETSY";
  priceEUR: number | null;
  priceGBP: number | null;
};

export type ResolvedPrice = {
  amount: number | null;
  currency: CurrencyCode;
  basis: PriceBasis;
  basisLabel: string;
  formatted: string;
};

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const locale = currency === "GBP" ? "en-GB" : "en-IE";
  const hasDecimals = Math.abs(amount - Math.round(amount)) > 0.001;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(amount);
}

export function resolveProductPrice(
  product: PriceInput,
  currency: CurrencyCode,
  eurToGbpRate = FALLBACK_EUR_TO_GBP_RATE,
): ResolvedPrice {
  if (
    product.priceType === "ON_ETSY" ||
    (product.priceEUR === null && product.priceGBP === null)
  ) {
    return {
      amount: null,
      currency,
      basis: "ON_ETSY",
      basisLabel: "Etsy",
      formatted: "View price on Etsy",
    };
  }

  if (currency === "EUR") {
    if (product.priceEUR !== null) {
      const basis: PriceBasis = product.priceType === "FROM" ? "FROM" : "FIXED";
      const prefix = basis === "FROM" ? "From " : "";
      return {
        amount: product.priceEUR,
        currency: "EUR",
        basis,
        basisLabel: basis === "FROM" ? "From" : "Fixed",
        formatted: `${prefix}${formatMoney(product.priceEUR, "EUR")}`,
      };
    }

    const derivedEur = Math.round((product.priceGBP! / eurToGbpRate) * 100) / 100;
    const prefix = product.priceType === "FROM" ? "From " : "";
    return {
      amount: derivedEur,
      currency: "EUR",
      basis: "INDICATIVE",
      basisLabel: "Indicative",
      formatted: `${prefix}${formatMoney(derivedEur, "EUR")}`,
    };
  }

  if (product.priceGBP !== null) {
    const basis: PriceBasis = product.priceType === "FROM" ? "FROM" : "FIXED";
    const prefix = basis === "FROM" ? "From " : "";
    return {
      amount: product.priceGBP,
      currency: "GBP",
      basis,
      basisLabel: basis === "FROM" ? "From" : "Fixed",
      formatted: `${prefix}${formatMoney(product.priceGBP, "GBP")}`,
    };
  }

  const derivedGbp = Math.round(product.priceEUR! * eurToGbpRate * 100) / 100;
  const prefix = product.priceType === "FROM" ? "From " : "";
  return {
    amount: derivedGbp,
    currency: "GBP",
    basis: "INDICATIVE",
    basisLabel: "Indicative",
    formatted: `${prefix}${formatMoney(derivedGbp, "GBP")}`,
  };
}

export function isPriceStale(
  priceVerifiedAt: Date | string | null | undefined,
  now = new Date(),
): boolean {
  if (!priceVerifiedAt) return true;
  const verifiedMs =
    typeof priceVerifiedAt === "string"
      ? Date.parse(priceVerifiedAt)
      : priceVerifiedAt.getTime();
  if (!Number.isFinite(verifiedMs)) return true;
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
  return now.getTime() - verifiedMs > ninetyDaysMs;
}
