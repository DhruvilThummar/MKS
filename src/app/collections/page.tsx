import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { getPublishedCollections } from "@/lib/catalog-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const [collections, settings] = await Promise.all([
    getPublishedCollections(),
    getSiteSettings(),
  ]);
  const leadCollection = collections.find((c) => c.bannerUrl) ?? collections[0];

  return buildPageMetadata({
    title: "Collections",
    description:
      "Explore curated fine jewelry edits and seasonal collections crafted by MKS Fine Jewelry.",
    path: "/collections",
    imageUrl: leadCollection?.bannerUrl || undefined,
    imageAlt: leadCollection?.name || "MKS Fine Jewelry Collections",
    brandName: settings.brandName,
  });
}

export default async function CollectionsPage() {
  const collections = await getPublishedCollections();

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
        ])}
      />
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
        Editorial Edits
      </p>
      <h1 className="mt-2 font-serif text-4xl tracking-[-0.03em] sm:mt-3 sm:text-5xl lg:text-6xl">
        Collections
      </h1>
      <div className="mt-7 grid gap-px overflow-hidden border border-border bg-border sm:mt-10 md:grid-cols-2">
        {collections.map((collection) => (
          <Link
            key={collection.slug}
            href={`/collections/${collection.slug}`}
            className="group min-h-64 bg-bg p-5 transition-colors hover:bg-surface-alt sm:min-h-72 sm:p-8"
          >
            <div className="flex h-full flex-col justify-between">
              <span className="relative aspect-[3/2] overflow-hidden bg-surface-alt">
                {collection.bannerUrl ? (
                  <Image
                    src={collection.bannerUrl}
                    alt={collection.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <span className="block h-full w-full bg-[linear-gradient(145deg,#ebe6dc,#d8cfbf)]" />
                )}
              </span>
              <div className="mt-5 flex items-end justify-between gap-4 sm:mt-6">
                <div>
                  <h2 className="font-serif text-2xl sm:text-3xl">{collection.name}</h2>
                  {collection.description && (
                    <p className="mt-1.5 max-w-md text-sm text-text-muted sm:mt-2">
                      {collection.description}
                    </p>
                  )}
                </div>
                <Arrow className="mb-1 shrink-0 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
