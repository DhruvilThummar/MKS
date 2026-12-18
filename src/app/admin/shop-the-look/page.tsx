import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { ShopTheLookEditor } from "@/components/admin/shop-the-look-editor";
import { requireAdmin } from "@/lib/admin-auth";
import { getPublishedProducts } from "@/lib/catalog-data";
import { getSiteSettings } from "@/lib/settings";

export default function AdminShopTheLookPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminShopTheLookContent />
    </Suspense>
  );
}

async function AdminShopTheLookContent() {
  const session = await requireAdmin("EDITOR");
  const [settings, catalog] = await Promise.all([
    getSiteSettings(),
    getPublishedProducts(),
  ]);

  return (
    <AdminShell session={session}>
      <ShopTheLookEditor
        initial={settings.shopTheLook}
        products={catalog.products}
      />
    </AdminShell>
  );
}
