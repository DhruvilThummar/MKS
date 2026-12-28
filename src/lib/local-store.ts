import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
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
  const categories: LocalCategoryRecord[] = previewCategories.map((cat) => ({
    ...cat,
    status: "PUBLISHED",
  }));
  const collections: LocalCollectionRecord[] = previewCollections.map((col) => ({
    ...col,
    status: "PUBLISHED",
  }));

  return {
    products: [],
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
