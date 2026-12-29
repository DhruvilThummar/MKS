"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

const STORAGE_PREFIX = "mks_scroll:";

function readSavedScroll(key: string): number | null {
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveScroll(key: string, y: number) {
  try {
    if (y > 0) {
      window.sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, String(Math.round(y)));
    } else {
      window.sessionStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    }
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

/**
 * Preserves per-route scroll positions across back/forward (`popstate`) navigations,
 * including virtualized catalog views.
 */
export function ScrollRestorer() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const routeKey = search ? `${pathname}?${search}` : pathname;
  const popNavigationRef = useRef(false);

  useEffect(() => {
    function onPopState() {
      popNavigationRef.current = true;
    }

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (popNavigationRef.current) {
      popNavigationRef.current = false;
      const savedY = readSavedScroll(routeKey);
      if (savedY !== null) {
        let cancelled = false;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!cancelled) {
              window.scrollTo({ top: savedY, behavior: "auto" });
            }
          });
        });
        return () => {
          cancelled = true;
        };
      }
    }
  }, [routeKey]);

  useEffect(() => {
    let timer = 0;
    const persist = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        saveScroll(routeKey, window.scrollY);
      }, 120);
    };

    const handlePageHide = () => saveScroll(routeKey, window.scrollY);
    window.addEventListener("scroll", persist, { passive: true });
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      if (timer) window.clearTimeout(timer);
      saveScroll(routeKey, window.scrollY);
      window.removeEventListener("scroll", persist);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [routeKey]);

  return null;
}
