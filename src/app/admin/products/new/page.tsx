import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireAdmin } from "@/lib/admin-auth";
import { extractEtsyListingId, extractTitleFromEtsyUrl } from "@/lib/etsy";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";
import { slugify } from "@/lib/security";

export default function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ etsyUrl?: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <NewProductContent searchParams={searchParams} />
    </Suspense>
  );
}

async function NewProductContent({
  searchParams,
}: {
  searchParams: Promise<{ etsyUrl?: string }>;
}) {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();
  const query = await searchParams;

  const initialEtsyUrl = query.etsyUrl?.trim() ?? "";
  const prefilledTitle = initialEtsyUrl
    ? extractTitleFromEtsyUrl(initialEtsyUrl) ?? ""
    : "";
  const prefilledListingId = initialEtsyUrl
    ? extractEtsyListingId(initialEtsyUrl) ?? ""
    : "";
  const prefilledSlug = prefilledTitle
    ? slugify(prefilledTitle)
    : prefilledListingId
      ? `piece-${prefilledListingId}`
      : "";

  const [categories, collections] = prisma
    ? await Promise.all([
        prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
        prisma.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
      ])
    : await readLocalStore().then((store) => [
        store.categories.map((c) => ({ id: c.id, name: c.name })),
        store.collections.map((c) => ({ id: c.id, name: c.name })),
      ]);

  return (
    <AdminShell session={session}>
      <ProductEditor
        categories={categories}
        collections={collections}
        initial={{
          title: prefilledTitle,
          slug: prefilledSlug,
          status: "DRAFT",
          description: "",
          metal: "",
          materialDetails: "",
          gemstones: "",
          customizationNotes: "",
          priceType: "ON_ETSY",
          priceEUR: null,
          priceGBP: null,
          markPriceVerified: false,
          markUnavailable: false,
          etsyUrl: initialEtsyUrl,
          etsyListingId: prefilledListingId,
          isFeatured: false,
          sortOrder: 0,
          categoryId: "",
          collectionIds: [],
          seoTitle: prefilledTitle,
          seoDescription: "",
          canonicalSlug: "",
          images: [],
        }}
      />
    </AdminShell>
  );
}
