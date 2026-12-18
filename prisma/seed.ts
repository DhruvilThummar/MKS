import { PrismaPg } from "@prisma/adapter-pg";
import {
  catalog as previewProducts,
  previewCategories,
  previewCollections,
  previewFaqCategories,
} from "../src/data/catalog";
import { DEFAULT_SITE_SETTINGS } from "../src/data/default-settings";
import { PrismaClient } from "../src/generated/prisma/client";
import { resolvePooledPostgresUrl } from "../src/lib/db-url";

try {
  process.loadEnvFile?.(".env.local");
} catch {
  // Ignore missing .env.local
}
try {
  process.loadEnvFile?.(".env");
} catch {
  // Ignore missing .env
}

async function main() {
  const connectionString = resolvePooledPostgresUrl(process.env);
  if (!connectionString) {
    throw new Error(
      "A direct postgres:// or postgresql:// URL (DATABASE_URL_POOLED, POSTGRES_URL, DIRECT_URL, or DATABASE_URL) is required to run seed.",
    );
  }

  const adapter = new PrismaPg({ connectionString, max: 1 });
  const prisma = new PrismaClient({ adapter });

  try {
    const categoryIdBySlug = new Map<string, string>();
    for (const cat of previewCategories) {
      const saved = await prisma.category.upsert({
        where: { slug: cat.slug },
        create: {
          slug: cat.slug,
          name: cat.name,
          description: cat.description,
          imageUrl: cat.imageUrl ?? null,
          sortOrder: cat.sortOrder,
          status: "PUBLISHED",
        },
        update: {},
      });
      categoryIdBySlug.set(saved.slug, saved.id);
    }

    const collectionIdBySlug = new Map<string, string>();
    for (const col of previewCollections) {
      const saved = await prisma.collection.upsert({
        where: { slug: col.slug },
        create: {
          slug: col.slug,
          name: col.name,
          description: col.description,
          bannerUrl: col.bannerUrl ?? null,
          isFeatured: col.isFeatured,
          sortOrder: col.sortOrder,
          status: "PUBLISHED",
        },
        update: {},
      });
      collectionIdBySlug.set(saved.slug, saved.id);
    }

    const existingProducts = await prisma.product.count();
    if (existingProducts === 0) {
      for (const [index, item] of previewProducts.entries()) {
        const categoryId = item.categorySlug
          ? categoryIdBySlug.get(item.categorySlug) ?? null
          : null;
        const collectionIds = (item.collections ?? [])
          .map((c) => collectionIdBySlug.get(c.slug))
          .filter((id): id is string => Boolean(id));

        await prisma.product.create({
          data: {
            slug: item.slug,
            title: item.title,
            description: item.description,
            status: "PUBLISHED",
            metal: item.metal,
            materialDetails: item.materialDetails ?? null,
            gemstones: item.gemstones ?? null,
            customizationNotes: item.customizationNotes ?? null,
            priceType: item.priceType,
            priceEUR: item.priceEUR,
            priceGBP: item.priceGBP,
            etsyUrl: item.etsyUrl,
            linkStatus: item.linkStatus ?? null,
            isFeatured: Boolean(item.featured),
            sortOrder: item.sortOrder ?? index,
            seoTitle: item.seoTitle ?? item.title,
            seoDescription: item.seoDescription ?? item.description,
            categoryId,
            images: {
              create: (item.images ?? []).map((img, imgIdx) => ({
                url: img.url,
                alt: img.alt,
                focalX: img.focalX,
                focalY: img.focalY,
                sortOrder: img.sortOrder ?? imgIdx,
                rightsConfirmed: true,
              })),
            },
            collections: {
              create: collectionIds.map((collectionId) => ({
                collectionId,
              })),
            },
          },
        });
      }
    }

    const existingFaqs = await prisma.faqCategory.count();
    if (existingFaqs === 0) {
      for (const cat of previewFaqCategories) {
        await prisma.faqCategory.create({
          data: {
            name: cat.name,
            sortOrder: cat.sortOrder,
            status: "PUBLISHED",
            items: {
              create: cat.items.map((item) => ({
                question: item.question,
                answer: item.answer,
                sortOrder: item.sortOrder,
                status: "PUBLISHED",
              })),
            },
          },
        });
      }
    }

    await prisma.setting.upsert({
      where: { key: "site_settings" },
      create: {
        key: "site_settings",
        value: DEFAULT_SITE_SETTINGS,
      },
      update: {},
    });

    console.log(
      "Seeded categories, collections, products (when empty), default FAQs, and site_settings.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
