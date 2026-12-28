import { PrismaPg } from "@prisma/adapter-pg";
import {
  previewCategories,
  previewCollections,
  previewFaqCategories,
} from "../src/data/catalog";
import { DEFAULT_SITE_SETTINGS } from "../src/data/default-settings";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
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
    // Remove untouched sample mock products seeded in earlier builds
    await prisma.product.deleteMany({
      where: {
        description:
          "Sample catalog copy. Replace with owner-approved product details before publishing.",
        etsyUrl: null,
      },
    });

    // Remove bespoke sample collection and bespoke FAQ if untouched
    await prisma.collection.deleteMany({
      where: {
        slug: "personalized-creations",
        products: { none: {} },
      },
    });

    await prisma.faqCategory.deleteMany({
      where: {
        name: "Custom Jewelry",
      },
    });

    for (const cat of previewCategories) {
      await prisma.category.upsert({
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
    }

    for (const col of previewCollections) {
      await prisma.collection.upsert({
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

    const existingSetting = await prisma.setting.findUnique({
      where: { key: "site_settings" },
    });

    if (!existingSetting) {
      await prisma.setting.create({
        data: {
          key: "site_settings",
          value: DEFAULT_SITE_SETTINGS,
        },
      });
    } else if (existingSetting.value && typeof existingSetting.value === "object") {
      const current = existingSetting.value as Record<string, unknown>;
      const heroSlides = Array.isArray(current.heroSlides)
        ? current.heroSlides
            .filter((slide) => {
              if (!slide || typeof slide !== "object") return false;
              const s = slide as Record<string, unknown>;
              return s.id !== "hero-bespoke" && s.ctaHref !== "/bespoke";
            })
            .map((slide) => {
              const s = slide as Record<string, unknown>;
              if (s.secondaryCtaHref === "/bespoke") {
                return {
                  ...s,
                  secondaryCtaLabel: "Explore Collections",
                  secondaryCtaHref: "/collections",
                };
              }
              return s;
            })
        : DEFAULT_SITE_SETTINGS.heroSlides;

      const standardsBar = Array.isArray(current.standardsBar)
        ? current.standardsBar.map((item) =>
            item === "04 · Direct Bespoke Dialogue"
              ? "04 · Crafted With Intention"
              : item,
          )
        : DEFAULT_SITE_SETTINGS.standardsBar;

      await prisma.setting.update({
        where: { key: "site_settings" },
        data: {
          value: {
            ...current,
            heroSlides: heroSlides.length ? heroSlides : DEFAULT_SITE_SETTINGS.heroSlides,
            standardsBar,
          } as Prisma.InputJsonValue,
        },
      });
    }

    console.log(
      "Seeded clean categories, collections, FAQs, and settings (mock products and bespoke entries removed).",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
