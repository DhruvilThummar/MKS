import { Suspense } from "react";
import {
  purgeExpiredClosedInquiriesAction,
  updateInquiryStatusAction,
} from "@/app/admin/actions";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { getPrismaClient } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

export default function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminInquiriesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminInquiriesContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const session = await requireAdmin("EDITOR");
  const { status = "ALL", q = "" } = await searchParams;
  const prisma = getPrismaClient();
  const settings = await getSiteSettings();

  if (!prisma) {
    return (
      <AdminShell session={session}>
        <h1 className="font-serif text-4xl">Inquiries</h1>
        <p className="mt-4 text-sm text-text-muted">Database not configured.</p>
      </AdminShell>
    );
  }

  const inquiries = await prisma.inquiry.findMany({
    where:
      status !== "ALL"
        ? { status: status as "NEW" | "IN_PROGRESS" | "REPLIED" | "CLOSED" | "ARCHIVED" }
        : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      attachments: true,
      notes: { orderBy: { createdAt: "desc" } },
    },
  });

  const query = q.trim().toLowerCase();
  const visible = query
    ? inquiries.filter(
        (inq) =>
          inq.name.toLowerCase().includes(query) ||
          inq.email.toLowerCase().includes(query) ||
          inq.description.toLowerCase().includes(query),
      )
    : inquiries;

  return (
    <AdminShell session={session}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl">Bespoke Inquiries</h1>
          <p className="mt-1 text-xs text-text-muted">
            {visible.length} inquiries · Closed records retained for {settings.inquiryRetentionMonths} months
          </p>
        </div>

        {session.role === "OWNER" && (
          <form action={purgeExpiredClosedInquiriesAction}>
            <button
              type="submit"
              className="min-h-10 border border-border px-4 text-xs font-medium hover:border-text"
            >
              Purge Expired Closed Inquiries
            </button>
          </form>
        )}
      </div>

      <form method="GET" className="mt-6 flex flex-wrap gap-3 text-xs">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name, email, or notes..."
          className="min-h-10 w-64 border border-border bg-bg px-3 text-sm"
        />
        <select
          name="status"
          defaultValue={status}
          className="min-h-10 border border-border bg-bg px-3 text-sm"
        >
          <option value="ALL">All statuses</option>
          <option value="NEW">New</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="REPLIED">Replied</option>
          <option value="CLOSED">Closed</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <button type="submit" className="min-h-10 border border-text px-4 font-medium">
          Filter
        </button>
      </form>

      <div className="mt-6 space-y-5">
        {visible.map((inq) => (
          <article key={inq.id} className="border border-border bg-bg p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2 className="font-serif text-2xl">{inq.name}</h2>
                <p className="mt-1 text-xs text-text-muted">
                  <a href={`mailto:${inq.email}`} className="underline underline-offset-4 text-text">
                    {inq.email}
                  </a>{" "}
                  · {inq.country || "No country"} · {inq.jewelryType} ·{" "}
                  {inq.budgetRange || "No budget"} · {inq.material || "No material"}
                </p>
              </div>
              <span className="border border-border bg-surface-alt px-2.5 py-1 text-[11px] font-medium">
                {inq.status} · {inq.createdAt.toISOString().slice(0, 10)}
              </span>
            </div>

            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-text-muted">
              {inq.description}
            </p>

            {inq.attachments.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3 text-xs">
                {inq.attachments.map((att, index) => (
                  <a
                    key={att.id}
                    href={`/api/admin/inquiries/attachment?id=${encodeURIComponent(att.id)}`}
                    target="_blank"
                    rel="noopener"
                    className="border border-border bg-surface-alt px-3 py-2 underline underline-offset-4"
                  >
                    Attachment {index + 1} ({att.mime}, {Math.round(att.sizeBytes / 1024)} KB) ↗
                  </a>
                ))}
              </div>
            )}

            {inq.notes.length > 0 && (
              <div className="mt-4 border-t border-border pt-3 text-xs space-y-1.5">
                <p className="font-medium text-text">Internal Notes</p>
                {inq.notes.map((note) => (
                  <p key={note.id} className="text-text-muted">
                    [{note.createdAt.toISOString().slice(0, 10)}] {note.body}
                  </p>
                ))}
              </div>
            )}

            <form
              action={updateInquiryStatusAction}
              className="mt-5 grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-[180px_1fr_auto]"
            >
              <input type="hidden" name="id" value={inq.id} />
              <select
                name="status"
                defaultValue={inq.status}
                className="min-h-10 border border-border bg-bg px-3"
              >
                <option value="NEW">NEW</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="REPLIED">REPLIED</option>
                <option value="CLOSED">CLOSED</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
              <input
                type="text"
                name="note"
                placeholder="Add internal note (optional)..."
                className="min-h-10 border border-border bg-bg px-3"
              />
              <button type="submit" className="min-h-10 bg-text px-5 font-medium text-white">
                Update
              </button>
            </form>
          </article>
        ))}

        {visible.length === 0 && (
          <p className="border border-border p-8 text-center text-sm text-text-muted">
            No inquiries match this filter.
          </p>
        )}
      </div>
    </AdminShell>
  );
}
