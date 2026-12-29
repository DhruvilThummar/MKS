import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminResetPasswordClient } from "@/components/admin/admin-reset-password";
import { MksBrandLogo } from "@/components/mks-brand-logo";
import { isSupabaseConfigured } from "@/lib/local-admin-auth";

export const metadata: Metadata = {
  title: "Reset Admin Password",
  robots: { index: false, follow: false },
};

export default function AdminResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-8 text-center">
        <div className="flex justify-center">
          <MksBrandLogo variant="dark" size="admin" />
        </div>
        <h1 className="mt-4 font-serif text-3xl">Single-Use Password Reset</h1>
        <p className="mt-2 text-xs leading-5 text-text-muted">
          Reset links expire quickly and can only be used once.
        </p>
      </div>
      <Suspense fallback={<div className="h-64 border border-border bg-surface-alt" />}>
        <AdminResetPasswordClient supabaseEnabled={isSupabaseConfigured()} />
      </Suspense>
    </main>
  );
}
