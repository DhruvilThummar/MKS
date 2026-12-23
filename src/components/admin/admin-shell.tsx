"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminSession } from "@/lib/admin-auth";
import { MksBrandLogo } from "../mks-brand-logo";

const navGroups = [
  {
    group: "Catalog",
    items: [
      { label: "Dashboard", href: "/admin", ownerOnly: false },
      { label: "Products", href: "/admin/products", ownerOnly: false },
      { label: "Categories", href: "/admin/categories", ownerOnly: false },
      { label: "Collections", href: "/admin/collections", ownerOnly: false },
      { label: "CSV Import", href: "/admin/products/import", ownerOnly: false },
    ],
  },
  {
    group: "Visual Studio",
    items: [
      { label: "Site Images", href: "/admin/media", ownerOnly: false },
      { label: "Shop the Look", href: "/admin/shop-the-look", ownerOnly: false },
    ],
  },
  {
    group: "Operations",
    items: [
      { label: "Inquiries", href: "/admin/inquiries", ownerOnly: false },
      { label: "Analytics", href: "/admin/analytics", ownerOnly: false },
      { label: "FAQ", href: "/admin/faq", ownerOnly: false },
    ],
  },
  {
    group: "System",
    items: [
      { label: "Settings", href: "/admin/settings", ownerOnly: true },
      { label: "Audit Log", href: "/admin/audit-log", ownerOnly: true },
    ],
  },
] as const;

export function AdminShell({
  session,
  children,
}: {
  session: AdminSession;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function handleSignOut() {
    await fetch("/api/admin/auth/session", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  }

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.ownerOnly || session.role === "OWNER",
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="min-h-screen bg-bg text-text lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 z-30 border-b border-border bg-surface-alt px-4 py-3.5 sm:p-5 lg:static lg:flex lg:min-h-screen lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 lg:block lg:border-b lg:border-border lg:pb-4">
          <div className="min-w-0">
            <Link href="/admin" className="inline-block transition-opacity hover:opacity-85">
              <MksBrandLogo variant="dark" size="admin" />
            </Link>
            <p className="mt-1 truncate text-[11px] text-text-muted sm:text-xs">
              Studio · {session.email} ({session.role})
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 lg:mt-3 lg:flex lg:items-center lg:justify-between">
            <Link
              href="/"
              target="_blank"
              className="text-xs underline decoration-border underline-offset-4 hover:decoration-text"
            >
              Public site ↗
            </Link>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              className="inline-flex min-h-9 items-center border border-border bg-bg px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-text lg:hidden"
            >
              {mobileNavOpen ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        <nav
          className={`${mobileNavOpen ? "mt-4 block" : "hidden"} max-h-[70vh] space-y-4 overflow-y-auto lg:mt-5 lg:block lg:max-h-none lg:flex-1 lg:space-y-5 lg:overflow-visible`}
          aria-label="Admin navigation"
        >
          {visibleGroups.map((group) => (
            <div key={group.group}>
              <p className="px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted">
                {group.group}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
                {group.items.map((item) => {
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNavOpen(false)}
                      className={`border-l-2 px-3 py-2 text-xs transition-colors sm:text-sm ${
                        active
                          ? "border-accent bg-text font-medium text-white"
                          : "border-transparent text-text-muted hover:bg-bg hover:text-text"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div
          className={`${mobileNavOpen ? "mt-4 block" : "hidden"} border-t border-border pt-4 lg:mt-6 lg:block`}
        >
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-10 w-full border border-border bg-bg px-3 text-left text-xs font-medium hover:border-text"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 p-4 sm:p-6 lg:p-10">{children}</main>
    </div>
  );
}
