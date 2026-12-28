"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CloseIcon } from "./icons";

const DISMISS_KEY = "mks_announcement_dismissed";

function subscribeDismiss(callback: () => void) {
  window.addEventListener("mks:announcement-dismissed", callback);
  return () => window.removeEventListener("mks:announcement-dismissed", callback);
}

function getDismissSnapshot(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function AnnouncementBar({
  enabled,
  text,
  linkText,
  linkHref,
}: {
  enabled: boolean;
  text: string;
  linkText: string;
  linkHref: string;
}) {
  const dismissed = useSyncExternalStore(
    subscribeDismiss,
    getDismissSnapshot,
    () => false,
  );

  if (!enabled || !text || dismissed) return null;

  function handleDismiss() {
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
    window.dispatchEvent(new CustomEvent("mks:announcement-dismissed"));
  }

  return (
    <div className="border-b border-accent/30 bg-text text-[11px] tracking-[0.06em] text-bg">
      <div className="mx-auto flex min-h-9 max-w-[1380px] items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-10">
        <p className="flex-1 text-center leading-5">
          <span>{text}</span>
          {linkText && linkHref && (
            <>
              {" "}
              <Link
                href={linkHref}
                className="text-bg underline decoration-accent underline-offset-4 transition-opacity hover:opacity-80"
              >
                {linkText}
              </Link>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss announcement"
          className="inline-flex size-7 shrink-0 items-center justify-center text-bg/70 transition-colors hover:text-bg"
        >
          <CloseIcon className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
