import { Suspense } from "react";
import { saveCategoryAction } from "@/app/admin/actions";
import { AdminImageField } from "@/components/admin/admin-image-field";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminCategoriesContent />
    </Suspense>
  );
}

async function AdminCategoriesContent() {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();

  const categories = prisma
    ? await prisma.category.findMany({
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: true } } },
      })
    : await readLocalStore().then((store) =>
        store.categories.map((cat) => ({
          ...cat,
          _count: {
            products: store.products.filter(
              (p) => !p.deletedAt && p.categoryId === cat.id,
            ).length,
          },
        })),
      );

  return (
    <AdminShell session={session}>
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl">Categories</h1>
        <p className="mt-1 text-xs text-text-muted">
          Primary catalog categories (Rings, Necklaces, Earrings, Bracelets, Bridal).
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <form action={saveCategoryAction} className="space-y-4 border border-border bg-surface-alt p-6 text-xs">
          <h2 className="font-serif text-2xl">Add Category</h2>
          <label className="block font-medium">
            Name *
            <input name="name" required className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          </label>
          <label className="block font-medium">
            Slug
            <input name="slug" placeholder="auto-from-name" className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          </label>
          <label className="block font-medium">
            Description
            <textarea name="description" rows={3} className="mt-1.5 w-full border border-border bg-bg p-3 text-sm" />
          </label>
          <AdminImageField
            label="Category Image"
            name="imageUrl"
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-medium">
              Sort order
              <input name="sortOrder" type="number" defaultValue={0} className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm" />
            </label>
            <label className="block font-medium">
              Status
              <select name="status" className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm">
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </label>
          </div>
          <label className="block font-medium">
            SEO Title
            <input name="seoTitle" className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          </label>
          <label className="block font-medium">
            SEO Description
            <input name="seoDescription" className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          </label>
          <button type="submit" className="min-h-10 w-full bg-text text-xs font-medium text-white">
            Create Category
          </button>
        </form>

        <div className="space-y-4">
          {categories.map((cat) => (
            <form key={cat.id} action={saveCategoryAction} className="space-y-3 border border-border bg-bg p-4 text-xs sm:p-5">
              <input type="hidden" name="id" value={cat.id} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="font-serif text-xl">{cat.name}</strong>
                <div className="flex items-center gap-2">
                  <span
                    className={`border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] ${
                      cat.status === "PUBLISHED"
                        ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
                        : "border-border bg-surface-alt text-text-muted"
                    }`}
                  >
                    {cat.status}
                  </span>
                  <span className="text-text-muted">{cat._count.products} products · /{cat.slug}</span>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input name="name" defaultValue={cat.name} className="min-h-9 border border-border px-2.5 sm:col-span-2" />
                <input name="slug" defaultValue={cat.slug} className="min-h-9 border border-border px-2.5" />
                <select name="status" defaultValue={cat.status} className="min-h-9 border border-border px-2.5">
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
                <AdminImageField
                  label="Category Image"
                  name="imageUrl"
                  defaultValue={cat.imageUrl ?? ""}
                />
                <label className="block text-xs font-medium text-text-muted">
                  Sort order
                  <input name="sortOrder" type="number" defaultValue={cat.sortOrder} className="mt-1.5 min-h-10 w-full border border-border px-2.5 text-sm text-text" />
                </label>
              </div>
              <input name="description" defaultValue={cat.description ?? ""} placeholder="Description" className="min-h-9 w-full border border-border px-2.5" />
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="seoTitle" defaultValue={cat.seoTitle ?? ""} placeholder="SEO title" className="min-h-9 border border-border px-2.5" />
                <input name="seoDescription" defaultValue={cat.seoDescription ?? ""} placeholder="SEO description" className="min-h-9 border border-border px-2.5" />
              </div>
              <button type="submit" className="min-h-9 border border-text px-4 font-medium hover:bg-text hover:text-white">
                Save Changes
              </button>
            </form>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
