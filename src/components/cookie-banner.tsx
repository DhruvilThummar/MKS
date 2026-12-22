"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useState, useSyncExternalStore } from "react";

export const CONSENT_COOKIE = "mks_consent";
export const CONSENT_VERSION = "1.0";

export type ConsentState = {
  version: string;
  essential: true;
  analytics: boolean;
  updatedAt: string;
};

let cachedRawCookie: string | undefined;
let cachedParsedConsent: ConsentState | null = null;

export function readConsentCookie(): ConsentState | null {
  if (typeof document === "undefined") return null;
  const entry = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CONSENT_COOKIE}=`));
  const rawValue = entry ? entry.slice(CONSENT_COOKIE.length + 1) : "";

  if (rawValue === cachedRawCookie) {
    return cachedParsedConsent;
  }

  cachedRawCookie = rawValue;
  if (!rawValue) {
    cachedParsedConsent = null;
    return null;
  }

  try {
    const parsed = JSON.parse(decodeURIComponent(rawValue)) as Partial<ConsentState>;
    if (typeof parsed.analytics === "boolean" && parsed.version === CONSENT_VERSION) {
      cachedParsedConsent = {
        version: CONSENT_VERSION,
        essential: true,
        analytics: parsed.analytics,
        updatedAt: parsed.updatedAt ?? "",
      };
      return cachedParsedConsent;
    }
  } catch {
    // Ignore malformed cookie
  }
  cachedParsedConsent = null;
  return null;
}

function subscribeConsent(callback: () => void) {
  window.addEventListener("mks:consent-changed", callback);
  return () => window.removeEventListener("mks:consent-changed", callback);
}

const SERVER_CONSENT_SENTINEL: ConsentState = {
  version: "SSR",
  essential: true,
  analytics: false,
  updatedAt: "",
};

function writeConsentCookie(analytics: boolean): void {
  const next: ConsentState = {
    version: CONSENT_VERSION,
    essential: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  const encoded = encodeURIComponent(JSON.stringify(next));
  document.cookie = `${CONSENT_COOKIE}=${encoded}; path=/; max-age=15552000; SameSite=Lax`;
  window.dispatchEvent(new CustomEvent("mks:consent-changed", { detail: next }));
}

export function CookieBanner({
  plausibleDomain,
  gaMeasurementId,
}: {
  plausibleDomain?: string;
  gaMeasurementId?: string;
}) {
  const pathname = usePathname();
  const consent = useSyncExternalStore(
    subscribeConsent,
    readConsentCookie,
    () => SERVER_CONSENT_SENTINEL,
  );
  const [forceOpen, setForceOpen] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analyticsChoice, setAnalyticsChoice] = useState(false);

  useEffect(() => {
    function handleOpenPreferences() {
      const current = readConsentCookie();
      setAnalyticsChoice(current?.analytics ?? false);
      setManaging(true);
      setForceOpen(true);
    }

    window.addEventListener("mks:open-cookie-preferences", handleOpenPreferences);
    return () => {
      window.removeEventListener(
        "mks:open-cookie-preferences",
        handleOpenPreferences,
      );
    };
  }, []);

  const isAdmin = pathname.startsWith("/admin");
  const isSsr = consent?.version === "SSR";
  const bannerOpen = !isAdmin && !isSsr && (consent === null || forceOpen);
  const analyticsAllowed = !isAdmin && !isSsr && Boolean(consent?.analytics);

  function acceptAll() {
    writeConsentCookie(true);
    setAnalyticsChoice(true);
    setForceOpen(false);
    setManaging(false);
  }

  function rejectAll() {
    writeConsentCookie(false);
    setAnalyticsChoice(false);
    setForceOpen(false);
    setManaging(false);
  }

  function savePreferences() {
    writeConsentCookie(analyticsChoice);
    setForceOpen(false);
    setManaging(false);
  }

  return (
    <>
      {analyticsAllowed && plausibleDomain && (
        <Script
          src="https://plausible.io/js/script.js"
          data-domain={plausibleDomain}
          strategy="afterInteractive"
        />
      )}

      {analyticsAllowed && gaMeasurementId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
            strategy="afterInteractive"
          />
          <Script id="mks-ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaMeasurementId}', { anonymize_ip: true });`}
          </Script>
        </>
      )}

      {bannerOpen && (
        <aside
          aria-label="Cookie consent"
          className="fixed inset-x-0 bottom-0 z-[90] border-t border-border bg-bg p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(17,17,17,0.08)] sm:p-6"
        >
          <div className="mx-auto max-w-[1280px]">
            <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-text">Your privacy choices</p>
                <p className="mt-1.5 text-xs leading-5 text-text-muted">
                  We use essential cookies to remember your currency and consent preferences. Optional analytics help us understand which pieces resonate most and only load if you consent.{" "}
                  <Link href="/cookie-policy" className="underline underline-offset-4">
                    Cookie Policy
                  </Link>
                </p>
              </div>

              {!managing ? (
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                  <button
                    type="button"
                    onClick={rejectAll}
                    className="inline-flex min-h-11 items-center justify-center border border-text bg-bg px-4 text-xs font-medium text-text transition-colors hover:bg-surface-alt sm:px-5"
                  >
                    Reject all
                  </button>
                  <button
                    type="button"
                    onClick={() => setManaging(true)}
                    className="inline-flex min-h-11 items-center justify-center border border-border bg-bg px-4 text-xs font-medium text-text transition-colors hover:border-text sm:px-5"
                  >
                    Manage choices
                  </button>
                  <button
                    type="button"
                    onClick={acceptAll}
                    className="col-span-2 inline-flex min-h-11 items-center justify-center border border-text bg-text px-5 text-xs font-medium text-white transition-opacity hover:opacity-90 sm:col-span-1"
                  >
                    Accept all
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap gap-5 text-xs">
                    <label className="inline-flex items-center gap-2 text-text-muted">
                      <input type="checkbox" checked disabled className="size-4 accent-text" />
                      Essential (always active)
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-text">
                      <input
                        type="checkbox"
                        checked={analyticsChoice}
                        onChange={(event) => setAnalyticsChoice(event.target.checked)}
                        className="size-4 accent-text"
                      />
                      Analytics
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={rejectAll}
                      className="inline-flex min-h-11 items-center justify-center border border-text bg-bg px-4 text-xs font-medium text-text"
                    >
                      Reject all
                    </button>
                    <button
                      type="button"
                      onClick={savePreferences}
                      className="inline-flex min-h-11 items-center justify-center border border-text bg-text px-5 text-xs font-medium text-white"
                    >
                      Save preferences
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
