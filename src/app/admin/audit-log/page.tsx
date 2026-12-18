import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/admin-auth";
import { getPrismaClient } from "@/lib/prisma";

export default function AdminAuditLogPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminAuditLogContent />
    </Suspense>
  );
}

async function AdminAuditLogContent() {
  const session = await requireAdmin("OWNER");
  const prisma = getPrismaClient();

  const logs = prisma
    ? await prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      })
    : [];

  return (
    <AdminShell session={session}>
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl">Audit Log</h1>
        <p className="mt-1 text-xs text-text-muted">
          Latest 100 recorded changes across products, prices, Etsy links, settings, inquiries, and logins.
        </p>
      </div>

      <div className="mt-6 overflow-x-auto border border-border">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-border bg-surface-alt text-text-muted">
            <tr>
              <th className="p-3">Timestamp</th>
              <th className="p-3">User ID</th>
              <th className="p-3">Action</th>
              <th className="p-3">Entity</th>
              <th className="p-3">Target</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="p-3 whitespace-nowrap">{log.createdAt.toISOString()}</td>
                <td className="p-3 font-mono">{log.userId.slice(0, 12)}...</td>
                <td className="p-3 font-medium">{log.action}</td>
                <td className="p-3">{log.entity}</td>
                <td className="p-3 font-mono">{log.entityId ?? "—"}</td>
                <td className="p-3 font-mono text-[11px] text-text-muted">
                  {log.diff ? JSON.stringify(log.diff) : "—"}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-text-muted">
                  No audit events recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
