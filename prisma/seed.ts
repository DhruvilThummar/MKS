import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  previewCategories,
  previewCollections,
  previewFaqCategories,
} from "../src/data/catalog";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEFAULT_SITE_SETTINGS } from "../src/lib/settings";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to run seed.");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    for (const cat of previewCategories) {
      await prisma.category.upsert({
        where: { slug: cat.slug },
        create: {
          slug: cat.slug,
          name: cat.name,
          description: cat.description,
          sortOrder: cat.sortOrder,
          status: "PUBLISHED",
        },
        update: {
          name: cat.name,
          description: cat.description,
          sortOrder: cat.sortOrder,
        },
      });
    }

    for (const col of previewCollections) {
      await prisma.collection.upsert({
        where: { slug: col.slug },
        create: {
          slug: col.slug,
          name: col.name,
          description: col.description,
          isFeatured: col.isFeatured,
          sortOrder: col.sortOrder,
          status: "PUBLISHED",
        },
        update: {
          name: col.name,
          description: col.description,
          isFeatured: col.isFeatured,
          sortOrder: col.sortOrder,
        },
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

    await prisma.setting.upsert({
      where: { key: "site_settings" },
      create: {
        key: "site_settings",
        value: DEFAULT_SITE_SETTINGS,
      },
      update: {},
    });

    console.log("Seeded categories, collections, default FAQs, and site_settings.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
