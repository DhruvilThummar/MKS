import { Suspense } from "react";
import { saveFaqCategoryAction, saveFaqItemAction } from "@/app/admin/actions";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { getPrismaClient } from "@/lib/prisma";

export default function AdminFaqPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminFaqContent />
    </Suspense>
  );
}

async function AdminFaqContent() {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();

  const categories = prisma
    ? await prisma.faqCategory.findMany({
        orderBy: { sortOrder: "asc" },
        include: { items: { orderBy: { sortOrder: "asc" } } },
      })
    : [];

  return (
    <AdminShell session={session}>
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl">FAQ Manager</h1>
        <p className="mt-1 text-xs text-text-muted">
          Keep policy answers aligned with verified Etsy shop policies and track last-reviewed dates.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2 text-xs">
        <form action={saveFaqCategoryAction} className="space-y-3 border border-border bg-surface-alt p-6">
          <h2 className="font-serif text-2xl">Add FAQ Category</h2>
          <input name="name" required placeholder="Category name (e.g. Orders & Payments)" className="min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input name="sortOrder" type="number" defaultValue={0} className="min-h-10 border border-border bg-bg px-3 text-sm" />
            <select name="status" className="min-h-10 border border-border bg-bg px-3 text-sm">
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
          <button type="submit" className="min-h-10 bg-text px-5 font-medium text-white">
            Save Category
          </button>
        </form>

        <form action={saveFaqItemAction} className="space-y-3 border border-border bg-surface-alt p-6">
          <h2 className="font-serif text-2xl">Add FAQ Question</h2>
          <select name="categoryId" required className="min-h-10 w-full border border-border bg-bg px-3 text-sm">
            <option value="">Select category...</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <input name="question" required placeholder="Question" className="min-h-10 w-full border border-border bg-bg px-3 text-sm" />
          <textarea name="answer" required rows={3} placeholder="Answer" className="w-full border border-border bg-bg p-3 text-sm" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select name="status" className="min-h-10 border border-border bg-bg px-3 text-sm">
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
            <label className="flex items-center gap-2">
              <input name="markReviewed" type="checkbox" defaultChecked className="size-4 accent-text" />
              Mark reviewed today
            </label>
            <button type="submit" className="min-h-10 bg-text px-5 font-medium text-white">
              Add Question
            </button>
          </div>
        </form>
      </div>

      <div className="mt-10 space-y-6">
        {categories.map((cat) => (
          <section key={cat.id} className="border border-border bg-bg p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-serif text-2xl">{cat.name}</h3>
              <span className="text-xs text-text-muted">{cat.status}</span>
            </div>
            <div className="mt-4 space-y-4">
              {cat.items.map((item) => (
                <form key={item.id} action={saveFaqItemAction} className="space-y-2 border border-border bg-surface-alt p-4 text-xs">
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="categoryId" value={cat.id} />
                  <input name="question" defaultValue={item.question} className="min-h-9 w-full border border-border bg-bg px-3 font-medium" />
                  <textarea name="answer" rows={2} defaultValue={item.answer} className="w-full border border-border bg-bg p-2.5" />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <select name="status" defaultValue={item.status} className="min-h-9 border border-border bg-bg px-2.5">
                        <option value="PUBLISHED">Published</option>
                        <option value="DRAFT">Draft</option>
                      </select>
                      <input name="sortOrder" type="number" defaultValue={item.sortOrder} className="min-h-9 w-20 border border-border bg-bg px-2.5" />
                      <label className="flex items-center gap-1.5">
                        <input name="markReviewed" type="checkbox" className="size-4 accent-text" />
                        Reviewed today ({item.lastReviewedAt ? item.lastReviewedAt.toISOString().slice(0, 10) : "never"})
                      </label>
                    </div>
                    <button type="submit" className="min-h-9 border border-text px-4 font-medium hover:bg-text hover:text-white">
                      Save
                    </button>
                  </div>
                </form>
              ))}
            </div>
          </section>
        ))}
      </div>
    </AdminShell>
  );
}
