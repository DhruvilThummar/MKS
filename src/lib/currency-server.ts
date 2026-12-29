import { cacheLife, cacheTag } from "next/cache";
import { cookies, headers } from "next/headers";
import {
  CURRENCY_COOKIE,
  FALLBACK_EUR_TO_GBP_RATE,
  parseEcbGbpRateFromXml,
  resolveCurrencyFromLocale,
  type CurrencyCode,
} from "@/lib/currency";
import { getPrismaClient } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

export async function getEcbEurToGbpRate(): Promise<{
  rate: number;
  source: "ecb" | "cache" | "fallback";
  fetchedAt: string;
}> {
  "use cache";
  cacheTag("fx-rates");
  cacheLife("days");

  const prisma = getPrismaClient();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(
      "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml",
      {
        signal: controller.signal,
        headers: { "User-Agent": "MKSFineJewelry/1.0 (+https://mksfinejewelry.com)" },
      },
    );
    clearTimeout(timeout);

    if (response.ok) {
      const xml = await response.text();
      const rate = parseEcbGbpRateFromXml(xml);
      if (rate) {
        const fetchedAt = new Date().toISOString();
        if (prisma) {
          await prisma.setting
            .upsert({
              where: { key: "fx_ecb_eur_gbp" },
              create: {
                key: "fx_ecb_eur_gbp",
                value: { rate, fetchedAt },
              },
              update: {
                value: { rate, fetchedAt },
              },
            })
            .catch(() => {});
        }
        return { rate, source: "ecb", fetchedAt };
      }
    }
  } catch {
    // Fall back to DB cache or static fallback below
  }

  if (prisma) {
    try {
      const cached = await prisma.setting.findUnique({
        where: { key: "fx_ecb_eur_gbp" },
      });
      const val = cached?.value as { rate?: number; fetchedAt?: string } | null;
      if (val && typeof val.rate === "number" && val.rate > 0) {
        return {
          rate: val.rate,
          source: "cache",
          fetchedAt: val.fetchedAt ?? cached?.updatedAt.toISOString() ?? new Date().toISOString(),
        };
      }
    } catch {
      return {
        rate: FALLBACK_EUR_TO_GBP_RATE,
        source: "fallback",
        fetchedAt: new Date().toISOString(),
      };
    }
  }

  return {
    rate: FALLBACK_EUR_TO_GBP_RATE,
    source: "fallback",
    fetchedAt: new Date().toISOString(),
  };
}

export async function getRequestCurrencyContext(): Promise<{
  currency: CurrencyCode;
  eurToGbpRate: number;
}> {
  const [cookieStore, headerStore, settings, fx] = await Promise.all([
    cookies(),
    headers(),
    getSiteSettings(),
    getEcbEurToGbpRate(),
  ]);

  const cookieValue = cookieStore.get(CURRENCY_COOKIE)?.value;
  const countryCode = headerStore.get("x-vercel-ip-country");
  const currency = resolveCurrencyFromLocale(
    countryCode,
    cookieValue,
    settings.defaultCurrency,
  );

  return {
    currency,
    eurToGbpRate: fx.rate,
  };
}
