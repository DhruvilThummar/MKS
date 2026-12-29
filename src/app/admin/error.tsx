"use client";

import { useEffect } from "react";
import { ErrorStateCard } from "@/components/error-state";

export default function AdminRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin-route-error]", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <ErrorStateCard
        eyebrow="Studio Error"
        title="Could not load this studio view"
        message="Retry this request or return to the admin dashboard. No unsaved destructive action was committed."
        onRetry={() => reset()}
        homeHref="/admin"
        homeLabel="Admin Dashboard"
      />
    </main>
  );
}
