import { cacheLife, cacheTag } from "next/cache";
import {
  catalog as fallbackCatalog,
  previewCategories,
  previewCollections,
  previewFaqCategories,
  type CategoryDTO,
  type CollectionDTO,
  type FaqCategoryDTO,
  type Product,
} from "@/data/catalog";
import { mapLocalProductToDTO, readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";

function mapDbProduct(row: {
  id: string;
  slug: string;
  title: string;
  description: string;
  metal: string | null;
  materialDetails: string | null;
  gemstones: string | null;
  customizationNotes: string | null;
  priceType: "FIXED" | "FROM" | "ON_ETSY";
  priceEUR: { toNumber: () => number } | number | null;
  priceGBP: { toNumber: () => number } | number | null;
  priceVerifiedAt: Date | null;
  etsyUrl: string | null;
  linkStatus: string | null;
  isFeatured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalSlug: string | null;
  category: { name: string; slug: string } | null;
  images: Array<{
    id: string;
    url: string;
    alt: string;
    focalX: number;
    focalY: number;
    sortOrder: number;
  }>;
  collections: Array<{
    collection: { slug: string; name: string; status: string };
  }>;
}): Product {
  const toNum = (v: { toNumber: () => number } | number | null) =>
    v === null ? null : typeof v === "number" ? v : v.toNumber();

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category?.name ?? "Jewelry",
    categorySlug: row.category?.slug,
    metal: row.metal,
    materialDetails: row.materialDetails,
    gemstones: row.gemstones,
    customizationNotes: row.customizationNotes,
    priceEUR: toNum(row.priceEUR),
    priceGBP: toNum(row.priceGBP),
    priceType: row.priceType,
    priceVerifiedAt: row.priceVerifiedAt ? row.priceVerifiedAt.toISOString() : null,
    etsyUrl: row.etsyUrl,
    linkStatus: row.linkStatus,
    description: row.description,
    featured: row.isFeatured,
    sortOrder: row.sortOrder,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    canonicalSlug: row.canonicalSlug,
    images: row.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      focalX: img.focalX,
      focalY: img.focalY,
      sortOrder: img.sortOrder,
    })),
    collections: row.collections
      .filter((entry) => entry.collection.status === "PUBLISHED")
      .map((entry) => ({
        slug: entry.collection.slug,
        name: entry.collection.name,
      })),
  };
}

export async function getPublishedProducts(): Promise<{
  products: Product[];
  isPreviewFallback: boolean;
}> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");

  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    const published = store.products
      .filter((p) => p.status === "PUBLISHED" && !p.deletedAt)
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder)
      .map((row) => mapLocalProductToDTO(row, store.categories, store.collections));
    return { products: published, isPreviewFallback: false };
  }

  try {
    const rows = await prisma.product.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      include: {
        category: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        collections: {
          include: {
            collection: { select: { slug: true, name: true, status: true } },
          },
        },
      },
    });

    if (rows.length === 0) {
      const totalInDb = await prisma.product.count({ where: { deletedAt: null } });
      if (totalInDb === 0) {
        return { products: fallbackCatalog, isPreviewFallback: true };
      }
      return { products: [], isPreviewFallback: false };
    }

    return { products: rows.map(mapDbProduct), isPreviewFallback: false };
  } catch {
    return { products: fallbackCatalog, isPreviewFallback: true };
  }
}

export async function getPublishedProductBySlug(slug: string): Promise<{
  product: Product | null;
  isPreviewFallback: boolean;
}> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");

  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    const row =
      store.products.find(
        (item) => item.slug === slug && item.status === "PUBLISHED" && !item.deletedAt,
      ) ?? null;
    return {
      product: row
        ? mapLocalProductToDTO(row, store.categories, store.collections)
        : null,
      isPreviewFallback: false,
    };
  }

  try {
    const row = await prisma.product.findFirst({
      where: { slug, status: "PUBLISHED", deletedAt: null },
      include: {
        category: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        collections: {
          include: {
            collection: { select: { slug: true, name: true, status: true } },
          },
        },
      },
    });
    if (row) {
      return { product: mapDbProduct(row), isPreviewFallback: false };
    }

    const totalInDb = await prisma.product.count({ where: { deletedAt: null } });
    if (totalInDb === 0) {
      const match = fallbackCatalog.find((item) => item.slug === slug) ?? null;
      return { product: match, isPreviewFallback: true };
    }
    return { product: null, isPreviewFallback: false };
  } catch {
    const match = fallbackCatalog.find((item) => item.slug === slug) ?? null;
    return { product: match, isPreviewFallback: true };
  }
}

export async function getDraftProductForPreview(slug: string): Promise<Product | null> {
  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    const row = store.products.find((item) => item.slug === slug && !item.deletedAt);
    return row ? mapLocalProductToDTO(row, store.categories, store.collections) : null;
  }

  try {
    const row = await prisma.product.findFirst({
      where: { slug, deletedAt: null },
      include: {
        category: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        collections: {
          include: {
            collection: { select: { slug: true, name: true, status: true } },
          },
        },
      },
    });
    return row ? mapDbProduct(row) : null;
  } catch {
    return null;
  }
}

export async function getPublishedCategories(): Promise<CategoryDTO[]> {
  "use cache";
  cacheTag("categories");
  cacheLife("hours");

  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    return store.categories
      .filter((c) => c.status === "PUBLISHED")
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  try {
    const rows = await prisma.category.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" },
    });
    if (rows.length === 0) {
      const total = await prisma.category.count();
      if (total === 0) return previewCategories;
    }
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      imageUrl:
        row.imageUrl ??
        previewCategories.find((cat) => cat.slug === row.slug)?.imageUrl ??
        null,
      sortOrder: row.sortOrder,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
    }));
  } catch {
    return previewCategories;
  }
}

export async function getPublishedCollections(): Promise<CollectionDTO[]> {
  "use cache";
  cacheTag("collections");
  cacheLife("hours");

  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    return store.collections
      .filter((c) => c.status === "PUBLISHED")
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  try {
    const rows = await prisma.collection.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" },
    });
    if (rows.length === 0) {
      const total = await prisma.collection.count();
      if (total === 0) return previewCollections;
    }
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      bannerUrl:
        row.bannerUrl ??
        previewCollections.find((col) => col.slug === row.slug)?.bannerUrl ??
        null,
      isFeatured: row.isFeatured,
      sortOrder: row.sortOrder,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
    }));
  } catch {
    return previewCollections;
  }
}

export async function getCollectionDetails(slug: string): Promise<{
  collection: CollectionDTO | null;
  products: Product[];
  isPreviewFallback: boolean;
}> {
  const [collections, catalogResult] = await Promise.all([
    getPublishedCollections(),
    getPublishedProducts(),
  ]);
  const collection = collections.find((c) => c.slug === slug) ?? null;
  if (!collection) {
    return { collection: null, products: [], isPreviewFallback: catalogResult.isPreviewFallback };
  }
  const products = catalogResult.products.filter((product) =>
    product.collections?.some((col) => col.slug === collection.slug),
  );
  return {
    collection,
    products,
    isPreviewFallback: catalogResult.isPreviewFallback,
  };
}

export async function getCategoryDetails(slug: string): Promise<{
  category: CategoryDTO | null;
  products: Product[];
  isPreviewFallback: boolean;
}> {
  const [categories, catalogResult] = await Promise.all([
    getPublishedCategories(),
    getPublishedProducts(),
  ]);
  const normalized = slug.toLowerCase();
  const category =
    categories.find((c) => c.slug.toLowerCase() === normalized) ?? null;
  if (!category) {
    return { category: null, products: [], isPreviewFallback: catalogResult.isPreviewFallback };
  }
  const products = catalogResult.products.filter(
    (product) =>
      product.categorySlug?.toLowerCase() === category.slug.toLowerCase() ||
      product.category.toLowerCase() === category.name.toLowerCase(),
  );
  return {
    category,
    products,
    isPreviewFallback: catalogResult.isPreviewFallback,
  };
}

export async function resolveSlugRedirect(
  entityType: "product" | "collection" | "category",
  oldSlug: string,
): Promise<string | null> {
  const prisma = getPrismaClient();
  if (!prisma) return null;

  try {
    const history = await prisma.slugHistory.findUnique({
      where: {
        entityType_oldSlug: {
          entityType,
          oldSlug,
        },
      },
    });
    if (!history) return null;

    if (entityType === "product") {
      const product = await prisma.product.findFirst({
        where: { id: history.entityId, status: "PUBLISHED", deletedAt: null },
        select: { slug: true },
      });
      return product?.slug ?? null;
    }

    if (entityType === "collection") {
      const col = await prisma.collection.findFirst({
        where: { id: history.entityId, status: "PUBLISHED" },
        select: { slug: true },
      });
      return col?.slug ?? null;
    }

    const cat = await prisma.category.findFirst({
      where: { id: history.entityId, status: "PUBLISHED" },
      select: { slug: true },
    });
    return cat?.slug ?? null;
  } catch {
    return null;
  }
}

export async function getPublishedFaqs(): Promise<FaqCategoryDTO[]> {
  "use cache";
  cacheTag("faqs");
  cacheLife("hours");

  const prisma = getPrismaClient();
  if (!prisma) return previewFaqCategories;

  try {
    const categories = await prisma.faqCategory.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" },
      include: {
        items: {
          where: { status: "PUBLISHED" },
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (categories.length === 0) {
      const total = await prisma.faqCategory.count();
      if (total === 0) return previewFaqCategories;
    }

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      sortOrder: cat.sortOrder,
      items: cat.items.map((item) => ({
        id: item.id,
        question: item.question,
        answer: item.answer,
        sortOrder: item.sortOrder,
        lastReviewedAt: item.lastReviewedAt ? item.lastReviewedAt.toISOString() : null,
      })),
    }));
  } catch {
    return previewFaqCategories;
  }
}
