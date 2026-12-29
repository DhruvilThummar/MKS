"use client";

import { useEffect } from "react";
import { ErrorStateCard } from "@/components/error-state";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[route-error]", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-10">
      <ErrorStateCard
        eyebrow="Temporary Interruption"
        title="Unable to display this page right now"
        message="Please retry below. Your browsing session and saved selections remain safe."
        onRetry={() => reset()}
        homeHref="/shop"
        homeLabel="Browse Catalog"
      />
    </main>
  );
}
