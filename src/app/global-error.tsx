"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#f7f4ef] px-4 text-[#111111]">
        <div
          role="alert"
          className="max-w-lg border border-[#dcd6cc] bg-white p-8 text-center"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#4c4944]">
            MKS Fine Jewelry
          </p>
          <h1 className="mt-3 font-serif text-3xl">Something went wrong</h1>
          <p className="mt-3 text-sm leading-6 text-[#4c4944]">
            The page encountered an unexpected error. Please retry to reload safely.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 inline-flex min-h-11 items-center justify-center bg-[#111111] px-6 text-xs font-medium uppercase tracking-[0.14em] text-white active:scale-[0.98]"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
