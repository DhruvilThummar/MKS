import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { enqueueDeadLetterJob } from "@/lib/dlq";
import { getPrismaClient } from "@/lib/prisma";
import {
  createDailySessionHash,
  getClientIp,
  getCountry,
  getDeviceType,
  isBotOrPrefetch,
} from "@/lib/redirect-analytics";
import { checkRateLimit } from "@/lib/rate-limit";
import { BackpressureError, withBackpressure } from "@/lib/resilience";
import { assertSameOrigin } from "@/lib/security";
import { getSiteSettings } from "@/lib/settings";

const payloadSchema = z.object({
  path: z.string().min(1).max(300).startsWith("/"),
  referrer: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  if (isBotOrPrefetch(request)) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const ip = getClientIp(request) ?? "anonymous";
  const rate = await checkRateLimit({
    scope: "pageview",
    ip,
    limit: 120,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const parsed = payloadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const settings = await getSiteSettings();
  const consentCookie = request.cookies.get("mks_consent")?.value;
  let hasAnalyticsConsent = false;
  if (consentCookie) {
    try {
      const decoded = JSON.parse(decodeURIComponent(consentCookie)) as {
        analytics?: boolean;
      };
      hasAnalyticsConsent = decoded.analytics === true;
    } catch {
      hasAnalyticsConsent = false;
    }
  }

  if (settings.analyticsMode === "consent_only" && !hasAnalyticsConsent) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const prisma = getPrismaClient();
  if (!prisma) {
    return NextResponse.json({ ok: true });
  }

  const cleanPath = parsed.data.path.split("?")[0];
  let productId: string | null = null;
  if (cleanPath.startsWith("/products/")) {
    const slug = cleanPath.slice("/products/".length).split("/")[0];
    if (slug) {
      const product = await prisma.product.findFirst({
        where: { slug, status: "PUBLISHED", deletedAt: null },
        select: { id: true },
      });
      productId = product?.id ?? null;
    }
  }

  let referrerHost: string | null = null;
  if (parsed.data.referrer) {
    try {
      referrerHost = new URL(parsed.data.referrer).hostname.toLowerCase().slice(0, 255);
    } catch {
      referrerHost = null;
    }
  }

  const secret = process.env.ANALYTICS_HASH_SECRET;
  const sessionHash =
    secret && ip !== "anonymous"
      ? createDailySessionHash(ip, request.headers.get("user-agent") ?? "", secret)
      : null;

  try {
    const pageViewPayload = {
      path: cleanPath,
      productId,
      country: getCountry(request),
      referrerHost,
      deviceType: getDeviceType(request.headers.get("user-agent") ?? ""),
      sessionHash,
    };
    await withBackpressure("analytics_pageview", 40, () =>
      prisma.pageView
        .create({
          data: pageViewPayload,
        })
        .catch(async (error) => {
          await enqueueDeadLetterJob({
            jobType: "page_view_record",
            payload: pageViewPayload,
            error,
          });
        }),
    );
  } catch (error) {
    if (error instanceof BackpressureError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: { "Retry-After": String(error.retryAfterSeconds) } },
      );
    }
  }

  return NextResponse.json({ ok: true });
}
