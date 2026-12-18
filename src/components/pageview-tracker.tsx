"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { readConsentCookie } from "./cookie-banner";

export function PageViewTracker({
  analyticsMode,
}: {
  analyticsMode: "consent_only" | "cookieless";
}) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    function sendView() {
      const consent = readConsentCookie();
      if (analyticsMode === "consent_only" && !consent?.analytics) return;
      if (analyticsMode === "cookieless" && consent && !consent.analytics) return;

      const body = JSON.stringify({
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      });

      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          "/api/analytics/pageview",
          new Blob([body], { type: "application/json" }),
        );
      } else {
        fetch("/api/analytics/pageview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    }

    sendView();
    window.addEventListener("mks:consent-changed", sendView);
    return () => window.removeEventListener("mks:consent-changed", sendView);
  }, [pathname, analyticsMode]);

  return null;
}
