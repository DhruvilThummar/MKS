import "server-only";
import { isPriceStale } from "@/lib/currency";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";

export async function getAdminDashboardData() {
  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    const activeProducts = store.products.filter((p) => !p.deletedAt);
    const publishedCount = activeProducts.filter((p) => p.status === "PUBLISHED").length;
    const draftCount = activeProducts.filter((p) => p.status === "DRAFT").length;

    return {
      publishedCount,
      draftCount,
      categoryCount: store.categories.length,
      collectionCount: store.collections.length,
      views30d: 0,
      uniqueSessions: 0,
      newInquiries: 0,
      totalInquiries: 0,
      topProducts: [],
      topCountries: [] as Array<[string, number]>,
      recentLogs: [],
      attentionItems: {
        brokenLinks: activeProducts.filter(
          (p) =>
            p.linkStatus === "BROKEN" ||
            p.linkStatus === "UNAVAILABLE" ||
            p.linkStatus === "INVALID_URL",
        ),
        stalePrices: activeProducts.filter(
          (p) => p.priceType !== "ON_ETSY" && isPriceStale(p.priceVerifiedAt),
        ),
        missingImages: activeProducts.filter((p) => p.images.length === 0),
        missingSeo: activeProducts.filter((p) => !p.seoTitle || !p.seoDescription),
      },
    };
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    publishedCount,
    draftCount,
    categoryCount,
    collectionCount,
    views30d,
    clicks30d,
    newInquiries,
    totalInquiries,
    products,
    recentLogs,
  ] = await Promise.all([
    prisma.product.count({ where: { status: "PUBLISHED", deletedAt: null } }),
    prisma.product.count({ where: { status: "DRAFT", deletedAt: null } }),
    prisma.category.count(),
    prisma.collection.count(),
    prisma.pageView.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.clickEvent.findMany({
      where: { isBot: false, createdAt: { gte: thirtyDaysAgo } },
      select: { productId: true, country: true, sessionHash: true },
    }),
    prisma.inquiry.count({ where: { status: "NEW" } }),
    prisma.inquiry.count(),
    prisma.product.findMany({
      where: { deletedAt: null, status: { not: "ARCHIVED" } },
      include: { images: { select: { id: true } } },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const uniqueSessions = new Set(
    clicks30d.map((c, idx) => `${c.productId}:${c.sessionHash ?? `anon-${idx}`}`),
  ).size;

  const clicksByProduct = new Map<string, number>();
  const clicksByCountry = new Map<string, number>();
  for (const c of clicks30d) {
    clicksByProduct.set(c.productId, (clicksByProduct.get(c.productId) ?? 0) + 1);
    const country = c.country || "Unknown";
    clicksByCountry.set(country, (clicksByCountry.get(country) ?? 0) + 1);
  }

  const productById = new Map(products.map((p) => [p.id, p]));
  const topProducts = [...clicksByProduct.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => ({ product: productById.get(id)!, count }))
    .filter((entry) => Boolean(entry.product));

  const topCountries = [...clicksByCountry.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const attentionItems = {
    brokenLinks: products.filter(
      (p) =>
        p.linkStatus === "BROKEN" ||
        p.linkStatus === "UNAVAILABLE" ||
        p.linkStatus === "INVALID_URL",
    ),
    stalePrices: products.filter(
      (p) => p.priceType !== "ON_ETSY" && isPriceStale(p.priceVerifiedAt),
    ),
    missingImages: products.filter((p) => p.images.length === 0),
    missingSeo: products.filter((p) => !p.seoTitle || !p.seoDescription),
  };

  return {
    publishedCount,
    draftCount,
    categoryCount,
    collectionCount,
    views30d,
    uniqueSessions,
    newInquiries,
    totalInquiries,
    topProducts,
    topCountries,
    recentLogs,
    attentionItems,
  };
}

export async function getAdminProductsList(status: string, q: string) {
  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    const catMap = new Map(store.categories.map((c) => [c.id, c]));
    const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;

    const filteredByStatus = store.products.filter((p) => {
      if (status === "TRASH") {
        return p.deletedAt && Date.parse(p.deletedAt) >= thirtyDaysAgoMs;
      }
      if (p.deletedAt) return false;
      if (status !== "ALL" && p.status !== status) return false;
      return true;
    });

    const query = q.trim().toLowerCase();
    const visible = filteredByStatus
      .filter((p) =>
        query
          ? p.title.toLowerCase().includes(query) ||
            p.slug.toLowerCase().includes(query)
          : true,
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || b.updatedAt.localeCompare(a.updatedAt))
      .map((p) => ({
        ...p,
        priceEUR: p.priceEUR !== null ? { toNumber: () => p.priceEUR! } : null,
        priceGBP: p.priceGBP !== null ? { toNumber: () => p.priceGBP! } : null,
        category: p.categoryId ? { name: catMap.get(p.categoryId)?.name ?? "—" } : null,
      }));

    return {
      visible,
      collections: store.collections,
    };
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [products, collections] = await Promise.all([
    prisma.product.findMany({
      where:
        status === "TRASH"
          ? { deletedAt: { gte: thirtyDaysAgo } }
          : {
              deletedAt: null,
              ...(status !== "ALL"
                ? { status: status as "DRAFT" | "PUBLISHED" | "ARCHIVED" }
                : {}),
            },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
      include: {
        category: { select: { name: true } },
        images: { select: { id: true, url: true }, orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.collection.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  const query = q.trim().toLowerCase();
  const visible = query
    ? products.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.slug.toLowerCase().includes(query),
      )
    : products;

  return { visible, collections };
}

export async function getAdminAnalyticsData(days: number) {
  const prisma = getPrismaClient();
  if (!prisma) return null;

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [products, clicks, views, inquiriesCount] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null },
      select: { id: true, title: true, slug: true },
    }),
    prisma.clickEvent.findMany({
      where: { isBot: false, createdAt: { gte: since } },
      select: {
        productId: true,
        country: true,
        referrerHost: true,
        deviceType: true,
        sessionHash: true,
      },
    }),
    prisma.pageView.findMany({
      where: { createdAt: { gte: since } },
      select: { productId: true, country: true, deviceType: true },
    }),
    prisma.inquiry.count({ where: { createdAt: { gte: since } } }),
  ]);

  const clicksByProduct = new Map<string, Set<string>>();
  const countries = new Map<string, number>();
  const referrers = new Map<string, number>();
  const devices = new Map<string, number>();

  clicks.forEach((click, idx) => {
    const set = clicksByProduct.get(click.productId) ?? new Set<string>();
    set.add(click.sessionHash ?? `anon-${idx}`);
    clicksByProduct.set(click.productId, set);

    const country = click.country || "Unknown";
    countries.set(country, (countries.get(country) ?? 0) + 1);

    const ref = click.referrerHost || "Direct / None";
    referrers.set(ref, (referrers.get(ref) ?? 0) + 1);

    const dev = click.deviceType || "desktop";
    devices.set(dev, (devices.get(dev) ?? 0) + 1);
  });

  const viewsByProduct = new Map<string, number>();
  for (const view of views) {
    if (!view.productId) continue;
    viewsByProduct.set(view.productId, (viewsByProduct.get(view.productId) ?? 0) + 1);
  }

  const totalUniqueClicks = [...clicksByProduct.values()].reduce(
    (sum, s) => sum + s.size,
    0,
  );
  const totalProductViews = [...viewsByProduct.values()].reduce(
    (sum, count) => sum + count,
    0,
  );
  const overallCtr =
    totalProductViews > 0
      ? ((totalUniqueClicks / totalProductViews) * 100).toFixed(2)
      : "0.00";

  const productRows = products
    .map((p) => {
      const pViews = viewsByProduct.get(p.id) ?? 0;
      const pClicks = clicksByProduct.get(p.id)?.size ?? 0;
      const ctr = pViews > 0 ? ((pClicks / pViews) * 100).toFixed(2) : "0.00";
      return { ...p, views: pViews, clicks: pClicks, ctr };
    })
    .sort((a, b) => b.clicks - a.clicks || b.views - a.views);

  return {
    totalViews: views.length,
    totalUniqueClicks,
    overallCtr,
    inquiriesCount,
    productRows,
    countries: [...countries.entries()].sort((a, b) => b[1] - a[1]),
    referrers: [...referrers.entries()].sort((a, b) => b[1] - a[1]),
    devices: [...devices.entries()].sort((a, b) => b[1] - a[1]),
  };
}
