import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getPrismaClient } from "@/lib/prisma";

function csvCell(value: string | number): string {
  const raw = String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const session = await requireAdminApi("EDITOR");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const daysParam = Number(request.nextUrl.searchParams.get("days") ?? "30");
  const days = [7, 30, 90].includes(daysParam) ? daysParam : 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const prisma = getPrismaClient();
  if (!prisma) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  const [products, clicks, views] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null },
      select: { id: true, title: true, slug: true, status: true },
      orderBy: { title: "asc" },
    }),
    prisma.clickEvent.findMany({
      where: { isBot: false, createdAt: { gte: since } },
      select: { productId: true, sessionHash: true },
    }),
    prisma.pageView.findMany({
      where: { productId: { not: null }, createdAt: { gte: since } },
      select: { productId: true },
    }),
  ]);

  const clicksByProduct = new Map<string, Set<string>>();
  for (const click of clicks) {
    const set = clicksByProduct.get(click.productId) ?? new Set<string>();
    set.add(click.sessionHash ?? Math.random().toString());
    clicksByProduct.set(click.productId, set);
  }

  const viewsByProduct = new Map<string, number>();
  for (const view of views) {
    if (!view.productId) continue;
    viewsByProduct.set(view.productId, (viewsByProduct.get(view.productId) ?? 0) + 1);
  }

  const lines = [
    ["Product", "Slug", "Status", "Product Views", "Unique Etsy Outbound Clicks", "Outbound CTR (%)"].join(","),
  ];

  for (const product of products) {
    const productViews = viewsByProduct.get(product.id) ?? 0;
    const uniqueClicks = clicksByProduct.get(product.id)?.size ?? 0;
    const ctr = productViews > 0 ? ((uniqueClicks / productViews) * 100).toFixed(2) : "0.00";
    lines.push(
      [
        csvCell(product.title),
        csvCell(product.slug),
        csvCell(product.status),
        csvCell(productViews),
        csvCell(uniqueClicks),
        csvCell(ctr),
      ].join(","),
    );
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mks-analytics-${days}d.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
