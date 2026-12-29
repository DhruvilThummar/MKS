import { Suspense } from "react";
import { saveAdminUserAction } from "@/app/admin/actions";
import { AdminLoadingFallback } from "@/components/admin/admin-loading";
import { AdminShell } from "@/components/admin/admin-shell";
import { SettingsEditor } from "@/components/admin/settings-editor";
import { requireAdmin } from "@/lib/admin-auth";
import { getPrismaClient } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <AdminSettingsContent />
    </Suspense>
  );
}

async function AdminSettingsContent() {
  const session = await requireAdmin("OWNER");
  const settings = await getSiteSettings();
  const prisma = getPrismaClient();

  const adminUsers = prisma
    ? await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } })
    : [];

  return (
    <AdminShell session={session}>
      <SettingsEditor initial={settings} />

      <section className="mt-10 border border-border bg-bg p-6 text-xs">
        <h2 className="font-serif text-2xl">Admin Access Control (RBAC)</h2>
        <p className="mt-1 text-text-muted">
          Add or update Supabase Auth User UUIDs allowed to sign into /admin. All admins must complete TOTP MFA.
        </p>

        <form action={saveAdminUserAction} className="mt-4 flex flex-wrap gap-3">
          <input
            name="userId"
            required
            placeholder="Supabase User UUID"
            className="min-h-10 w-full border border-border bg-bg px-3 text-sm sm:w-80"
          />
          <select name="role" className="min-h-10 border border-border bg-bg px-3 text-sm">
            <option value="EDITOR">EDITOR (content only)</option>
            <option value="OWNER">OWNER (full access)</option>
          </select>
          <button type="submit" className="min-h-10 bg-text px-5 font-medium text-white">
            Save Admin User
          </button>
        </form>

        <ul className="mt-6 divide-y divide-border border-t border-border">
          {adminUsers.map((user) => (
            <li key={user.id} className="flex items-center justify-between py-3">
              <span className="font-mono">
                {user.id} · <strong>{user.role}</strong>
              </span>
              {user.id !== session.userId && (
                <form action={saveAdminUserAction}>
                  <input type="hidden" name="userId" value={user.id} />
                  <input type="hidden" name="remove" value="1" />
                  <button type="submit" className="underline">
                    Remove
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </AdminShell>
  );
}
