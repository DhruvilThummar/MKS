import Link from "next/link";
import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminAnalyticsData } from "@/lib/admin-queries";

export default function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminAnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminAnalyticsContent({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const session = await requireAdmin("EDITOR");
  const { days: daysRaw = "30" } = await searchParams;
  const days = [7, 30, 90].includes(Number(daysRaw)) ? Number(daysRaw) : 30;
  const data = await getAdminAnalyticsData(days);

  if (!data) {
    return (
      <AdminShell session={session}>
        <h1 className="font-serif text-4xl">Analytics</h1>
        <p className="mt-4 text-sm text-text-muted">Database not configured.</p>
      </AdminShell>
    );
  }

  return (
    <AdminShell session={session}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl">Analytics</h1>
          <p className="mt-1 text-xs text-text-muted">
            Metrics exclude known bots and prefetchers. Outbound Etsy clicks are not purchases.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {[7, 30, 90].map((d) => (
            <Link
              key={d}
              href={`/admin/analytics?days=${d}`}
              className={`inline-flex min-h-10 items-center border px-4 ${
                days === d
                  ? "border-text bg-text text-white"
                  : "border-border bg-bg"
              }`}
            >
              Last {d}d
            </Link>
          ))}
          <a
            href={`/api/admin/analytics/export?days=${days}`}
            className="inline-flex min-h-10 items-center border border-text px-4 font-medium"
          >
            Export CSV
          </a>
        </div>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-border bg-surface-alt p-5">
          <p className="text-xs text-text-muted">Consented Page Views</p>
          <p className="mt-2 font-serif text-3xl">{data.totalViews}</p>
        </div>
        <div className="border border-border bg-surface-alt p-5">
          <p className="text-xs text-text-muted">Unique Outbound Etsy Clicks</p>
          <p className="mt-2 font-serif text-3xl">{data.totalUniqueClicks}</p>
        </div>
        <div className="border border-border bg-surface-alt p-5">
          <p className="text-xs text-text-muted">Product Outbound CTR</p>
          <p className="mt-2 font-serif text-3xl">{data.overallCtr}%</p>
        </div>
        <div className="border border-border bg-surface-alt p-5">
          <p className="text-xs text-text-muted">Bespoke Submissions</p>
          <p className="mt-2 font-serif text-3xl">{data.inquiriesCount}</p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl">Product Performance ({days}d)</h2>
        <div className="mt-4 overflow-x-auto border border-border">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-border bg-surface-alt text-text-muted">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Product Views</th>
                <th className="p-3">Unique Outbound Etsy Clicks</th>
                <th className="p-3">CTR (Clicks ÷ Views)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.productRows.map((row) => (
                <tr key={row.id}>
                  <td className="p-3 font-medium">{row.title}</td>
                  <td className="p-3">{row.views}</td>
                  <td className="p-3">{row.clicks}</td>
                  <td className="p-3">{row.ctr}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10 grid gap-6 text-xs md:grid-cols-3">
        <section className="border border-border p-5">
          <h3 className="font-serif text-xl">Clicks by Country</h3>
          <ul className="mt-3 space-y-1.5">
            {data.countries.map(([k, v]) => (
              <li key={k} className="flex justify-between">
                <span>{k}</span>
                <span className="text-text-muted">{v}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border border-border p-5">
          <h3 className="font-serif text-xl">Top Referrers</h3>
          <ul className="mt-3 space-y-1.5">
            {data.referrers.map(([k, v]) => (
              <li key={k} className="flex justify-between">
                <span className="truncate">{k}</span>
                <span className="text-text-muted">{v}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border border-border p-5">
          <h3 className="font-serif text-xl">Device Split</h3>
          <ul className="mt-3 space-y-1.5">
            {data.devices.map(([k, v]) => (
              <li key={k} className="flex justify-between">
                <span className="capitalize">{k}</span>
                <span className="text-text-muted">{v}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
