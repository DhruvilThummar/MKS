import { Suspense } from "react";
import { saveCollectionAction } from "@/app/admin/actions";
import { AdminImageField } from "@/components/admin/admin-image-field";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";

export default function AdminCollectionsPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminCollectionsContent />
    </Suspense>
  );
}

async function AdminCollectionsContent() {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();

  const collections = prisma
    ? await prisma.collection.findMany({
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: true } } },
      })
    : await readLocalStore().then((store) =>
        store.collections.map((col) => ({
          ...col,
          _count: {
            products: store.products.filter(
              (p) => !p.deletedAt && p.collectionIds.includes(col.id),
            ).length,
          },
        })),
      );

  return (
    <AdminShell session={session}>
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl">Collections</h1>
        <p className="mt-1 text-xs text-text-muted">
          Editorial collections shown on the homepage and collections index.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <form action={saveCollectionAction} className="space-y-4 border border-border bg-surface-alt p-6 text-xs">
          <h2 className="font-serif text-2xl">Add Collection</h2>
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
            label="Collection Banner"
            name="bannerUrl"
            aspectClass="aspect-[4/3]"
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
          <label className="flex items-center gap-2 font-medium">
            <input name="isFeatured" type="checkbox" className="size-4 accent-text" />
            Feature on homepage
          </label>
          <label className="block font-medium">
            SEO Title
            <input name="seoTitle" className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          </label>
          <label className="block font-medium">
            SEO Description
            <input name="seoDescription" className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          </label>
          <button type="submit" className="min-h-10 w-full bg-text text-xs font-medium text-white">
            Create Collection
          </button>
        </form>

        <div className="space-y-4">
          {collections.map((col) => (
            <form key={col.id} action={saveCollectionAction} className="space-y-3 border border-border bg-bg p-4 text-xs sm:p-5">
              <input type="hidden" name="id" value={col.id} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="font-serif text-xl">{col.name}</strong>
                <div className="flex items-center gap-2">
                  <span
                    className={`border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] ${
                      col.status === "PUBLISHED"
                        ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
                        : "border-border bg-surface-alt text-text-muted"
                    }`}
                  >
                    {col.status}
                  </span>
                  <span className="text-text-muted">{col._count.products} products · /{col.slug}</span>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input name="name" defaultValue={col.name} className="min-h-9 border border-border px-2.5 sm:col-span-2" />
                <input name="slug" defaultValue={col.slug} className="min-h-9 border border-border px-2.5" />
                <select name="status" defaultValue={col.status} className="min-h-9 border border-border px-2.5">
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
                <AdminImageField
                  label="Collection Banner"
                  name="bannerUrl"
                  defaultValue={col.bannerUrl ?? ""}
                  aspectClass="aspect-[4/3]"
                />
                <label className="block text-xs font-medium text-text-muted">
                  Sort order
                  <input name="sortOrder" type="number" defaultValue={col.sortOrder} className="mt-1.5 min-h-10 w-full border border-border px-2.5 text-sm text-text" />
                </label>
              </div>
              <input name="description" defaultValue={col.description ?? ""} placeholder="Description" className="min-h-9 w-full border border-border px-2.5" />
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="seoTitle" defaultValue={col.seoTitle ?? ""} placeholder="SEO title" className="min-h-9 border border-border px-2.5" />
                <input name="seoDescription" defaultValue={col.seoDescription ?? ""} placeholder="SEO description" className="min-h-9 border border-border px-2.5" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 font-medium">
                  <input name="isFeatured" type="checkbox" defaultChecked={col.isFeatured} className="size-4 accent-text" />
                  Featured on homepage
                </label>
                <button type="submit" className="min-h-9 border border-text px-4 font-medium hover:bg-text hover:text-white">
                  Save Changes
                </button>
              </div>
            </form>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
