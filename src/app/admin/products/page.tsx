import Link from "next/link";
import { Suspense } from "react";
import { bulkProductAction } from "@/app/admin/actions";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminProductsList } from "@/lib/admin-queries";
import { isPriceStale } from "@/lib/currency";

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminProductsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminProductsContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const session = await requireAdmin("EDITOR");
  const { status = "ALL", q = "" } = await searchParams;
  const data = await getAdminProductsList(status, q);

  if (!data) {
    return (
      <AdminShell session={session}>
        <h1 className="font-serif text-4xl">Products</h1>
        <p className="mt-4 text-sm text-text-muted">Database not configured.</p>
      </AdminShell>
    );
  }

  const { visible, collections } = data;

  return (
    <AdminShell session={session}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl">Products</h1>
          <p className="mt-1 text-xs text-text-muted">
            {visible.length} items shown
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/media"
            className="inline-flex min-h-10 items-center border border-border px-4 text-xs font-medium hover:border-text"
          >
            Site Images
          </Link>
          <Link
            href="/admin/products/import"
            className="inline-flex min-h-10 items-center border border-border px-4 text-xs font-medium hover:border-text"
          >
            CSV Import
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex min-h-10 items-center bg-text px-4 text-xs font-medium text-white"
          >
            + New Product
          </Link>
        </div>
      </div>

      {/* Quick Add via Etsy Link */}
      <form
        action="/admin/products/new"
        method="GET"
        className="mt-6 flex flex-wrap items-end gap-3 border border-border bg-surface-alt p-4 text-xs"
      >
        <label className="min-w-0 flex-1 font-medium sm:min-w-[260px]">
          Add Product from Etsy Listing Link
          <input
            type="url"
            name="etsyUrl"
            required
            placeholder="https://www.etsy.com/listing/123456789/piece-name"
            className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm"
          />
        </label>
        <button
          type="submit"
          className="min-h-10 bg-text px-5 font-medium text-white"
        >
          Create from Etsy Link →
        </button>
      </form>

      {/* Quick Status Tabs */}
      <div
        role="navigation"
        aria-label="Filter products by status"
        className="no-scrollbar mt-6 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 text-xs"
      >
        {[
          { label: "All Active", value: "ALL" },
          { label: "Published", value: "PUBLISHED" },
          { label: "Drafts", value: "DRAFT" },
          { label: "Archived", value: "ARCHIVED" },
          { label: "Trash", value: "TRASH" },
        ].map((tab) => {
          const active = status === tab.value;
          const query = new URLSearchParams();
          if (tab.value !== "ALL") query.set("status", tab.value);
          if (q) query.set("q", q);
          const href = query.toString()
            ? `/admin/products?${query.toString()}`
            : "/admin/products";
          return (
            <Link
              key={tab.value}
              href={href}
              className={`min-h-9 shrink-0 inline-flex items-center border px-3.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
                active
                  ? "border-text bg-text text-white"
                  : "border-border bg-bg text-text-muted hover:border-text hover:text-text"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <form method="GET" className="mt-4 flex flex-wrap gap-3 text-xs">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search title or slug..."
          className="min-h-10 min-w-0 flex-1 border border-border bg-bg px-3 text-sm sm:min-w-[200px] sm:max-w-xs"
        />
        <select
          name="status"
          defaultValue={status}
          className="min-h-10 border border-border bg-bg px-3 text-sm"
        >
          <option value="ALL">All active</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
          <option value="TRASH">Trash (30d restore)</option>
        </select>
        <button
          type="submit"
          className="min-h-10 border border-text px-4 font-medium hover:bg-text hover:text-white"
        >
          Filter
        </button>
      </form>

      <form action={bulkProductAction} className="mt-6">
        <div className="mb-4 flex flex-wrap items-center gap-3 border border-border bg-surface-alt p-3 text-xs">
          <select
            name="bulkAction"
            className="min-h-9 border border-border bg-bg px-2.5"
          >
            <option value="">Bulk action...</option>
            <option value="publish">Publish (validated)</option>
            <option value="unpublish">Move to Draft</option>
            <option value="archive">Archive</option>
            <option value="assign_collection">Assign to Collection</option>
            <option value="soft_delete">Move to Trash (30d)</option>
            <option value="restore">Restore from Trash</option>
          </select>
          <select
            name="collectionId"
            className="min-h-9 border border-border bg-bg px-2.5"
          >
            <option value="">Collection (for assign)...</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="min-h-9 bg-text px-4 font-medium text-white"
          >
            Apply to selected
          </button>
        </div>

        <div className="overflow-x-auto border border-border">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-border bg-surface-alt text-text-muted">
              <tr>
                <th className="p-3">Select</th>
                <th className="p-3">Photo</th>
                <th className="p-3">Title</th>
                <th className="p-3">Status</th>
                <th className="p-3">Category</th>
                <th className="p-3">EUR / GBP</th>
                <th className="p-3">Etsy Link</th>
                <th className="p-3">Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((product) => {
                const thumb = product.images[0]?.url;
                return (
                  <tr key={product.id} className="hover:bg-surface-alt/50">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        name="productIds"
                        value={product.id}
                        className="size-4 accent-text"
                      />
                    </td>
                    <td className="p-3">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="block size-12 overflow-hidden border border-border bg-surface-alt"
                      >
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb}
                            alt={product.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[10px] text-text-muted">
                            —
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="p-3 font-medium">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="hover:underline"
                      >
                        {product.title}
                      </Link>
                      <p className="text-[11px] font-normal text-text-muted">
                        /{product.slug}
                      </p>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-block border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] ${
                          product.status === "PUBLISHED"
                            ? "border-emerald-700/30 bg-emerald-50 text-emerald-900"
                            : product.status === "DRAFT"
                              ? "border-accent/60 bg-surface-alt text-text"
                              : "border-border bg-bg text-text-muted"
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>
                    <td className="p-3">{product.category?.name ?? "—"}</td>
                    <td className="p-3">
                      {product.priceType === "ON_ETSY"
                        ? "On Etsy"
                        : `${product.priceEUR ? `€${product.priceEUR}` : "—"} / ${product.priceGBP ? `£${product.priceGBP}` : "derived"}`}
                    </td>
                    <td className="p-3">
                      {product.etsyUrl ? (
                        <div className="flex flex-col gap-0.5">
                          <span
                            className={`text-[10px] font-medium uppercase tracking-[0.08em] ${
                              product.linkStatus === "UNAVAILABLE"
                                ? "text-amber-800"
                                : "text-emerald-800"
                            }`}
                          >
                            {product.linkStatus ?? "VERIFIED"}
                          </span>
                          <a
                            href={product.etsyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] underline text-text-muted hover:text-text"
                          >
                            Open Etsy ↗
                          </a>
                        </div>
                      ) : (
                        <span className="text-[11px] text-text-muted">Missing</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-text-muted">
                          {[
                            product.images.length === 0 ? "No img" : null,
                            product.priceType !== "ON_ETSY" &&
                            isPriceStale(product.priceVerifiedAt)
                              ? "Stale price"
                              : null,
                            !product.seoTitle ? "No SEO" : null,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Ready"}
                        </span>
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="border border-border bg-bg px-2.5 py-1 text-[11px] font-medium hover:border-text"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-text-muted">
                    No products match this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </form>
    </AdminShell>
  );
}
