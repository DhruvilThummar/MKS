import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { CsvImporter } from "@/components/admin/csv-importer";
import { requireAdmin } from "@/lib/admin-auth";
import { getSiteSettings } from "@/lib/settings";

export default function AdminProductsImportPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminProductsImportContent />
    </Suspense>
  );
}

async function AdminProductsImportContent() {
  const [session, settings] = await Promise.all([
    requireAdmin("EDITOR"),
    getSiteSettings(),
  ]);

  return (
    <AdminShell session={session}>
      <div className="border-b border-border pb-6">
        <h1 className="font-serif text-4xl">Import Products from Etsy CSV</h1>
        <p className="mt-2 text-xs text-text-muted">
          Upload your Etsy Shop Manager CSV export, map columns, and review warnings before creating product drafts.
        </p>
      </div>
      <div className="mt-8">
        <CsvImporter allowEtsyMe={settings.allowEtsyMe} />
      </div>
    </AdminShell>
  );
}
