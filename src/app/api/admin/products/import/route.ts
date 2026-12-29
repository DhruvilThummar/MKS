import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditLog, requireAdminApi } from "@/lib/admin-auth";
import { runWithConcurrency } from "@/lib/async-utils";
import { mapCsvRowsToProducts, parseCsv } from "@/lib/csv-import";
import { parseIdempotencyKey, runIdempotentRequest } from "@/lib/idempotency";
import { getPrismaClient } from "@/lib/prisma";
import { BackpressureError, withBackpressure } from "@/lib/resilience";
import { assertSameOrigin, slugify } from "@/lib/security";
import { getSiteSettings } from "@/lib/settings";

const importRequestSchema = z.object({
  csvText: z.string().min(1).max(2_000_000),
  mapping: z.object({
    title: z.string(),
    description: z.string(),
    price: z.string(),
    currency: z.string(),
    etsyUrl: z.string(),
    etsyListingId: z.string(),
    metal: z.string(),
    category: z.string(),
    imageUrls: z.string(),
  }),
});

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const session = await requireAdminApi("EDITOR");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const prisma = getPrismaClient();
  if (!prisma) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = importRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid import payload" }, { status: 400 });
  }

  const idempotencyKey = parseIdempotencyKey(request);

  try {
    const { result: summary, deduplicated } = await withBackpressure(
      "admin_csv_import",
      2,
      () =>
        runIdempotentRequest(
          `csv-import:${session.userId}`,
          idempotencyKey,
          async () => {
      const [settings, table, categories, existingActive, existingSlugs] =
        await Promise.all([
          getSiteSettings(),
          Promise.resolve(parseCsv(parsed.data.csvText)),
          prisma.category.findMany(),
          prisma.product.findMany({
            where: { deletedAt: null, etsyListingId: { not: null } },
            select: {
              id: true,
              etsyListingId: true,
              metal: true,
              priceEUR: true,
              priceGBP: true,
              etsyUrl: true,
              categoryId: true,
            },
          }),
          prisma.product.findMany({ select: { slug: true } }),
        ]);

      const mapped = mapCsvRowsToProducts(table.rows, parsed.data.mapping, {
        allowEtsyMe: settings.allowEtsyMe,
      });

      const categoryByName = new Map(
        categories.map((c) => [c.name.toLowerCase(), c.id]),
      );
      const existingByListing = new Map(
        existingActive
          .filter((p): p is typeof p & { etsyListingId: string } => Boolean(p.etsyListingId))
          .map((p) => [p.etsyListingId, p]),
      );
      const usedSlugs = new Set(existingSlugs.map((p) => p.slug));

      let createdCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;
      const rowWarnings: Array<{
        rowIndex: number;
        title: string;
        warnings: string[];
        errors: string[];
      }> = [];

      const operations: Array<() => Promise<void>> = [];

      for (const row of mapped) {
        if (row.errors.length > 0) {
          skippedCount += 1;
          rowWarnings.push({
            rowIndex: row.rowIndex,
            title: row.title || "(untitled)",
            warnings: row.warnings,
            errors: row.errors,
          });
          continue;
        }

        const categoryId = row.categoryName
          ? categoryByName.get(row.categoryName.toLowerCase()) ?? null
          : null;

        if (row.categoryName && !categoryId) {
          row.warnings.push(`Category '${row.categoryName}' not found; left unassigned.`);
        }

        const existing = row.etsyListingId
          ? existingByListing.get(row.etsyListingId) ?? null
          : null;

        if (existing) {
          operations.push(async () => {
            await prisma.product.update({
              where: { id: existing.id },
              data: {
                title: row.title,
                description: row.description,
                metal: row.metal ?? existing.metal,
                priceType: row.priceType,
                priceEUR: row.priceEUR ?? existing.priceEUR,
                priceGBP: row.priceGBP ?? existing.priceGBP,
                etsyUrl: row.etsyUrl ?? existing.etsyUrl,
                categoryId: categoryId ?? existing.categoryId,
              },
            });
          });
          updatedCount += 1;
        } else {
          let uniqueSlug = row.slug;
          let suffix = 2;
          const baseSlug = slugify(row.title) || "piece";
          while (usedSlugs.has(uniqueSlug)) {
            uniqueSlug = `${baseSlug}-${suffix++}`;
          }
          usedSlugs.add(uniqueSlug);

          const resolvedSlug = uniqueSlug;
          operations.push(async () => {
            await prisma.product.create({
              data: {
                title: row.title,
                slug: resolvedSlug,
                description: row.description,
                status: "DRAFT",
                metal: row.metal,
                priceType: row.priceType,
                priceEUR: row.priceEUR,
                priceGBP: row.priceGBP,
                etsyUrl: row.etsyUrl,
                etsyListingId: row.etsyListingId,
                categoryId,
                images: row.imageUrls.length
                  ? {
                      create: row.imageUrls.map((url, idx) => ({
                        url,
                        alt: row.title,
                        sortOrder: idx,
                        rightsConfirmed: false,
                      })),
                    }
                  : undefined,
              },
            });
          });
          createdCount += 1;
        }

        if (row.warnings.length > 0) {
          rowWarnings.push({
            rowIndex: row.rowIndex,
            title: row.title,
            warnings: row.warnings,
            errors: [],
          });
        }
      }

      await runWithConcurrency(operations, 5, (op) => op());

      await recordAuditLog({
        userId: session.userId,
        action: "CSV_IMPORT",
        entity: "Product",
        diff: { createdCount, updatedCount, skippedCount },
      });

      revalidateTag("products", "max");
      revalidatePath("/admin/products");

          return {
            ok: true,
            createdCount,
            updatedCount,
            skippedCount,
            rowWarnings,
          };
        },
      ),
    );

    return NextResponse.json(deduplicated ? { ...summary, deduplicated: true } : summary);
  } catch (error) {
    if (error instanceof BackpressureError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: { "Retry-After": String(error.retryAfterSeconds) } },
      );
    }
    throw error;
  }
}
