"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { dedupeInFlight } from "@/lib/async-utils";
import { readConsentCookie } from "./cookie-banner";

export function PageViewTracker({
  analyticsMode,
}: {
  analyticsMode: "consent_only" | "cookieless";
}) {
  const pathname = usePathname();
  const lastTrackedRef = useRef<{ path: string; at: number } | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    function sendView() {
      const consent = readConsentCookie();
      if (analyticsMode === "consent_only" && !consent?.analytics) return;
      if (analyticsMode === "cookieless" && consent && !consent.analytics) return;

      const now = Date.now();
      if (
        lastTrackedRef.current &&
        lastTrackedRef.current.path === pathname &&
        now - lastTrackedRef.current.at < 2000
      ) {
        return;
      }
      lastTrackedRef.current = { path: pathname, at: now };

      const body = JSON.stringify({
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      });

      void dedupeInFlight(
        `pageview:${pathname}`,
        async () => {
          if (navigator.sendBeacon) {
            navigator.sendBeacon(
              "/api/analytics/pageview",
              new Blob([body], { type: "application/json" }),
            );
            return;
          }
          await fetch("/api/analytics/pageview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: true,
          }).catch(() => {});
        },
        { ttlMs: 1500 },
      );
    }

    sendView();
    window.addEventListener("mks:consent-changed", sendView);
    return () => window.removeEventListener("mks:consent-changed", sendView);
  }, [pathname, analyticsMode]);

  return null;
}
