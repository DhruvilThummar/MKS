import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/catalog-browser";
import { JsonLd } from "@/components/json-ld";
import { CatalogRouteSkeleton } from "@/components/route-skeleton";
import {
  getCategoryDetails,
  getPublishedCategories,
  resolveSlugRedirect,
} from "@/lib/catalog-data";
import { getEcbEurToGbpRate } from "@/lib/currency-server";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export async function generateStaticParams() {
  const categories = await getPublishedCategories();
  if (categories.length === 0) {
    return [{ slug: "__placeholder__" }];
  }
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [{ slug }, settings] = await Promise.all([params, getSiteSettings()]);
  const { category } = await getCategoryDetails(slug);
  if (!category) return { title: "Category not found" };

  return buildPageMetadata({
    title: category.seoTitle || category.name,
    description:
      category.seoDescription ||
      category.description ||
      `Explore ${category.name} fine jewelry crafted by ${settings.brandName}.`,
    path: `/category/${category.slug}`,
    imageUrl: category.imageUrl || undefined,
    imageAlt: category.name,
    brandName: settings.brandName,
  });
}

export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<CatalogRouteSkeleton />}>
      <CategoryDetails params={params} />
    </Suspense>
  );
}

async function CategoryDetails({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    notFound();
  }
  const [{ category, products }, settings, fx] = await Promise.all([
    getCategoryDetails(slug),
    getSiteSettings(),
    getEcbEurToGbpRate(),
  ]);

  if (!category) {
    const targetSlug = await resolveSlugRedirect("category", slug);
    if (targetSlug) {
      permanentRedirect(`/category/${targetSlug}`);
    }
    notFound();
  }

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
          { name: category.name, path: `/category/${category.slug}` },
        ])}
      />
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: category.name,
          description:
            category.description ??
            `Shop ${settings.brandName} ${category.name.toLowerCase()}.`,
          path: `/category/${category.slug}`,
          products,
          currency: settings.defaultCurrency,
          eurToGbpRate: fx.rate,
          brandName: settings.brandName,
        })}
      />
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
        Category
      </p>
      <h1 className="mt-2 font-serif text-4xl tracking-[-0.03em] sm:mt-3 sm:text-5xl lg:text-6xl">
        {category.name}
      </h1>
      {category.description && (
        <p className="mt-3.5 max-w-xl text-sm leading-6 text-text-muted sm:mt-5 sm:text-base sm:leading-7">
          {category.description}
        </p>
      )}
      <CatalogBrowser
        products={products}
        basePath={`/category/${category.slug}`}
        placement="category"
        hideCategoryFilter
      />
    </main>
  );
}
