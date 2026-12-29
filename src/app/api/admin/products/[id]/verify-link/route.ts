import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { recordAuditLog, requireAdminApi } from "@/lib/admin-auth";
import {
  EtsySecurityError,
  isAllowlistedEtsyUrl,
  safeFetchEtsyUrl,
} from "@/lib/etsy";
import { readLocalStore, writeLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/redirect-analytics";
import { assertSameOrigin } from "@/lib/security";
import { getSiteSettings } from "@/lib/settings";

async function probeEtsyReachability(
  etsyUrl: string,
  allowShortlinks: boolean,
): Promise<{ linkStatus: string; message: string }> {
  try {
    const { response: res } = await safeFetchEtsyUrl(etsyUrl, {
      allowShortlinks,
      method: "HEAD",
      timeoutMs: 5000,
      maxRedirects: 3,
      headers: {
        "User-Agent": "MKSFineJewelry-LinkVerifier/1.0 (+https://mksfinejewelry.com)",
      },
    });

    if (res.ok || (res.status >= 300 && res.status < 400)) {
      return { linkStatus: "OK", message: `Verified reachable (HTTP ${res.status}).` };
    }
    if (res.status === 404 || res.status === 410) {
      return { linkStatus: "BROKEN", message: `Listing returned HTTP ${res.status}.` };
    }
    if (res.status === 403 || res.status === 429) {
      // PRD 6.4: treat 403/429 as inconclusive, never auto-unpublish
      return {
        linkStatus: "INCONCLUSIVE",
        message: `Could not verify (Etsy returned HTTP ${res.status}).`,
      };
    }
    return {
      linkStatus: "INCONCLUSIVE",
      message: `Could not verify (HTTP ${res.status}).`,
    };
  } catch (error) {
    if (error instanceof EtsySecurityError) {
      return {
        linkStatus: "INVALID_URL",
        message: "URL redirected outside the Etsy allowlist and was blocked.",
      };
    }
    return {
      linkStatus: "INCONCLUSIVE",
      message: "Could not verify (network timeout or blocked).",
    };
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const session = await requireAdminApi("EDITOR");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request) ?? session.userId;
  const rate = await checkRateLimit({
    scope: "admin_verify_link",
    ip,
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many link verification requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { id } = await context.params;
  const prisma = getPrismaClient();
  const settings = await getSiteSettings();

  if (!prisma) {
    const store = await readLocalStore();
    const localProd = store.products.find((p) => p.id === id);
    if (!localProd) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (
      !localProd.etsyUrl ||
      !isAllowlistedEtsyUrl(localProd.etsyUrl, { allowShortlinks: settings.allowEtsyMe })
    ) {
      const nextProducts = store.products.map((p) =>
        p.id === id
          ? { ...p, linkStatus: "INVALID_URL", linkCheckedAt: new Date().toISOString() }
          : p,
      );
      await writeLocalStore({ ...store, products: nextProducts });
      return NextResponse.json({
        linkStatus: "INVALID_URL",
        message: "URL is missing or not on the Etsy allowlist.",
      });
    }

    const { linkStatus, message } = await probeEtsyReachability(
      localProd.etsyUrl,
      settings.allowEtsyMe,
    );

    const nowIso = new Date().toISOString();
    const nextProducts = store.products.map((p) =>
      p.id === id ? { ...p, linkStatus, linkCheckedAt: nowIso } : p,
    );
    await writeLocalStore({ ...store, products: nextProducts });
    revalidateTag("products", "max");
    return NextResponse.json({
      linkStatus,
      linkCheckedAt: nowIso,
      message,
    });
  }

  const product = await prisma.product.findUnique({ where: { id } });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  if (
    !product.etsyUrl ||
    !isAllowlistedEtsyUrl(product.etsyUrl, { allowShortlinks: settings.allowEtsyMe })
  ) {
    await prisma.product.update({
      where: { id },
      data: { linkStatus: "INVALID_URL", linkCheckedAt: new Date() },
    });
    return NextResponse.json({
      linkStatus: "INVALID_URL",
      message: "URL is missing or not on the Etsy allowlist.",
    });
  }

  const { linkStatus, message } = await probeEtsyReachability(
    product.etsyUrl,
    settings.allowEtsyMe,
  );

  const now = new Date();
  await prisma.product.update({
    where: { id },
    data: {
      linkStatus,
      linkCheckedAt: now,
    },
  });

  await recordAuditLog({
    userId: session.userId,
    action: "VERIFY_LINK",
    entity: "Product",
    entityId: id,
    diff: { linkStatus, etsyUrl: product.etsyUrl },
  });

  revalidateTag("products", "max");

  return NextResponse.json({
    linkStatus,
    linkCheckedAt: now.toISOString(),
    message,
  });
}
