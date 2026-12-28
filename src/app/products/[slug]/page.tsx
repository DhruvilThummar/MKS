import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Suspense } from "react";
import { ExternalArrow } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ProductPriceDisplay } from "@/components/product-price-display";
import { CatalogRouteSkeleton } from "@/components/route-skeleton";
import {
  getDraftProductForPreview,
  getPublishedProductBySlug,
  getPublishedProducts,
  resolveSlugRedirect,
} from "@/lib/catalog-data";
import { resolveProductPrice } from "@/lib/currency";
import { getEcbEurToGbpRate } from "@/lib/currency-server";
import { verifyDraftPreviewToken } from "@/lib/security";
import { buildBreadcrumbJsonLd, buildProductJsonLd } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export async function generateStaticParams() {
  const { products } = await getPublishedProducts();
  if (products.length === 0) {
    return [{ slug: "__placeholder__" }];
  }
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    return {
      title: "Product not found",
      robots: { index: false, follow: false },
    };
  }

  const [query, settings, fx] = await Promise.all([
    searchParams,
    getSiteSettings(),
    getEcbEurToGbpRate(),
  ]);

  const previewSecret = process.env.DRAFT_PREVIEW_SECRET;
  const isPreview =
    Boolean(query.preview && previewSecret) &&
    verifyDraftPreviewToken(query.preview!, slug, previewSecret!);

  const product = isPreview
    ? await getDraftProductForPreview(slug)
    : (await getPublishedProductBySlug(slug)).product;

  if (!product) return { title: "Product not found" };

  const title = product.seoTitle || product.title;
  const description = product.seoDescription || product.description;
  const primaryImage = product.images?.[0]?.url;
  const resolved = resolveProductPrice(
    product,
    settings.defaultCurrency,
    fx.rate,
  );

  const other: Record<string, string> = {
    "og:type": "product",
  };
  if (resolved.amount !== null) {
    other["product:price:amount"] = resolved.amount.toFixed(2);
    other["product:price:currency"] = resolved.currency;
  }

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      ...(primaryImage ? { images: [primaryImage] } : {}),
    },
    other,
  };
}

export default function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  return (
    <Suspense fallback={<CatalogRouteSkeleton detail />}>
      <ProductDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductDetails({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    notFound();
  }

  const [query, settings, fx, allCatalog] = await Promise.all([
    searchParams,
    getSiteSettings(),
    getEcbEurToGbpRate(),
    getPublishedProducts(),
  ]);

  const previewSecret = process.env.DRAFT_PREVIEW_SECRET;
  const isPreview =
    Boolean(query.preview && previewSecret) &&
    verifyDraftPreviewToken(query.preview!, slug, previewSecret!);

  const product = isPreview
    ? await getDraftProductForPreview(slug)
    : (await getPublishedProductBySlug(slug)).product;

  if (!product) {
    const redirectedSlug = await resolveSlugRedirect("product", slug);
    if (redirectedSlug) {
      permanentRedirect(`/products/${redirectedSlug}`);
    }
    notFound();
  }

  const isAvailable =
    Boolean(product.etsyUrl) && product.linkStatus !== "UNAVAILABLE";

  if (!isPreview) {
    if (isAvailable) {
      redirect(`/go/${product.slug}?placement=product_page`);
    }
    redirect(`/shop?product=${encodeURIComponent(product.slug)}`);
  }

  const related = allCatalog.products
    .filter((item) => item.slug !== product.slug)
    .sort((a, b) => {
      const aMatch =
        a.category === product.category ||
        a.collections?.some((c) =>
          product.collections?.some((pc) => pc.slug === c.slug),
        );
      const bMatch =
        b.category === product.category ||
        b.collections?.some((c) =>
          product.collections?.some((pc) => pc.slug === c.slug),
        );
      return Number(Boolean(bMatch)) - Number(Boolean(aMatch));
    })
    .slice(0, 4);

  const breadcrumbItems = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    ...(product.categorySlug
      ? [{ name: product.category, path: `/category/${product.categorySlug}` }]
      : []),
    { name: product.title, path: `/products/${product.slug}` },
  ];

  return (
    <main className="mx-auto max-w-[1280px] px-6 pb-24 pt-10 lg:px-10 lg:py-16">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbItems)} />
      <JsonLd
        data={buildProductJsonLd({
          product,
          currency: settings.defaultCurrency,
          eurToGbpRate: fx.rate,
          brandName: settings.brandName,
        })}
      />

      {isPreview && (
        <div className="mb-6 border border-text bg-surface-alt px-4 py-3 text-xs font-medium text-text">
          Draft preview mode — this page is visible via a signed, expiring preview link and is not indexed.
        </div>
      )}

      <nav className="mb-6 text-xs text-text-muted" aria-label="Breadcrumb">
        <Link href="/shop" className="hover:underline underline-offset-4">
          Shop
        </Link>
        {product.categorySlug && (
          <>
            <span className="mx-2">/</span>
            <Link
              href={`/category/${product.categorySlug}`}
              className="hover:underline underline-offset-4"
            >
              {product.category}
            </Link>
          </>
        )}
        <span className="mx-2">/</span>
        <span className="text-text">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.12fr_.88fr]">
        <ProductGallery images={product.images ?? []} title={product.title} />

        <div className="lg:pl-6 lg:pt-4">
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">
            {product.category}
          </p>
          <h1 className="mt-3 max-w-[16ch] font-serif text-4xl leading-[1.02] tracking-[-0.025em] sm:text-5xl">
            {product.title}
          </h1>

          <ProductPriceDisplay product={product} />

          <p className="mt-6 whitespace-pre-line text-base leading-7 text-text-muted">
            {product.description}
          </p>

          <dl className="mt-8 border-y border-border">
            <div className="flex justify-between gap-4 border-b border-border py-4 text-sm">
              <dt className="text-text-muted">Metal</dt>
              <dd className="text-right">
                {product.metal ?? "Details pending verification"}
              </dd>
            </div>
            {product.materialDetails && (
              <div className="flex justify-between gap-4 border-b border-border py-4 text-sm">
                <dt className="text-text-muted">Material Details</dt>
                <dd className="max-w-xs text-right">{product.materialDetails}</dd>
              </div>
            )}
            {product.gemstones && (
              <div className="flex justify-between gap-4 border-b border-border py-4 text-sm">
                <dt className="text-text-muted">Gemstones</dt>
                <dd className="max-w-xs text-right">{product.gemstones}</dd>
              </div>
            )}
            {product.customizationNotes && (
              <div className="flex justify-between gap-4 border-b border-border py-4 text-sm">
                <dt className="text-text-muted">Customization</dt>
                <dd className="max-w-xs text-right">
                  {product.customizationNotes}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4 py-4 text-sm">
              <dt className="text-text-muted">Category</dt>
              <dd>
                {product.categorySlug ? (
                  <Link
                    href={`/category/${product.categorySlug}`}
                    className="underline decoration-border underline-offset-4 hover:decoration-text"
                  >
                    {product.category}
                  </Link>
                ) : (
                  product.category
                )}
              </dd>
            </div>
          </dl>

          {product.collections && product.collections.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {product.collections.map((col) => (
                <Link
                  key={col.slug}
                  href={`/collections/${col.slug}`}
                  className="inline-flex min-h-9 items-center border border-border px-3 text-xs text-text-muted transition-colors hover:border-text hover:text-text"
                >
                  {col.name}
                </Link>
              ))}
            </div>
          )}

          {isAvailable ? (
            <div className="mt-8">
              <a
                href={`/go/${product.slug}?placement=product_page`}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 bg-text px-6 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                View &amp; Buy on Etsy
                <ExternalArrow />
              </a>
              <p className="mt-3 text-center text-xs text-text-muted">
                You&apos;ll complete your purchase securely on our Etsy store.
              </p>
            </div>
          ) : (
            <div className="mt-8 border border-border bg-surface-alt p-5 text-center">
              <p className="text-sm font-medium text-text">
                Currently unavailable on Etsy
              </p>
              <p className="mt-1.5 text-xs text-text-muted">
                This piece is not currently open for purchase on Etsy.
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-flex min-h-11 items-center border-b border-text text-xs font-medium"
              >
                Explore available pieces
              </Link>
            </div>
          )}

          <div className="mt-8 border-t border-border pt-6 text-xs leading-5 text-text-muted">
            Looking for a custom stone, engraving, or sizing adjustment?{" "}
            <Link href="/bespoke" className="text-text underline underline-offset-4">
              Start a bespoke inquiry
            </Link>
            .
          </div>
        </div>
      </div>

      {/* Sticky mobile Etsy CTA */}
      {isAvailable && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/95 p-3 backdrop-blur lg:hidden">
          <a
            href={`/go/${product.slug}?placement=product_page`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 bg-text px-5 text-sm font-medium text-white"
          >
            View &amp; Buy on Etsy
            <ExternalArrow />
          </a>
        </div>
      )}

      {related.length > 0 && (
        <section className="mt-20 border-t border-border pt-10">
          <h2 className="font-serif text-4xl tracking-[-0.02em]">
            Related pieces
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard
                key={item.slug}
                product={item}
                placement="product_page"
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
