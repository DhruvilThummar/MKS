import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  catalog as fallbackCatalog,
  previewCategories,
  previewCollections,
  type CategoryDTO,
  type CollectionDTO,
  type Product,
} from "@/data/catalog";

export type LocalProductRecord = {
  id: string;
  slug: string;
  title: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  description: string;
  metal: string | null;
  materialDetails: string | null;
  gemstones: string | null;
  customizationNotes: string | null;
  priceType: "FIXED" | "FROM" | "ON_ETSY";
  priceEUR: number | null;
  priceGBP: number | null;
  priceVerifiedAt: string | null;
  etsyUrl: string | null;
  etsyListingId: string | null;
  linkStatus: string | null;
  linkCheckedAt: string | null;
  isFeatured: boolean;
  sortOrder: number;
  categoryId: string | null;
  collectionIds: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalSlug: string | null;
  images: Array<{
    id: string;
    url: string;
    publicId: string | null;
    alt: string;
    focalX: number;
    focalY: number;
    sortOrder: number;
    rightsConfirmed: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type LocalCategoryRecord = CategoryDTO & {
  status: "DRAFT" | "PUBLISHED";
};

export type LocalCollectionRecord = CollectionDTO & {
  status: "DRAFT" | "PUBLISHED";
};

export type LocalStoreData = {
  products: LocalProductRecord[];
  categories: LocalCategoryRecord[];
  collections: LocalCollectionRecord[];
  settings: Record<string, unknown> | null;
};

const STORE_PATH = path.join(process.cwd(), "data", "local-store.json");

function buildInitialStore(): LocalStoreData {
  const now = new Date().toISOString();
  const categories: LocalCategoryRecord[] = previewCategories.map((cat) => ({
    ...cat,
    status: "PUBLISHED",
  }));
  const collections: LocalCollectionRecord[] = previewCollections.map((col) => ({
    ...col,
    status: "PUBLISHED",
  }));

  const categoryBySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const collectionBySlug = new Map(collections.map((c) => [c.slug, c.id]));

  const products: LocalProductRecord[] = fallbackCatalog.map((item, idx) => ({
    id: `local-prod-${idx + 1}`,
    slug: item.slug,
    title: item.title,
    status: "PUBLISHED",
    description: item.description,
    metal: item.metal,
    materialDetails: item.materialDetails ?? null,
    gemstones: item.gemstones ?? null,
    customizationNotes: item.customizationNotes ?? null,
    priceType: item.priceType,
    priceEUR: item.priceEUR,
    priceGBP: item.priceGBP,
    priceVerifiedAt: item.priceVerifiedAt ?? null,
    etsyUrl: item.etsyUrl,
    etsyListingId: null,
    linkStatus: item.linkStatus ?? null,
    linkCheckedAt: null,
    isFeatured: Boolean(item.featured),
    sortOrder: idx,
    categoryId:
      (item.categorySlug ? categoryBySlug.get(item.categorySlug) : null) ?? null,
    collectionIds: (item.collections ?? [])
      .map((col) => collectionBySlug.get(col.slug))
      .filter((id): id is string => Boolean(id)),
    seoTitle: item.seoTitle ?? item.title,
    seoDescription: item.seoDescription ?? item.description,
    canonicalSlug: item.canonicalSlug ?? null,
    images: (item.images ?? []).map((img, imgIdx) => ({
      id: img.id || `local-img-${idx}-${imgIdx}`,
      url: img.url,
      publicId: null,
      alt: img.alt,
      focalX: img.focalX,
      focalY: img.focalY,
      sortOrder: img.sortOrder,
      rightsConfirmed: true,
    })),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }));

  return {
    products,
    categories,
    collections,
    settings: null,
  };
}

export async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const initial = buildInitialStore();
    return {
      products: Array.isArray(parsed.products) ? parsed.products : initial.products,
      categories: Array.isArray(parsed.categories)
        ? parsed.categories
        : initial.categories,
      collections: Array.isArray(parsed.collections)
        ? parsed.collections
        : initial.collections,
      settings:
        parsed.settings && typeof parsed.settings === "object"
          ? parsed.settings
          : null,
    };
  } catch {
    return buildInitialStore();
  }
}

export async function writeLocalStore(data: LocalStoreData): Promise<void> {
  await mkdir(path.dirname(STORE_PATH), { recursive: true });
  await writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export function mapLocalProductToDTO(
  row: LocalProductRecord,
  categories: LocalCategoryRecord[],
  collections: LocalCollectionRecord[],
): Product {
  const category = categories.find((c) => c.id === row.categoryId) ?? null;
  const colMap = new Map(collections.map((c) => [c.id, c]));

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: category?.name ?? "Fine Jewelry",
    categorySlug: category?.slug ?? "fine-jewelry",
    metal: row.metal,
    materialDetails: row.materialDetails,
    gemstones: row.gemstones,
    customizationNotes: row.customizationNotes,
    priceEUR: row.priceEUR,
    priceGBP: row.priceGBP,
    priceType: row.priceType,
    priceVerifiedAt: row.priceVerifiedAt,
    etsyUrl: row.etsyUrl,
    linkStatus: row.linkStatus,
    description: row.description,
    featured: row.isFeatured,
    sortOrder: row.sortOrder,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    canonicalSlug: row.canonicalSlug,
    images: [...row.images]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((img) => ({
        id: img.id,
        url: img.url,
        alt: img.alt,
        focalX: img.focalX,
        focalY: img.focalY,
        sortOrder: img.sortOrder,
      })),
    collections: row.collectionIds
      .map((id) => colMap.get(id))
      .filter(
        (col): col is LocalCollectionRecord =>
          Boolean(col) && col!.status === "PUBLISHED",
      )
      .map((col) => ({ slug: col.slug, name: col.name })),
  };
}
