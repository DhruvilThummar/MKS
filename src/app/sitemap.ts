import type { MetadataRoute } from "next";
import {
  getPublishedCategories,
  getPublishedCollections,
  getPublishedProducts,
} from "@/lib/catalog-data";
import { getSiteUrl } from "@/lib/env";
import { toAbsoluteUrl } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [categories, collections, { products }, settings] = await Promise.all([
    getPublishedCategories(),
    getPublishedCollections(),
    getPublishedProducts(),
    getSiteSettings(),
  ]);

  const now = new Date();
  const heroImage = toAbsoluteUrl(
    settings.heroSlides[0]?.primaryImageUrl || settings.heroPrimaryImageUrl,
  );
  const productImages = products
    .flatMap((p) => (p.images ?? []).map((img) => toAbsoluteUrl(img.url)))
    .filter(Boolean)
    .slice(0, 24);

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
    images?: string[];
  }> = [
    { path: "", changeFrequency: "daily", priority: 1.0, images: [heroImage] },
    {
      path: "/shop",
      changeFrequency: "daily",
      priority: 0.9,
      ...(productImages.length ? { images: productImages } : {}),
    },
    { path: "/collections", changeFrequency: "weekly", priority: 0.85 },
    { path: "/bespoke", changeFrequency: "weekly", priority: 0.85 },
    { path: "/about", changeFrequency: "monthly", priority: 0.7 },
    { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
    { path: "/shipping", changeFrequency: "monthly", priority: 0.7 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
    { path: "/impressum", changeFrequency: "yearly", priority: 0.4 },
    { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.4 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.4 },
    { path: "/cookie-policy", changeFrequency: "yearly", priority: 0.4 },
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${siteUrl}${route.path}`,
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
      ...(route.images ? { images: route.images } : {}),
    })),
    ...categories.map((category) => ({
      url: `${siteUrl}/category/${category.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
      ...(category.imageUrl ? { images: [toAbsoluteUrl(category.imageUrl)] } : {}),
    })),
    ...collections.map((collection) => ({
      url: `${siteUrl}/collections/${collection.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
      ...(collection.bannerUrl ? { images: [toAbsoluteUrl(collection.bannerUrl)] } : {}),
    })),
  ];
}
