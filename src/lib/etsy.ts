export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidProductSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 200 && SLUG_PATTERN.test(slug);
}

export function isAllowlistedEtsyUrl(
  value: string,
  options: { allowShortlinks?: boolean } = {},
): boolean {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (url.protocol !== "https:") {
    return false;
  }

  if (url.username || url.password || url.port) {
    return false;
  }

  const host = url.hostname.toLowerCase();
  if (host === "etsy.com" || host.endsWith(".etsy.com") || host === "www.etsy.com") {
    return true;
  }

  if (options.allowShortlinks && host === "etsy.me") {
    return true;
  }

  return false;
}

export class EtsySecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EtsySecurityError";
  }
}

export async function safeFetchEtsyUrl(
  rawUrl: string,
  options: {
    allowShortlinks?: boolean;
    method?: "GET" | "HEAD";
    timeoutMs?: number;
    headers?: HeadersInit;
    maxRedirects?: number;
  } = {},
): Promise<{ response: Response; finalUrl: string }> {
  const allowShortlinks = options.allowShortlinks ?? false;
  const maxRedirects = options.maxRedirects ?? 3;
  const timeoutMs = options.timeoutMs ?? 5000;
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    if (!isAllowlistedEtsyUrl(currentUrl, { allowShortlinks })) {
      throw new EtsySecurityError("Blocked non-allowlisted Etsy target or redirect URL.");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(currentUrl, {
        method: options.method ?? "GET",
        redirect: "manual",
        cache: "no-store",
        signal: controller.signal,
        headers: options.headers,
      });

      const isRedirect = response.status >= 300 && response.status < 400;
      const location = response.headers.get("location");
      if (isRedirect && location) {
        if (hop === maxRedirects) {
          throw new EtsySecurityError("Too many Etsy redirects.");
        }
        let nextUrl: string;
        try {
          nextUrl = new URL(location, currentUrl).toString();
        } catch {
          throw new EtsySecurityError("Invalid Etsy redirect location.");
        }
        currentUrl = nextUrl;
        continue;
      }

      return { response, finalUrl: currentUrl };
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new EtsySecurityError("Too many Etsy redirects.");
}

export async function readBoundedResponseText(
  response: Response,
  maxBytes = 512 * 1024,
): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const chunks: string[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    if (totalBytes + value.byteLength > maxBytes) {
      const allowed = maxBytes - totalBytes;
      if (allowed > 0) {
        chunks.push(decoder.decode(value.subarray(0, allowed), { stream: true }));
      }
      await reader.cancel().catch(() => undefined);
      break;
    }

    totalBytes += value.byteLength;
    chunks.push(decoder.decode(value, { stream: true }));
  }

  chunks.push(decoder.decode());
  return chunks.join("");
}

export function extractEtsyListingId(value: string): string | null {
  try {
    const url = new URL(value);
    const match = url.pathname.match(/\/listing\/(\d{6,15})/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function extractTitleFromEtsyUrl(value: string): string | null {
  try {
    const url = new URL(value);
    const match = url.pathname.match(/\/listing\/\d{6,15}\/([^/?#]+)/);
    if (!match) return null;
    const words = decodeURIComponent(match[1])
      .replace(/[-_]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length === 0) return null;
    return words
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  } catch {
    return null;
  }
}

export function addRedirectParams(value: string, placement: string): string {
  const url = new URL(value);
  url.searchParams.set("utm_source", "mks_website");
  url.searchParams.set("utm_medium", "product_catalog");
  url.searchParams.set("utm_campaign", placement);
  return url.toString();
}
