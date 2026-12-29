"use client";

import Link from "next/link";

export function ErrorStateCard({
  eyebrow = "Something went wrong",
  title = "We couldn't complete that request.",
  message = "A temporary issue interrupted loading this view. You can try again without losing your place.",
  onRetry,
  homeHref = "/",
  homeLabel = "Return home",
}: {
  eyebrow?: string;
  title?: string;
  message?: string;
  onRetry?: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="mx-auto my-12 max-w-xl border border-border bg-bg p-6 text-center shadow-[0_14px_40px_rgba(17,17,17,0.06)] sm:my-20 sm:p-10"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-serif text-2xl font-normal tracking-[-0.02em] text-text sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-text-muted">{message}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mks-btn-primary min-h-11 px-6 text-xs uppercase tracking-[0.14em]"
          >
            Try again
          </button>
        )}
        <Link
          href={homeHref}
          className="mks-btn-outline min-h-11 px-5 text-xs uppercase tracking-[0.14em]"
        >
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
