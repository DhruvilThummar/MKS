import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductEditor } from "@/components/admin/product-editor";
import { requireAdmin } from "@/lib/admin-auth";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <EditProductContent params={params} />
    </Suspense>
  );
}

async function EditProductContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdmin("EDITOR");
  const { id } = await params;
  const prisma = getPrismaClient();

  if (!prisma) {
    const store = await readLocalStore();
    const product = store.products.find((p) => p.id === id);
    if (!product) notFound();

    return (
      <AdminShell session={session}>
        <ProductEditor
          categories={store.categories.map((c) => ({ id: c.id, name: c.name }))}
          collections={store.collections.map((c) => ({ id: c.id, name: c.name }))}
          initial={{
            id: product.id,
            title: product.title,
            slug: product.slug,
            status: product.status,
            description: product.description,
            metal: product.metal ?? "",
            materialDetails: product.materialDetails ?? "",
            gemstones: product.gemstones ?? "",
            customizationNotes: product.customizationNotes ?? "",
            priceType: product.priceType,
            priceEUR: product.priceEUR,
            priceGBP: product.priceGBP,
            markPriceVerified: false,
            markUnavailable: product.linkStatus === "UNAVAILABLE",
            etsyUrl: product.etsyUrl ?? "",
            etsyListingId: product.etsyListingId ?? "",
            isFeatured: product.isFeatured,
            sortOrder: product.sortOrder,
            categoryId: product.categoryId ?? "",
            collectionIds: product.collectionIds,
            seoTitle: product.seoTitle ?? "",
            seoDescription: product.seoDescription ?? "",
            canonicalSlug: product.canonicalSlug ?? "",
            images: product.images.map((img) => ({
              url: img.url,
              publicId: img.publicId,
              alt: img.alt,
              focalX: img.focalX,
              focalY: img.focalY,
              rightsConfirmed: img.rightsConfirmed,
            })),
            linkStatus: product.linkStatus,
            linkCheckedAt: product.linkCheckedAt,
            priceVerifiedAt: product.priceVerifiedAt,
          }}
        />
      </AdminShell>
    );
  }

  const [product, categories, collections] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        collections: true,
      },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!product) notFound();

  return (
    <AdminShell session={session}>
      <ProductEditor
        categories={categories}
        collections={collections}
        initial={{
          id: product.id,
          title: product.title,
          slug: product.slug,
          status: product.status,
          description: product.description,
          metal: product.metal ?? "",
          materialDetails: product.materialDetails ?? "",
          gemstones: product.gemstones ?? "",
          customizationNotes: product.customizationNotes ?? "",
          priceType: product.priceType,
          priceEUR: product.priceEUR ? product.priceEUR.toNumber() : null,
          priceGBP: product.priceGBP ? product.priceGBP.toNumber() : null,
          markPriceVerified: false,
          markUnavailable: product.linkStatus === "UNAVAILABLE",
          etsyUrl: product.etsyUrl ?? "",
          etsyListingId: product.etsyListingId ?? "",
          isFeatured: product.isFeatured,
          sortOrder: product.sortOrder,
          categoryId: product.categoryId ?? "",
          collectionIds: product.collections.map((c) => c.collectionId),
          seoTitle: product.seoTitle ?? "",
          seoDescription: product.seoDescription ?? "",
          canonicalSlug: product.canonicalSlug ?? "",
          images: product.images.map((img) => ({
            url: img.url,
            publicId: img.publicId,
            alt: img.alt,
            focalX: img.focalX,
            focalY: img.focalY,
            rightsConfirmed: img.rightsConfirmed,
          })),
          linkStatus: product.linkStatus,
          linkCheckedAt: product.linkCheckedAt?.toISOString() ?? null,
          priceVerifiedAt: product.priceVerifiedAt?.toISOString() ?? null,
        }}
      />
    </AdminShell>
  );
}
