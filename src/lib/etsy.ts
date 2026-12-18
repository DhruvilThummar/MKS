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

  const host = url.hostname.toLowerCase();
  if (host === "etsy.com" || host.endsWith(".etsy.com") || host === "www.etsy.com") {
    return true;
  }

  if (options.allowShortlinks && host === "etsy.me") {
    return true;
  }

  return false;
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
