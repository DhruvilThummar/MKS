import { after, NextRequest, NextResponse } from "next/server";
import { enqueueDeadLetterJob } from "@/lib/dlq";
import { addRedirectParams, isAllowlistedEtsyUrl, isValidProductSlug } from "@/lib/etsy";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";
import {
  createDailySessionHash,
  createRateLimitKey,
  getClientIp,
  getCountry,
  getDeviceType,
  getReferrerHost,
  isBotOrPrefetch,
  normalizePlacement,
  REDIRECT_RATE_LIMIT,
  REDIRECT_RATE_WINDOW_MS,
} from "@/lib/redirect-analytics";
import { getSiteSettings } from "@/lib/settings";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ productSlug: string }> },
) {
  const { productSlug } = await context.params;
  if (!isValidProductSlug(productSlug)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const prisma = getPrismaClient();
  const rateLimitSecret = process.env.RATE_LIMIT_SECRET;
  const analyticsHashSecret = process.env.ANALYTICS_HASH_SECRET;

  if (!prisma) {
    const [store, settings] = await Promise.all([
      readLocalStore(),
      getSiteSettings(),
    ]);
    const localProd = store.products.find(
      (p) => p.slug === productSlug && p.status === "PUBLISHED" && !p.deletedAt,
    );
    if (
      !localProd?.etsyUrl ||
      localProd.linkStatus === "UNAVAILABLE" ||
      !isAllowlistedEtsyUrl(localProd.etsyUrl, { allowShortlinks: settings.allowEtsyMe })
    ) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const placement = normalizePlacement(request.nextUrl.searchParams.get("placement"));
    const response = NextResponse.redirect(
      addRedirectParams(localProd.etsyUrl, placement),
      302,
    );
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }

  if (!rateLimitSecret || !analyticsHashSecret) {
    return unavailableResponse();
  }

  const ip = getClientIp(request);
  if (!ip) return unavailableResponse("Rate limiting is unavailable.");

  const now = new Date();
  const windowStart = new Date(
    Math.floor(now.getTime() / REDIRECT_RATE_WINDOW_MS) * REDIRECT_RATE_WINDOW_MS,
  );
  const rateLimitKey = createRateLimitKey(ip, rateLimitSecret);
  let bucket: { hits: number } | undefined;
  try {
    [bucket] = await prisma.$queryRaw<Array<{ hits: number }>>`
      INSERT INTO "RateLimitBucket" ("key", "windowStart", "hits")
      VALUES (${rateLimitKey}, ${windowStart}, 1)
      ON CONFLICT ("key", "windowStart")
      DO UPDATE SET "hits" = "RateLimitBucket"."hits" + 1
      RETURNING "hits"
    `;
  } catch (error) {
    console.error(
      "[etsy-redirect] Failed to update rate-limit bucket",
      error instanceof Error ? error.message : "Unknown database error",
    );
    return unavailableResponse("Temporarily unable to process redirect.");
  }

  if (!bucket || bucket.hits > REDIRECT_RATE_LIMIT) {
    const retryAfter = Math.max(
      1,
      Math.ceil((windowStart.getTime() + REDIRECT_RATE_WINDOW_MS - now.getTime()) / 1000),
    );
    const response = NextResponse.json({ error: "Too many requests" }, { status: 429 });
    response.headers.set("Retry-After", String(retryAfter));
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    return response;
  }

  const [product, settings] = await Promise.all([
    prisma.product.findFirst({
      where: { slug: productSlug, status: "PUBLISHED", deletedAt: null },
      select: { id: true, etsyUrl: true, linkStatus: true },
    }),
    getSiteSettings(),
  ]);

  if (
    !product?.etsyUrl ||
    product.linkStatus === "UNAVAILABLE" ||
    !isAllowlistedEtsyUrl(product.etsyUrl, { allowShortlinks: settings.allowEtsyMe })
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const userAgent = request.headers.get("user-agent") ?? "";
  const sessionHash = createDailySessionHash(ip, userAgent, analyticsHashSecret, now);
  const placement = normalizePlacement(request.nextUrl.searchParams.get("placement"));
  const isBot = isBotOrPrefetch(request);

  after(async () => {
    const clickPayload = {
      productId: product.id,
      placement,
      country: getCountry(request),
      referrerHost: getReferrerHost(request),
      deviceType: getDeviceType(userAgent),
      isBot,
      sessionHash,
    };
    try {
      await prisma.clickEvent.create({
        data: clickPayload,
      });
    } catch (error) {
      await enqueueDeadLetterJob({
        jobType: "click_event_record",
        payload: clickPayload,
        error,
      });
    }
  });

  const response = NextResponse.redirect(
    addRedirectParams(product.etsyUrl, placement),
    302,
  );
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}

function unavailableResponse(message = "Etsy redirects are not configured."): NextResponse {
  const response = NextResponse.json({ error: message }, { status: 503 });
  response.headers.set("Retry-After", "60");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}
