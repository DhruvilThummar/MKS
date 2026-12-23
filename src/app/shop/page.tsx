import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/catalog-browser";
import { JsonLd } from "@/components/json-ld";
import { CatalogRouteSkeleton } from "@/components/route-skeleton";
import { getPublishedProducts } from "@/lib/catalog-data";
import { getEcbEurToGbpRate } from "@/lib/currency-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const [{ products }, settings] = await Promise.all([
    getPublishedProducts(),
    getSiteSettings(),
  ]);
  const leadImage =
    products.find((p) => p.featured)?.images?.[0] || products[0]?.images?.[0];

  return buildPageMetadata({
    title: "Shop All Fine Jewelry",
    description:
      "Explore the curated MKS Fine Jewelry catalog across 18k and 14k gold rings, necklaces, earrings, bracelets, and bridal pieces.",
    path: "/shop",
    imageUrl: leadImage?.url,
    imageAlt: leadImage?.alt || "MKS Fine Jewelry catalog",
    brandName: settings.brandName,
  });
}

export default async function ShopPage() {
  const [{ products, isPreviewFallback }, settings, fx] = await Promise.all([
    getPublishedProducts(),
    getSiteSettings(),
    getEcbEurToGbpRate(),
  ]);

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: "Shop All Jewelry",
          description: "Explore fine jewelry by MKS Fine Jewelry.",
          path: "/shop",
          products,
          currency: settings.defaultCurrency,
          eurToGbpRate: fx.rate,
          brandName: settings.brandName,
        })}
      />
      <header className="border-b border-border pb-6 sm:pb-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
          Curated Catalog
        </p>
        <h1 className="mt-2 font-serif text-4xl tracking-[-0.03em] sm:mt-3 sm:text-5xl lg:text-6xl">
          The collection
        </h1>
        {isPreviewFallback && (
          <p className="mt-4 max-w-2xl border border-border bg-surface-alt px-4 py-3 text-xs leading-5 text-text-muted sm:mt-5 sm:text-sm sm:leading-6">
            Preview catalog: sample pieces are shown until live products are published in the admin catalog.
          </p>
        )}
      </header>
      <Suspense fallback={<CatalogRouteSkeleton />}>
        <CatalogBrowser products={products} basePath="/shop" placement="shop" />
      </Suspense>
    </main>
  );
}
