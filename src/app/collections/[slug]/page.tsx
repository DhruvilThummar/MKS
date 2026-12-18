import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/catalog-browser";
import { JsonLd } from "@/components/json-ld";
import { CatalogRouteSkeleton } from "@/components/route-skeleton";
import {
  getCollectionDetails,
  getPublishedCollections,
  resolveSlugRedirect,
} from "@/lib/catalog-data";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/seo";

export async function generateStaticParams() {
  const collections = await getPublishedCollections();
  return collections.map((collection) => ({ slug: collection.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { collection } = await getCollectionDetails(slug);
  if (!collection) return { title: "Collection not found" };

  return {
    title: collection.seoTitle || collection.name,
    description:
      collection.seoDescription ||
      collection.description ||
      `Explore ${collection.name} by MKS Fine Jewelry.`,
    alternates: {
      canonical: `/collections/${collection.slug}`,
    },
    openGraph: {
      title: collection.seoTitle || collection.name,
      description:
        collection.seoDescription ||
        collection.description ||
        `Explore ${collection.name} by MKS Fine Jewelry.`,
      ...(collection.bannerUrl ? { images: [collection.bannerUrl] } : {}),
    },
  };
}

export default function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<CatalogRouteSkeleton />}>
      <CollectionDetails params={params} />
    </Suspense>
  );
}

async function CollectionDetails({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { collection, products } = await getCollectionDetails(slug);

  if (!collection) {
    const targetSlug = await resolveSlugRedirect("collection", slug);
    if (targetSlug) {
      permanentRedirect(`/collections/${targetSlug}`);
    }
    notFound();
  }

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
          { name: collection.name, path: `/collections/${collection.slug}` },
        ])}
      />
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: collection.name,
          description:
            collection.description ??
            `Explore ${collection.name} by MKS Fine Jewelry.`,
          path: `/collections/${collection.slug}`,
          products,
        })}
      />
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
        Collection
      </p>
      <h1 className="mt-2 font-serif text-4xl tracking-[-0.03em] sm:mt-3 sm:text-5xl lg:text-6xl">
        {collection.name}
      </h1>
      {collection.description && (
        <p className="mt-3.5 max-w-xl text-sm leading-6 text-text-muted sm:mt-5 sm:text-base sm:leading-7">
          {collection.description}
        </p>
      )}
      <CatalogBrowser
        products={products}
        basePath={`/collections/${collection.slug}`}
        placement="collection"
        hideCollectionFilter
      />
    </main>
  );
}
