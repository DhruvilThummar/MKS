import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import type { NextRequest } from "next/server";

export const REDIRECT_RATE_LIMIT = 60;
export const REDIRECT_RATE_WINDOW_MS = 60_000;

const placements = new Set([
  "home_featured",
  "collection",
  "category",
  "shop",
  "product_page",
]);

export function normalizePlacement(value: string | null): string {
  return value && placements.has(value) ? value : "product_page";
}

export function isBotOrPrefetch(request: NextRequest): boolean {
  const userAgent = request.headers.get("user-agent") ?? "";
  const purpose = `${request.headers.get("purpose") ?? ""} ${request.headers.get("sec-purpose") ?? ""}`;

  return (
    /bot|crawler|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord/i.test(userAgent) ||
    /\bprefetch\b/i.test(purpose) ||
    request.headers.has("next-router-prefetch") ||
    request.headers.has("x-middleware-prefetch")
  );
}

export function getClientIp(request: NextRequest): string | null {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return realIp;

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (!forwardedFor) return null;

  const trustedProxyAddress = forwardedFor.split(",").map((part) => part.trim()).filter(Boolean).at(-1);
  return trustedProxyAddress && isIP(trustedProxyAddress) ? trustedProxyAddress : null;
}

export function createRateLimitKey(ip: string, secret: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  const dailySalt = createHmac("sha256", secret).update(day).digest();
  return createHmac("sha256", dailySalt).update(ip).digest("hex");
}

export function createDailySessionHash(
  ip: string,
  userAgent: string,
  secret: string,
  now = new Date(),
): string {
  const day = now.toISOString().slice(0, 10);
  const dailySalt = createHmac("sha256", secret).update(day).digest();
  return createHmac("sha256", dailySalt).update(`${ip}\n${userAgent}`).digest("hex");
}

export function getCountry(request: NextRequest): string | null {
  const country = request.headers.get("x-vercel-ip-country")?.toUpperCase();
  return country && /^[A-Z]{2}$/.test(country) ? country : null;
}

export function getReferrerHost(request: NextRequest): string | null {
  const referrer = request.headers.get("referer");
  if (!referrer) return null;

  try {
    return new URL(referrer).hostname.toLowerCase().slice(0, 255);
  } catch {
    return null;
  }
}

export function getDeviceType(userAgent: string): string {
  if (/ipad|tablet/i.test(userAgent)) return "tablet";
  if (/mobile|android|iphone/i.test(userAgent)) return "mobile";
  return "desktop";
}
