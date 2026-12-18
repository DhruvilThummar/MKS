import Link from "next/link";
import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminDashboardData } from "@/lib/admin-queries";

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  const session = await requireAdmin("EDITOR");
  const data = await getAdminDashboardData();

  if (!data) {
    return (
      <AdminShell session={session}>
        <h1 className="font-serif text-4xl">Dashboard</h1>
        <p className="mt-4 text-sm text-text-muted">
          DATABASE_URL is not configured.
        </p>
      </AdminShell>
    );
  }

  return (
    <AdminShell session={session}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">
            Overview
          </p>
          <h1 className="mt-2 font-serif text-4xl">Dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/media"
            className="inline-flex min-h-10 items-center border border-border px-4 text-xs font-medium hover:border-text"
          >
            Site Images
          </Link>
          <Link
            href="/admin/shop-the-look"
            className="inline-flex min-h-10 items-center border border-border px-4 text-xs font-medium hover:border-text"
          >
            Shop the Look Dots
          </Link>
          <Link
            href="/admin/products/import"
            className="inline-flex min-h-10 items-center border border-border px-4 text-xs font-medium hover:border-text"
          >
            Import Etsy CSV
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex min-h-10 items-center bg-text px-4 text-xs font-medium text-white"
          >
            + New Product
          </Link>
        </div>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/products"
          className="group border border-border bg-surface-alt p-5 transition-colors hover:border-text"
        >
          <p className="flex items-center justify-between text-xs text-text-muted">
            <span>Products</span>
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </p>
          <p className="mt-2 font-serif text-3xl">
            {data.publishedCount}{" "}
            <span className="text-base text-text-muted">
              / {data.draftCount} drafts
            </span>
          </p>
        </Link>
        <Link
          href="/admin/categories"
          className="group border border-border bg-surface-alt p-5 transition-colors hover:border-text"
        >
          <p className="flex items-center justify-between text-xs text-text-muted">
            <span>Taxonomy</span>
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </p>
          <p className="mt-2 font-serif text-3xl">
            {data.categoryCount}{" "}
            <span className="text-base text-text-muted">
              cat · {data.collectionCount} col
            </span>
          </p>
        </Link>
        <Link
          href="/admin/analytics"
          className="group border border-border bg-surface-alt p-5 transition-colors hover:border-text"
        >
          <p className="flex items-center justify-between text-xs text-text-muted">
            <span>30-Day Outbound Etsy Clicks</span>
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </p>
          <p className="mt-2 font-serif text-3xl">{data.uniqueSessions}</p>
          <p className="mt-1 text-[11px] text-text-muted">
            {data.views30d} consented views · Clicks ≠ purchases
          </p>
        </Link>
        <Link
          href="/admin/inquiries"
          className="group border border-border bg-surface-alt p-5 transition-colors hover:border-text"
        >
          <p className="flex items-center justify-between text-xs text-text-muted">
            <span>Bespoke Inquiries</span>
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </p>
          <p className="mt-2 font-serif text-3xl">
            {data.newInquiries}{" "}
            <span className="text-base text-text-muted">
              new / {data.totalInquiries} total
            </span>
          </p>
        </Link>
      </section>

      {/* Instant Etsy Link Import Bar */}
      <form
        action="/admin/products/new"
        method="GET"
        className="mt-6 flex flex-col gap-3 border border-border bg-surface-alt p-4 text-xs sm:flex-row sm:items-end"
      >
        <label className="flex-1 font-medium">
          Quick Add Product from Etsy URL
          <input
            type="url"
            name="etsyUrl"
            required
            placeholder="https://www.etsy.com/listing/123456789/diamond-ring"
            className="mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm"
          />
        </label>
        <button
          type="submit"
          className="min-h-10 shrink-0 bg-text px-5 text-xs font-medium uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90"
        >
          Import Etsy Link →
        </button>
      </form>

      <section className="mt-8 border border-border bg-bg p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-serif text-2xl">Needs Attention</h2>
          <Link
            href="/admin/products"
            className="text-xs underline decoration-border underline-offset-4 hover:decoration-text"
          >
            Inspect Catalog →
          </Link>
        </div>
        <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/admin/products"
            className={`border p-4 transition-colors hover:border-text ${
              data.attentionItems.brokenLinks.length > 0
                ? "border-accent bg-surface-alt"
                : "border-border"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">Etsy Links</p>
              <span className="border border-border bg-bg px-2 py-0.5 font-medium">
                {data.attentionItems.brokenLinks.length}
              </span>
            </div>
            <p className="mt-1.5 text-text-muted">
              Broken, unavailable, or invalid URL
            </p>
          </Link>
          <Link
            href="/admin/products"
            className={`border p-4 transition-colors hover:border-text ${
              data.attentionItems.stalePrices.length > 0
                ? "border-accent bg-surface-alt"
                : "border-border"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">Stale Prices</p>
              <span className="border border-border bg-bg px-2 py-0.5 font-medium">
                {data.attentionItems.stalePrices.length}
              </span>
            </div>
            <p className="mt-1.5 text-text-muted">Unverified or &gt;90 days old</p>
          </Link>
          <Link
            href="/admin/products"
            className={`border p-4 transition-colors hover:border-text ${
              data.attentionItems.missingImages.length > 0
                ? "border-accent bg-surface-alt"
                : "border-border"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">Missing Images</p>
              <span className="border border-border bg-bg px-2 py-0.5 font-medium">
                {data.attentionItems.missingImages.length}
              </span>
            </div>
            <p className="mt-1.5 text-text-muted">Products without photography</p>
          </Link>
          <Link
            href="/admin/products"
            className={`border p-4 transition-colors hover:border-text ${
              data.attentionItems.missingSeo.length > 0
                ? "border-accent bg-surface-alt"
                : "border-border"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">Missing SEO</p>
              <span className="border border-border bg-bg px-2 py-0.5 font-medium">
                {data.attentionItems.missingSeo.length}
              </span>
            </div>
            <p className="mt-1.5 text-text-muted">
              Missing SEO title or description
            </p>
          </Link>
        </div>
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="border border-border bg-bg p-6">
          <h2 className="font-serif text-2xl">
            Top Products (30d Etsy Clicks)
          </h2>
          {data.topProducts.length > 0 ? (
            <ul className="mt-4 divide-y divide-border text-sm">
              {data.topProducts.map(({ product, count }) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between py-3"
                >
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="hover:underline"
                  >
                    {product.title}
                  </Link>
                  <span className="text-xs text-text-muted">{count} clicks</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-xs text-text-muted">
              No outbound clicks recorded in the last 30 days.
            </p>
          )}
        </section>

        <section className="border border-border bg-bg p-6">
          <h2 className="font-serif text-2xl">
            Top Countries &amp; Recent Activity
          </h2>
          <div className="mt-4 grid gap-6 text-xs sm:grid-cols-2">
            <div>
              <p className="font-medium uppercase tracking-[0.1em] text-text-muted">
                Countries
              </p>
              <ul className="mt-2 space-y-1.5">
                {data.topCountries.length > 0 ? (
                  data.topCountries.map(([country, count]) => (
                    <li key={country} className="flex justify-between">
                      <span>{country}</span>
                      <span className="text-text-muted">{count}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-text-muted">No country data yet.</li>
                )}
              </ul>
            </div>
            <div>
              <p className="font-medium uppercase tracking-[0.1em] text-text-muted">
                Audit Activity
              </p>
              <ul className="mt-2 space-y-1.5">
                {data.recentLogs.map((log) => (
                  <li key={log.id} className="truncate text-text-muted">
                    <span className="text-text">{log.action}</span> ·{" "}
                    {log.entity}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
