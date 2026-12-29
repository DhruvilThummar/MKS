import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { VirtualAuditTable } from "@/components/admin/virtual-audit-table";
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
        take: 250,
      })
    : [];

  return (
    <AdminShell session={session}>
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl">Audit Log</h1>
        <p className="mt-1 text-xs text-text-muted">
          Latest {logs.length || 250} recorded changes across products, prices, Etsy links, settings, and logins.
        </p>
      </div>

      <VirtualAuditTable
        rows={logs.map((log) => ({
          id: log.id,
          createdAt: log.createdAt.toISOString(),
          userId: log.userId,
          action: log.action,
          entity: log.entity,
          entityId: log.entityId,
          diffJson: log.diff ? JSON.stringify(log.diff) : null,
        }))}
      />
    </AdminShell>
  );
}
