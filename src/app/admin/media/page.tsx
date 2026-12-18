import { Suspense } from "react";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { MediaManager } from "@/components/admin/media-manager";
import { requireAdmin } from "@/lib/admin-auth";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

export default function AdminMediaPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminMediaContent />
    </Suspense>
  );
}

async function AdminMediaContent() {
  const session = await requireAdmin("EDITOR");
  const prisma = getPrismaClient();
  const settings = await getSiteSettings();

  const [categories, collections] = prisma
    ? await Promise.all([
        prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.collection.findMany({ orderBy: { sortOrder: "asc" } }),
      ])
    : await readLocalStore().then(
        (store) => [store.categories, store.collections] as const,
      );

  return (
    <AdminShell session={session}>
      <MediaManager
        initialMedia={{
          heroPrimaryImageUrl: settings.heroPrimaryImageUrl,
          heroPrimaryImageAlt: settings.heroPrimaryImageAlt,
          heroSecondaryImageUrl: settings.heroSecondaryImageUrl,
          heroSecondaryImageAlt: settings.heroSecondaryImageAlt,
          instagramImages: settings.instagramImages,
        }}
        categories={categories}
        collections={collections}
      />
    </AdminShell>
  );
}
