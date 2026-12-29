"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { recordAuditLog, requireAdmin } from "@/lib/admin-auth";
import { runWithConcurrency } from "@/lib/async-utils";
import { extractEtsyListingId, isAllowlistedEtsyUrl } from "@/lib/etsy";
import {
  readLocalStore,
  writeLocalStore,
  type LocalProductRecord,
} from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";
import { validateProductForPublish } from "@/lib/product-validation";
import { createDraftPreviewToken, sanitizePlainText, slugify } from "@/lib/security";
import {
  getSiteSettings,
  heroSlideSchema,
  homeSectionsSchema,
  instagramImageSchema,
  shopTheLookSchema,
  siteImageUrlSchema,
  siteSettingsSchema,
  socialLinkSchema,
  syncSocialAndLegacySettings,
  type ShopTheLookConfig,
  type SiteSettings,
} from "@/lib/settings";
import { z } from "zod";

const saveCategorySchema = z.object({
  id: z.string().max(120),
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(120),
  description: z.string().max(1000).nullable(),
  imageUrl: siteImageUrlSchema.nullable(),
  sortOrder: z.number().int().min(-9999).max(9999),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  seoTitle: z.string().max(160).nullable(),
  seoDescription: z.string().max(320).nullable(),
});

const saveCollectionSchema = z.object({
  id: z.string().max(120),
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(120),
  description: z.string().max(1000).nullable(),
  bannerUrl: siteImageUrlSchema.nullable(),
  isFeatured: z.boolean(),
  sortOrder: z.number().int().min(-9999).max(9999),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  seoTitle: z.string().max(160).nullable(),
  seoDescription: z.string().max(320).nullable(),
});

const saveFaqCategorySchema = z.object({
  id: z.string().max(120),
  name: z.string().min(1).max(120),
  sortOrder: z.number().int().min(-9999).max(9999),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

const saveFaqItemSchema = z.object({
  id: z.string().max(120),
  categoryId: z.string().min(1).max(120),
  question: z.string().min(1).max(300),
  answer: z.string().min(1).max(5000),
  sortOrder: z.number().int().min(-9999).max(9999),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  markReviewed: z.boolean(),
});

export type ProductFormPayload = {
  id?: string;
  title: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  description: string;
  metal: string;
  materialDetails: string;
  gemstones: string;
  customizationNotes: string;
  priceType: "FIXED" | "FROM" | "ON_ETSY";
  priceEUR: number | null;
  priceGBP: number | null;
  markPriceVerified: boolean;
  markUnavailable: boolean;
  etsyUrl: string;
  etsyListingId: string;
  isFeatured: boolean;
  sortOrder: number;
  categoryId: string;
  collectionIds: string[];
  seoTitle: string;
  seoDescription: string;
  canonicalSlug: string;
  images: Array<{
    url: string;
    publicId?: string | null;
    alt: string;
    focalX: number;
    focalY: number;
    rightsConfirmed: boolean;
  }>;
};

export async function saveProductAction(
  payload: ProductFormPayload,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();

  const settings = await getSiteSettings();
  const cleanTitle = sanitizePlainText(payload.title);
  const cleanSlug = slugify(payload.slug || cleanTitle);
  const cleanEtsyUrl = payload.etsyUrl.trim() || null;

  if (
    cleanEtsyUrl &&
    !isAllowlistedEtsyUrl(cleanEtsyUrl, { allowShortlinks: settings.allowEtsyMe })
  ) {
    return {
      ok: false,
      error: "Etsy URL must use HTTPS on etsy.com (or etsy.me if enabled in Settings).",
    };
  }

  const normalizedPriceEUR =
    payload.priceType === "ON_ETSY" ? null : payload.priceEUR;
  const normalizedPriceGBP =
    payload.priceType === "ON_ETSY" ? null : payload.priceGBP;

  if (payload.status === "PUBLISHED") {
    const errors = validateProductForPublish(
      {
        title: cleanTitle,
        slug: cleanSlug,
        categoryId: payload.categoryId || null,
        etsyUrl: cleanEtsyUrl,
        priceType: payload.priceType,
        priceEUR: normalizedPriceEUR,
        priceGBP: normalizedPriceGBP,
        seoTitle: payload.seoTitle.trim() || null,
        seoDescription: payload.seoDescription.trim() || null,
        images: payload.images,
      },
      { allowEtsyMe: settings.allowEtsyMe },
    );
    if (errors.length > 0) {
      return { ok: false, error: errors.join(" ") };
    }
  }

  const listingId =
    payload.etsyListingId.trim() ||
    (cleanEtsyUrl ? extractEtsyListingId(cleanEtsyUrl) : null) ||
    null;

  if (!prisma) {
    const store = await readLocalStore();
    const duplicateLocal = store.products.find(
      (p) => p.slug === cleanSlug && (!payload.id || p.id !== payload.id),
    );
    if (duplicateLocal) {
      return { ok: false, error: `Slug '${cleanSlug}' is already in use.` };
    }

    const now = new Date().toISOString();
    const existingLocal = payload.id
      ? store.products.find((p) => p.id === payload.id)
      : undefined;

    const nextLinkStatus = payload.markUnavailable
      ? "UNAVAILABLE"
      : existingLocal?.linkStatus === "UNAVAILABLE"
        ? null
        : existingLocal?.linkStatus ?? null;

    const savedId = existingLocal?.id ?? `local-prod-${Date.now()}`;
    const record: LocalProductRecord = {
      id: savedId,
      slug: cleanSlug,
      title: cleanTitle,
      status: payload.status,
      description: sanitizePlainText(payload.description),
      metal: sanitizePlainText(payload.metal) || null,
      materialDetails: sanitizePlainText(payload.materialDetails) || null,
      gemstones: sanitizePlainText(payload.gemstones) || null,
      customizationNotes: sanitizePlainText(payload.customizationNotes) || null,
      priceType: payload.priceType,
      priceEUR: normalizedPriceEUR,
      priceGBP: normalizedPriceGBP,
      priceVerifiedAt: payload.markPriceVerified
        ? now
        : existingLocal?.priceVerifiedAt ?? null,
      etsyUrl: cleanEtsyUrl,
      etsyListingId: listingId,
      linkStatus: nextLinkStatus,
      linkCheckedAt: existingLocal?.linkCheckedAt ?? null,
      isFeatured: payload.isFeatured,
      sortOrder: payload.sortOrder,
      categoryId: payload.categoryId || null,
      collectionIds: payload.collectionIds,
      seoTitle: sanitizePlainText(payload.seoTitle) || null,
      seoDescription: sanitizePlainText(payload.seoDescription) || null,
      canonicalSlug: slugify(payload.canonicalSlug) || null,
      images: payload.images.slice(0, 8).map((img, index) => ({
        id: `local-img-${savedId}-${index}`,
        url: img.url.trim(),
        publicId: img.publicId ?? null,
        alt: sanitizePlainText(img.alt) || cleanTitle,
        focalX: Math.min(1, Math.max(0, img.focalX)),
        focalY: Math.min(1, Math.max(0, img.focalY)),
        sortOrder: index,
        rightsConfirmed: img.rightsConfirmed,
      })),
      createdAt: existingLocal?.createdAt ?? now,
      updatedAt: now,
      deletedAt: existingLocal?.deletedAt ?? null,
    };

    const nextProducts = existingLocal
      ? store.products.map((p) => (p.id === savedId ? record : p))
      : [...store.products, record];

    await writeLocalStore({ ...store, products: nextProducts });
    updateTag("products");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/sitemap.xml");
    revalidatePath(`/products/${cleanSlug}`);
    revalidatePath("/admin/products");
    return { ok: true, id: savedId };
  }

  const [duplicate, existing] = await Promise.all([
    prisma.product.findFirst({
      where: {
        slug: cleanSlug,
        ...(payload.id ? { id: { not: payload.id } } : {}),
      },
      select: { id: true },
    }),
    payload.id
      ? prisma.product.findUnique({ where: { id: payload.id } })
      : Promise.resolve(null),
  ]);
  if (duplicate) {
    return { ok: false, error: `Slug '${cleanSlug}' is already in use.` };
  }

  const nextLinkStatus = payload.markUnavailable
    ? "UNAVAILABLE"
    : existing?.linkStatus === "UNAVAILABLE"
      ? null
      : existing?.linkStatus ?? null;

  const data = {
    title: cleanTitle,
    slug: cleanSlug,
    status: payload.status,
    description: sanitizePlainText(payload.description),
    metal: sanitizePlainText(payload.metal) || null,
    materialDetails: sanitizePlainText(payload.materialDetails) || null,
    gemstones: sanitizePlainText(payload.gemstones) || null,
    customizationNotes: sanitizePlainText(payload.customizationNotes) || null,
    priceType: payload.priceType,
    priceEUR: normalizedPriceEUR,
    priceGBP: normalizedPriceGBP,
    priceVerifiedAt: payload.markPriceVerified
      ? new Date()
      : existing?.priceVerifiedAt ?? null,
    etsyUrl: cleanEtsyUrl,
    etsyListingId: listingId,
    linkStatus: nextLinkStatus,
    isFeatured: payload.isFeatured,
    sortOrder: payload.sortOrder,
    categoryId: payload.categoryId || null,
    seoTitle: sanitizePlainText(payload.seoTitle) || null,
    seoDescription: sanitizePlainText(payload.seoDescription) || null,
    canonicalSlug: slugify(payload.canonicalSlug) || null,
  };

  let savedId: string;
  if (existing) {
    if (existing.slug !== cleanSlug && existing.status === "PUBLISHED") {
      await prisma.slugHistory
        .upsert({
          where: {
            entityType_oldSlug: { entityType: "product", oldSlug: existing.slug },
          },
          create: {
            entityType: "product",
            entityId: existing.id,
            oldSlug: existing.slug,
          },
          update: { entityId: existing.id },
        })
        .catch(() => {});
    }

    await prisma.$transaction([
      prisma.product.update({
        where: { id: existing.id },
        data,
      }),
      prisma.productImage.deleteMany({ where: { productId: existing.id } }),
      prisma.productCollection.deleteMany({ where: { productId: existing.id } }),
      ...(payload.images.length
        ? [
            prisma.productImage.createMany({
              data: payload.images.slice(0, 8).map((img, index) => ({
                productId: existing.id,
                url: img.url.trim(),
                publicId: img.publicId ?? null,
                alt: sanitizePlainText(img.alt) || cleanTitle,
                focalX: Math.min(1, Math.max(0, img.focalX)),
                focalY: Math.min(1, Math.max(0, img.focalY)),
                sortOrder: index,
                rightsConfirmed: img.rightsConfirmed,
              })),
            }),
          ]
        : []),
      ...(payload.collectionIds.length
        ? [
            prisma.productCollection.createMany({
              data: payload.collectionIds.map((collectionId, idx) => ({
                productId: existing.id,
                collectionId,
                sortOrder: idx,
              })),
            }),
          ]
        : []),
    ]);
    savedId = existing.id;

    await recordAuditLog({
      userId: session.userId,
      action: "UPDATE_PRODUCT",
      entity: "Product",
      entityId: savedId,
      diff: {
        status: payload.status,
        priceEUR: normalizedPriceEUR,
        priceGBP: normalizedPriceGBP,
        etsyUrl: cleanEtsyUrl,
      },
    });
  } else {
    const created = await prisma.product.create({
      data: {
        ...data,
        images: payload.images.length
          ? {
              create: payload.images.slice(0, 8).map((img, index) => ({
                url: img.url.trim(),
                publicId: img.publicId ?? null,
                alt: sanitizePlainText(img.alt) || cleanTitle,
                focalX: Math.min(1, Math.max(0, img.focalX)),
                focalY: Math.min(1, Math.max(0, img.focalY)),
                sortOrder: index,
                rightsConfirmed: img.rightsConfirmed,
              })),
            }
          : undefined,
        collections: payload.collectionIds.length
          ? {
              create: payload.collectionIds.map((collectionId, idx) => ({
                collectionId,
                sortOrder: idx,
              })),
            }
          : undefined,
      },
      select: { id: true },
    });
    savedId = created.id;

    await recordAuditLog({
      userId: session.userId,
      action: "CREATE_PRODUCT",
      entity: "Product",
      entityId: savedId,
      diff: { title: cleanTitle, status: payload.status },
    });
  }

  updateTag("products");
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/sitemap.xml");
  revalidatePath(`/products/${cleanSlug}`);
  revalidatePath("/admin/products");

  return { ok: true, id: savedId };
}

export async function generateDraftPreviewUrlAction(
  slug: string,
): Promise<{ url?: string; error?: string }> {
  await requireAdmin("EDITOR");
  const secret = process.env.DRAFT_PREVIEW_SECRET;
  if (!secret) {
    return { error: "DRAFT_PREVIEW_SECRET is not configured." };
  }
  const token = createDraftPreviewToken(slug, secret, 3600);
  return { url: `/products/${slug}?preview=${encodeURIComponent(token)}` };
}

export async function duplicateProductAction(id: string) {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    const source = store.products.find((p) => p.id === id);
    if (!source) return;

    let copySlug = `${source.slug}-copy`;
    let idx = 2;
    while (store.products.some((p) => p.slug === copySlug)) {
      copySlug = `${source.slug}-copy-${idx++}`;
    }

    const now = new Date().toISOString();
    const copyId = `local-prod-${Date.now()}`;
    const copy: LocalProductRecord = {
      ...source,
      id: copyId,
      title: `${source.title} (Copy)`,
      slug: copySlug,
      status: "DRAFT",
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await writeLocalStore({ ...store, products: [...store.products, copy] });
    revalidatePath("/admin/products");
    redirect(`/admin/products/${copy.id}`);
  }

  const source = await prisma.product.findUnique({
    where: { id },
    include: { images: true, collections: true },
  });
  if (!source) return;

  let copySlug = `${source.slug}-copy`;
  let idx = 2;
  while (await prisma.product.findUnique({ where: { slug: copySlug }, select: { id: true } })) {
    copySlug = `${source.slug}-copy-${idx++}`;
  }

  const copy = await prisma.product.create({
    data: {
      title: `${source.title} (Copy)`,
      slug: copySlug,
      description: source.description,
      status: "DRAFT",
      metal: source.metal,
      materialDetails: source.materialDetails,
      gemstones: source.gemstones,
      customizationNotes: source.customizationNotes,
      priceType: source.priceType,
      priceEUR: source.priceEUR,
      priceGBP: source.priceGBP,
      etsyUrl: source.etsyUrl,
      categoryId: source.categoryId,
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      images: {
        create: source.images.map((img) => ({
          url: img.url,
          publicId: img.publicId,
          alt: img.alt,
          focalX: img.focalX,
          focalY: img.focalY,
          sortOrder: img.sortOrder,
          rightsConfirmed: img.rightsConfirmed,
        })),
      },
      collections: {
        create: source.collections.map((c) => ({
          collectionId: c.collectionId,
          sortOrder: c.sortOrder,
        })),
      },
    },
    select: { id: true },
  });

  await recordAuditLog({
    userId: session.userId,
    action: "DUPLICATE_PRODUCT",
    entity: "Product",
    entityId: copy.id,
    diff: { sourceId: id },
  });

  revalidatePath("/admin/products");
  redirect(`/admin/products/${copy.id}`);
}

export async function bulkProductAction(formData: FormData) {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();
  const action = String(formData.get("bulkAction") ?? "");
  const ids = formData.getAll("productIds").map(String).filter(Boolean);
  const collectionId = String(formData.get("collectionId") ?? "");

  if (ids.length === 0) return;

  if (!prisma) {
    const [store, settings] = await Promise.all([
      readLocalStore(),
      getSiteSettings(),
    ]);
    const idSet = new Set(ids);
    const now = new Date().toISOString();

    const nextProducts = store.products.map((p) => {
      if (!idSet.has(p.id)) return p;
      if (action === "unpublish") return { ...p, status: "DRAFT" as const, updatedAt: now };
      if (action === "archive") return { ...p, status: "ARCHIVED" as const, updatedAt: now };
      if (action === "soft_delete") {
        return { ...p, deletedAt: now, status: "ARCHIVED" as const, updatedAt: now };
      }
      if (action === "restore") {
        return { ...p, deletedAt: null, status: "DRAFT" as const, updatedAt: now };
      }
      if (action === "assign_collection" && collectionId) {
        return {
          ...p,
          collectionIds: p.collectionIds.includes(collectionId)
            ? p.collectionIds
            : [...p.collectionIds, collectionId],
          updatedAt: now,
        };
      }
      if (action === "publish" && !p.deletedAt) {
        const errors = validateProductForPublish(
          {
            title: p.title,
            slug: p.slug,
            categoryId: p.categoryId,
            etsyUrl: p.etsyUrl,
            priceType: p.priceType,
            priceEUR: p.priceEUR,
            priceGBP: p.priceGBP,
            seoTitle: p.seoTitle,
            seoDescription: p.seoDescription,
            images: p.images,
          },
          { allowEtsyMe: settings.allowEtsyMe },
        );
        if (errors.length === 0) {
          return { ...p, status: "PUBLISHED" as const, updatedAt: now };
        }
      }
      return p;
    });

    await writeLocalStore({ ...store, products: nextProducts });
    updateTag("products");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");
    return;
  }

  if (action === "unpublish") {
    await prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { status: "DRAFT" },
    });
  } else if (action === "archive") {
    await prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { status: "ARCHIVED" },
    });
  } else if (action === "soft_delete") {
    await prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { deletedAt: new Date(), status: "ARCHIVED" },
    });
  } else if (action === "restore") {
    await prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { deletedAt: null, status: "DRAFT" },
    });
  } else if (action === "assign_collection" && collectionId) {
    await runWithConcurrency(ids, 8, (productId) =>
      prisma.productCollection
        .upsert({
          where: { productId_collectionId: { productId, collectionId } },
          create: { productId, collectionId },
          update: {},
        })
        .catch(() => null),
    );
  } else if (action === "publish") {
    const [settings, candidates] = await Promise.all([
      getSiteSettings(),
      prisma.product.findMany({
        where: { id: { in: ids }, deletedAt: null },
        include: { images: true },
      }),
    ]);
    const validIds: string[] = [];
    for (const prod of candidates) {
      const errors = validateProductForPublish(
        {
          title: prod.title,
          slug: prod.slug,
          categoryId: prod.categoryId,
          etsyUrl: prod.etsyUrl,
          priceType: prod.priceType,
          priceEUR: prod.priceEUR ? prod.priceEUR.toNumber() : null,
          priceGBP: prod.priceGBP ? prod.priceGBP.toNumber() : null,
          seoTitle: prod.seoTitle,
          seoDescription: prod.seoDescription,
          images: prod.images,
        },
        { allowEtsyMe: settings.allowEtsyMe },
      );
      if (errors.length === 0) validIds.push(prod.id);
    }
    if (validIds.length > 0) {
      await prisma.product.updateMany({
        where: { id: { in: validIds } },
        data: { status: "PUBLISHED" },
      });
    }
  }

  await recordAuditLog({
    userId: session.userId,
    action: `BULK_${action.toUpperCase()}`,
    entity: "Product",
    diff: { count: ids.length, ids },
  });

  updateTag("products");
  revalidatePath("/shop");
  revalidatePath("/admin/products");
}

export async function saveCategoryAction(formData: FormData) {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();

  const parsed = saveCategorySchema.safeParse({
    id: String(formData.get("id") ?? "").trim(),
    name: sanitizePlainText(String(formData.get("name") ?? "")),
    slug: slugify(String(formData.get("slug") ?? formData.get("name") ?? "")),
    description: sanitizePlainText(String(formData.get("description") ?? "")) || null,
    imageUrl: String(formData.get("imageUrl") ?? "").trim() || null,
    sortOrder: Math.trunc(Number(formData.get("sortOrder") ?? "0") || 0),
    status: formData.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    seoTitle: sanitizePlainText(String(formData.get("seoTitle") ?? "")) || null,
    seoDescription: sanitizePlainText(String(formData.get("seoDescription") ?? "")) || null,
  });
  if (!parsed.success) return;

  const { id, name, slug, description, imageUrl, sortOrder, status, seoTitle, seoDescription } =
    parsed.data;

  if (!prisma) {
    const store = await readLocalStore();
    const recordId = id || `cat-${Date.now()}`;
    const existing = store.categories.find((c) => c.id === recordId);
    const record = {
      id: recordId,
      slug,
      name,
      description,
      imageUrl,
      sortOrder,
      status: status as "DRAFT" | "PUBLISHED",
      seoTitle,
      seoDescription,
    };
    const nextCategories = existing
      ? store.categories.map((c) => (c.id === recordId ? record : c))
      : [...store.categories, record];
    await writeLocalStore({ ...store, categories: nextCategories });
    updateTag("categories");
    revalidatePath("/");
    revalidatePath("/admin/categories");
    revalidatePath("/admin/media");
    return;
  }

  if (id) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (existing && existing.slug !== slug && existing.status === "PUBLISHED") {
      await prisma.slugHistory
        .upsert({
          where: { entityType_oldSlug: { entityType: "category", oldSlug: existing.slug } },
          create: { entityType: "category", entityId: existing.id, oldSlug: existing.slug },
          update: { entityId: existing.id },
        })
        .catch(() => {});
    }
    await prisma.category.update({
      where: { id },
      data: { name, slug, description, imageUrl, sortOrder, status, seoTitle, seoDescription },
    });
  } else {
    await prisma.category.create({
      data: { name, slug, description, imageUrl, sortOrder, status, seoTitle, seoDescription },
    });
  }

  await recordAuditLog({
    userId: session.userId,
    action: id ? "UPDATE_CATEGORY" : "CREATE_CATEGORY",
    entity: "Category",
    entityId: id || slug,
    diff: { name, slug, status },
  });

  updateTag("categories");
  revalidatePath("/");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/media");
}

export async function saveCollectionAction(formData: FormData) {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();

  const parsed = saveCollectionSchema.safeParse({
    id: String(formData.get("id") ?? "").trim(),
    name: sanitizePlainText(String(formData.get("name") ?? "")),
    slug: slugify(String(formData.get("slug") ?? formData.get("name") ?? "")),
    description: sanitizePlainText(String(formData.get("description") ?? "")) || null,
    bannerUrl: String(formData.get("bannerUrl") ?? "").trim() || null,
    isFeatured: formData.get("isFeatured") === "on",
    sortOrder: Math.trunc(Number(formData.get("sortOrder") ?? "0") || 0),
    status: formData.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    seoTitle: sanitizePlainText(String(formData.get("seoTitle") ?? "")) || null,
    seoDescription: sanitizePlainText(String(formData.get("seoDescription") ?? "")) || null,
  });
  if (!parsed.success) return;

  const {
    id,
    name,
    slug,
    description,
    bannerUrl,
    isFeatured,
    sortOrder,
    status,
    seoTitle,
    seoDescription,
  } = parsed.data;

  if (!prisma) {
    const store = await readLocalStore();
    const recordId = id || `col-${Date.now()}`;
    const existing = store.collections.find((c) => c.id === recordId);
    const record = {
      id: recordId,
      slug,
      name,
      description,
      bannerUrl,
      isFeatured,
      sortOrder,
      status: status as "DRAFT" | "PUBLISHED",
      seoTitle,
      seoDescription,
    };
    const nextCollections = existing
      ? store.collections.map((c) => (c.id === recordId ? record : c))
      : [...store.collections, record];
    await writeLocalStore({ ...store, collections: nextCollections });
    updateTag("collections");
    revalidatePath("/");
    revalidatePath("/collections");
    revalidatePath("/admin/collections");
    revalidatePath("/admin/media");
    return;
  }

  if (id) {
    const existing = await prisma.collection.findUnique({ where: { id } });
    if (existing && existing.slug !== slug && existing.status === "PUBLISHED") {
      await prisma.slugHistory
        .upsert({
          where: { entityType_oldSlug: { entityType: "collection", oldSlug: existing.slug } },
          create: { entityType: "collection", entityId: existing.id, oldSlug: existing.slug },
          update: { entityId: existing.id },
        })
        .catch(() => {});
    }
    await prisma.collection.update({
      where: { id },
      data: { name, slug, description, bannerUrl, sortOrder, isFeatured, status, seoTitle, seoDescription },
    });
  } else {
    await prisma.collection.create({
      data: { name, slug, description, bannerUrl, sortOrder, isFeatured, status, seoTitle, seoDescription },
    });
  }

  await recordAuditLog({
    userId: session.userId,
    action: id ? "UPDATE_COLLECTION" : "CREATE_COLLECTION",
    entity: "Collection",
    entityId: id || slug,
    diff: { name, slug, status, isFeatured },
  });

  updateTag("collections");
  revalidatePath("/");
  revalidatePath("/collections");
  revalidatePath("/admin/collections");
  revalidatePath("/admin/media");
}

export async function saveFaqCategoryAction(formData: FormData) {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();
  if (!prisma) return;

  const parsed = saveFaqCategorySchema.safeParse({
    id: String(formData.get("id") ?? "").trim(),
    name: sanitizePlainText(String(formData.get("name") ?? "")),
    sortOrder: Math.trunc(Number(formData.get("sortOrder") ?? "0") || 0),
    status: formData.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
  });
  if (!parsed.success) return;

  const { id, name, sortOrder, status } = parsed.data;

  if (id) {
    await prisma.faqCategory.update({ where: { id }, data: { name, sortOrder, status } });
  } else {
    await prisma.faqCategory.create({ data: { name, sortOrder, status } });
  }

  await recordAuditLog({
    userId: session.userId,
    action: id ? "UPDATE_FAQ_CATEGORY" : "CREATE_FAQ_CATEGORY",
    entity: "FaqCategory",
    entityId: id || name,
  });

  updateTag("faqs");
  revalidatePath("/faq");
  revalidatePath("/admin/faq");
}

export async function saveFaqItemAction(formData: FormData) {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();
  if (!prisma) return;

  const parsed = saveFaqItemSchema.safeParse({
    id: String(formData.get("id") ?? "").trim(),
    categoryId: String(formData.get("categoryId") ?? "").trim(),
    question: sanitizePlainText(String(formData.get("question") ?? "")),
    answer: sanitizePlainText(String(formData.get("answer") ?? "")),
    sortOrder: Math.trunc(Number(formData.get("sortOrder") ?? "0") || 0),
    status: formData.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    markReviewed: formData.get("markReviewed") === "on",
  });
  if (!parsed.success) return;

  const { id, categoryId, question, answer, sortOrder, status, markReviewed } =
    parsed.data;

  if (id) {
    await prisma.faqItem.update({
      where: { id },
      data: {
        categoryId,
        question,
        answer,
        sortOrder,
        status,
        ...(markReviewed ? { lastReviewedAt: new Date() } : {}),
      },
    });
  } else {
    await prisma.faqItem.create({
      data: {
        categoryId,
        question,
        answer,
        sortOrder,
        status,
        lastReviewedAt: markReviewed ? new Date() : null,
      },
    });
  }

  await recordAuditLog({
    userId: session.userId,
    action: id ? "UPDATE_FAQ_ITEM" : "CREATE_FAQ_ITEM",
    entity: "FaqItem",
    entityId: id || question.slice(0, 50),
  });

  updateTag("faqs");
  revalidatePath("/faq");
  revalidatePath("/admin/faq");
}

async function persistSiteSettings(
  nextSettings: SiteSettings,
  audit: { userId: string; action: string; entityId: string; diff?: unknown },
): Promise<void> {
  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    await writeLocalStore({ ...store, settings: nextSettings });
    return;
  }

  await prisma.setting.upsert({
    where: { key: "site_settings" },
    create: { key: "site_settings", value: nextSettings },
    update: { value: nextSettings },
  });

  await recordAuditLog({
    userId: audit.userId,
    action: audit.action,
    entity: "Setting",
    entityId: audit.entityId,
    diff: audit.diff,
  });
}

export async function saveSettingsAction(
  nextSettings: SiteSettings,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdmin("OWNER");

  const parsed = siteSettingsSchema.safeParse(nextSettings);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid settings values.",
    };
  }

  await persistSiteSettings(syncSocialAndLegacySettings(parsed.data), {
    userId: session.userId,
    action: "UPDATE_SETTINGS",
    entityId: "site_settings",
  });

  updateTag("settings");
  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/media");
  return { ok: true };
}

export async function saveShopTheLookAction(
  nextShopTheLook: ShopTheLookConfig,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdmin("EDITOR");

  const parsed = shopTheLookSchema.safeParse(nextShopTheLook);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid Shop the Look configuration.",
    };
  }

  const currentSettings = await getSiteSettings();
  const mergedSettings: SiteSettings = {
    ...currentSettings,
    shopTheLook: parsed.data,
  };

  await persistSiteSettings(mergedSettings, {
    userId: session.userId,
    action: "UPDATE_SHOP_THE_LOOK",
    entityId: "site_settings.shopTheLook",
    diff: { hotspotCount: parsed.data.hotspots.length, imageUrl: parsed.data.imageUrl },
  });

  updateTag("settings");
  revalidatePath("/");
  revalidatePath("/admin/shop-the-look");
  return { ok: true };
}

const siteMediaPayloadSchema = z.object({
  heroSlides: z.array(heroSlideSchema).min(1).max(8),
  standardsBar: z.array(z.string().min(1).max(120)).max(8),
  homeSections: homeSectionsSchema,
  instagramImages: z.array(instagramImageSchema).max(12),
  socialLinks: z.array(socialLinkSchema).max(16).optional(),
});

export type SiteMediaPayload = z.infer<typeof siteMediaPayloadSchema>;

export async function saveSiteMediaAction(
  payload: SiteMediaPayload,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdmin("EDITOR");

  const parsed = siteMediaPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid media configuration.",
    };
  }

  const currentSettings = await getSiteSettings();
  const leadSlide = parsed.data.heroSlides[0];
  const mergedSettings = syncSocialAndLegacySettings({
    ...currentSettings,
    heroSlides: parsed.data.heroSlides,
    standardsBar: parsed.data.standardsBar,
    homeSections: parsed.data.homeSections,
    heroPrimaryImageUrl: leadSlide.primaryImageUrl,
    heroPrimaryImageAlt: leadSlide.primaryImageAlt,
    heroSecondaryImageUrl: leadSlide.secondaryImageUrl,
    heroSecondaryImageAlt: leadSlide.secondaryImageAlt,
    instagramImages: parsed.data.instagramImages,
    ...(parsed.data.socialLinks !== undefined
      ? { socialLinks: parsed.data.socialLinks }
      : {}),
  });

  await persistSiteSettings(mergedSettings, {
    userId: session.userId,
    action: "UPDATE_SITE_MEDIA",
    entityId: "site_settings.media",
    diff: {
      heroSlideCount: parsed.data.heroSlides.length,
      standardsCount: parsed.data.standardsBar.length,
      instagramCount: parsed.data.instagramImages.length,
      socialCount: mergedSettings.socialLinks.length,
    },
  });

  updateTag("settings");
  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/admin/media");
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function saveAdminUserAction(formData: FormData) {
  const session = await requireAdmin("OWNER");
  const prisma = getPrismaClient();
  if (!prisma) return;

  const userId = String(formData.get("userId") ?? "").trim();
  const role = formData.get("role") === "OWNER" ? "OWNER" : "EDITOR";
  const remove = formData.get("remove") === "1";

  if (!userId) return;

  if (remove) {
    if (userId === session.userId) return;
    await prisma.adminUser.delete({ where: { id: userId } }).catch(() => {});
  } else {
    await prisma.adminUser.upsert({
      where: { id: userId },
      create: { id: userId, role },
      update: { role },
    });
  }

  await recordAuditLog({
    userId: session.userId,
    action: remove ? "REMOVE_ADMIN_USER" : "UPSERT_ADMIN_USER",
    entity: "AdminUser",
    entityId: userId,
    diff: { role, remove },
  });

  revalidatePath("/admin/settings");
}
