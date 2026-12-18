import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: {
    default: "Admin CMS",
    template: "%s | MKS Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-10 text-xs uppercase tracking-[0.14em] text-text-muted">
          Loading Admin...
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
