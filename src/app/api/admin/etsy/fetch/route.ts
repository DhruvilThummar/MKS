import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  EtsySecurityError,
  extractEtsyListingId,
  extractTitleFromEtsyUrl,
  isAllowlistedEtsyUrl,
  readBoundedResponseText,
  safeFetchEtsyUrl,
} from "@/lib/etsy";
import { parseIdempotencyKey, runIdempotentRequest } from "@/lib/idempotency";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/redirect-analytics";
import { assertSameOrigin, slugify } from "@/lib/security";
import { getSiteSettings } from "@/lib/settings";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function extractMetaContent(html: string, nameOrProp: string): string | null {
  const pattern = new RegExp(
    `<meta[^>]+(?:property|name)=["']${nameOrProp}["'][^>]+content=["']([^"']+)["']`,
    "i",
  );
  const reversePattern = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${nameOrProp}["']`,
    "i",
  );
  const match = html.match(pattern) ?? html.match(reversePattern);
  return match ? decodeHtmlEntities(match[1]) : null;
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const session = await requireAdminApi("EDITOR");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request) ?? session.userId;
  const rate = await checkRateLimit({
    scope: "admin_etsy_fetch",
    ip,
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many Etsy metadata requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const body = (await request.json().catch(() => null)) as { url?: string } | null;
  const rawUrl = body?.url?.trim() ?? "";

  const settings = await getSiteSettings();
  if (!rawUrl || !isAllowlistedEtsyUrl(rawUrl, { allowShortlinks: settings.allowEtsyMe })) {
    return NextResponse.json(
      { error: "Please enter a valid HTTPS Etsy URL (etsy.com)." },
      { status: 400 },
    );
  }

  const etsyListingId = extractEtsyListingId(rawUrl);
  const urlTitle = extractTitleFromEtsyUrl(rawUrl);
  const fallbackSlug = urlTitle ? slugify(urlTitle) : etsyListingId ? `piece-${etsyListingId}` : "";
  const idempotencyKey =
    parseIdempotencyKey(request) ?? `url:${rawUrl}`;

  const { result: payload, deduplicated } = await runIdempotentRequest(
    `etsy-fetch:${session.userId}`,
    idempotencyKey,
    async () => {
      try {
        const { response: res } = await safeFetchEtsyUrl(rawUrl, {
          allowShortlinks: settings.allowEtsyMe,
          method: "GET",
          timeoutMs: 4500,
          maxRedirects: 3,
          headers: {
            "User-Agent": "MKSFineJewelry-AdminImporter/1.0 (+https://mksfinejewelry.com)",
            Accept: "text/html,application/xhtml+xml",
          },
        });

        if (!res.ok) {
          return {
            status: 200,
            body: {
              ok: true,
              partial: true,
              etsyListingId,
              title: urlTitle,
              slug: fallbackSlug,
              message: `Etsy returned HTTP ${res.status}. Pre-filled listing ID and title from your URL—upload or confirm images below.`,
            },
          };
        }

        const html = await readBoundedResponseText(res, 512 * 1024);
        const ogTitle = extractMetaContent(html, "og:title");
        const cleanTitle = ogTitle
          ? ogTitle.replace(/\s*-\s*Etsy.*$/i, "").trim()
          : urlTitle;
        const description =
          extractMetaContent(html, "og:description") ??
          extractMetaContent(html, "description");
        const ogImage = extractMetaContent(html, "og:image");
        const priceAmountRaw = extractMetaContent(html, "product:price:amount");
        const priceCurrency = extractMetaContent(html, "product:price:currency");
        const parsedPrice = priceAmountRaw ? Number(priceAmountRaw) : null;

        return {
          status: 200,
          body: {
            ok: true,
            partial: false,
            etsyListingId,
            title: cleanTitle ?? urlTitle,
            slug: cleanTitle ? slugify(cleanTitle) : fallbackSlug,
            description: description ?? null,
            imageUrl: ogImage ?? null,
            priceAmount: parsedPrice && Number.isFinite(parsedPrice) ? parsedPrice : null,
            priceCurrency: priceCurrency?.toUpperCase() ?? null,
            message: "Fetched public listing details from Etsy. Please verify image rights and pricing before publishing.",
          },
        };
      } catch (error) {
        if (error instanceof EtsySecurityError) {
          return {
            status: 400,
            body: { error: "Etsy URL redirected to a disallowed host and was blocked." },
          };
        }
        return {
          status: 200,
          body: {
            ok: true,
            partial: true,
            etsyListingId,
            title: urlTitle,
            slug: fallbackSlug,
            message: "Could not reach Etsy directly. Pre-filled listing ID and title from your URL.",
          },
        };
      }
    },
    60_000,
  );

  return NextResponse.json(
    deduplicated ? { ...payload.body, deduplicated: true } : payload.body,
    { status: payload.status },
  );
}
