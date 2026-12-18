import type { MetadataRoute } from "next";
import {
  getPublishedCategories,
  getPublishedCollections,
} from "@/lib/catalog-data";
import { getSiteUrl } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [categories, collections] = await Promise.all([
    getPublishedCategories(),
    getPublishedCollections(),
  ]);

  const staticRoutes = [
    "",
    "/shop",
    "/collections",
    "/about",
    "/bespoke",
    "/faq",
    "/contact",
    "/shipping",
    "/impressum",
    "/privacy-policy",
    "/terms",
    "/cookie-policy",
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${siteUrl}${route}`,
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1 : 0.7,
    })),
    ...categories.map((category) => ({
      url: `${siteUrl}/category/${category.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...collections.map((collection) => ({
      url: `${siteUrl}/collections/${collection.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
