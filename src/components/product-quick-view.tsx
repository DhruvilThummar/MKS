"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Product } from "@/data/catalog";
import { resolveProductPrice } from "@/lib/currency";
import { useCurrency } from "./currency-context";
import { Arrow, CloseIcon, ExternalArrow } from "./icons";

type ProductQuickViewContextValue = {
  openQuickView: (product: Product, placement?: string) => void;
  closeQuickView: () => void;
};

const ProductQuickViewContext = createContext<ProductQuickViewContextValue>({
  openQuickView: () => {},
  closeQuickView: () => {},
});

const RECENT_ETSY_KEY = "mks_recent_etsy_slug";
const RECENT_ETSY_EVENT = "mks:recent-etsy-changed";

function subscribeRecentEtsy(callback: () => void) {
  window.addEventListener(RECENT_ETSY_EVENT, callback);
  return () => window.removeEventListener(RECENT_ETSY_EVENT, callback);
}

function readRecentEtsySlug(): string | null {
  try {
    return window.sessionStorage.getItem(RECENT_ETSY_KEY);
  } catch {
    return null;
  }
}

function writeRecentEtsySlug(slug: string | null) {
  try {
    if (slug) {
      window.sessionStorage.setItem(RECENT_ETSY_KEY, slug);
    } else {
      window.sessionStorage.removeItem(RECENT_ETSY_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
  window.dispatchEvent(new CustomEvent(RECENT_ETSY_EVENT));
}

function isProductAvailable(product: Product): boolean {
  return Boolean(product.etsyUrl) && product.linkStatus !== "UNAVAILABLE";
}

function getEtsyRedirectPath(slug: string, placement: string): string {
  return `/go/${slug}?placement=${encodeURIComponent(placement)}`;
}

function openEtsyPopupWindow(url: string): Window | null {
  if (typeof window === "undefined") return null;
  const width = Math.min(1120, Math.max(360, Math.round(window.screen.availWidth * 0.82)));
  const height = Math.min(780, Math.max(480, Math.round(window.screen.availHeight * 0.84)));
  const left = Math.round(window.screenX + Math.max(0, (window.outerWidth - width) / 2));
  const top = Math.round(window.screenY + Math.max(0, (window.outerHeight - height) / 2));
  const features = `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;

  const popup = window.open(url, "mks_etsy_window", features);
  if (!popup || popup.closed) {
    return null;
  }

  try {
    popup.opener = null;
    popup.focus();
  } catch {
    // Ignore cross-origin focus/opener restrictions
  }
  return popup;
}

function getRecommendedProducts(products: Product[], active: Product): Product[] {
  const others = products.filter((item) => item.slug !== active.slug);
  const scored = others.map((item, index) => {
    const sameCategory = item.category === active.category ? 2 : 0;
    const sharedCollection = item.collections?.some((col) =>
      active.collections?.some((activeCol) => activeCol.slug === col.slug),
    )
      ? 2
      : 0;
    const availableBoost = isProductAvailable(item) ? 1 : 0;
    return {
      item,
      score: sameCategory + sharedCollection + availableBoost,
      index,
    };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, 4).map((entry) => entry.item);
}

function QuickViewUrlSync({
  products,
  onSyncProduct,
}: {
  products: Product[];
  onSyncProduct: (product: Product) => void;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const productSlug = searchParams.get("product");
  const lastHandledSlug = useRef<string | null>(null);

  useEffect(() => {
    if (!productSlug || pathname.startsWith("/admin")) {
      lastHandledSlug.current = null;
      return;
    }
    if (lastHandledSlug.current === productSlug) return;
    const match = products.find((item) => item.slug === productSlug);
    if (match) {
      lastHandledSlug.current = productSlug;
      onSyncProduct(match);
    }
  }, [productSlug, pathname, products, onSyncProduct]);

  return null;
}

function QuickViewWelcomeDock({
  recentEtsyProduct,
  activeProduct,
  onRestore,
  onDismiss,
}: {
  recentEtsyProduct: Product | null;
  activeProduct: Product | null;
  onRestore: (product: Product) => void;
  onDismiss: () => void;
}) {
  const pathname = usePathname();

  if (activeProduct || !recentEtsyProduct || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <aside
      aria-label="Return to recently viewed piece"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] flex items-center gap-2 border border-accent/60 bg-text px-3 py-2 text-bg shadow-[0_18px_45px_rgba(17,17,17,0.28)] min-[375px]:gap-2.5 min-[375px]:px-3.5 min-[375px]:py-2.5 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-sm sm:gap-3 sm:px-4 sm:py-3"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-accent">
          Welcome back to MKS
        </p>
        <p className="mt-0.5 truncate font-serif text-sm text-bg sm:text-base">
          {recentEtsyProduct.title}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onRestore(recentEtsyProduct)}
        className="inline-flex min-h-9 shrink-0 items-center gap-1 border border-accent/70 px-3 text-[11px] font-medium uppercase tracking-[0.1em] text-bg transition-colors hover:bg-bg hover:text-text"
      >
        Similar
        <Arrow className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss return bar"
        className="inline-flex size-8 shrink-0 items-center justify-center text-bg/85 transition-colors hover:text-bg"
      >
        <CloseIcon className="size-4" />
      </button>
    </aside>
  );
}

export function ProductQuickViewProvider({
  products,
  children,
}: {
  products: Product[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { currency, eurToGbpRate } = useCurrency();
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [placement, setPlacement] = useState<string>("quick_view");
  const [popupState, setPopupState] = useState<
    "idle" | "opened" | "returned" | "blocked"
  >("idle");
  const [popupOpen, setPopupOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<Window | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const recentEtsySlug = useSyncExternalStore(
    subscribeRecentEtsy,
    readRecentEtsySlug,
    () => null,
  );

  const closeEtsyPopupIfOpen = useCallback(() => {
    if (popupRef.current) {
      try {
        if (!popupRef.current.closed) {
          popupRef.current.close();
        }
      } catch {
        // Ignore cross-origin close restrictions
      }
      popupRef.current = null;
    }
    setPopupOpen(false);
  }, []);

  const launchEtsyForProduct = useCallback(
    (product: Product, nextPlacement: string) => {
      const popup = openEtsyPopupWindow(
        getEtsyRedirectPath(product.slug, nextPlacement),
      );
      if (popup) {
        popupRef.current = popup;
        setPopupOpen(true);
        setPopupState("opened");
        writeRecentEtsySlug(product.slug);
      } else {
        popupRef.current = null;
        setPopupOpen(false);
        setPopupState("blocked");
      }
    },
    [],
  );

  const openQuickView = useCallback(
    (product: Product, nextPlacement = "quick_view") => {
      setActiveProduct(product);
      setPlacement(nextPlacement);

      if (isProductAvailable(product)) {
        launchEtsyForProduct(product, nextPlacement);
      } else {
        setPopupState("idle");
        setPopupOpen(false);
      }
    },
    [launchEtsyForProduct],
  );

  const syncProductFromUrl = useCallback((product: Product) => {
    setActiveProduct(product);
    setPlacement("direct_link");
    setPopupState("idle");
    setPopupOpen(false);
  }, []);

  const closeQuickView = useCallback(() => {
    closeEtsyPopupIfOpen();
    setActiveProduct(null);
    setPopupState("idle");

    if (typeof window !== "undefined") {
      const currentParams = new URLSearchParams(window.location.search);
      if (currentParams.has("product")) {
        currentParams.delete("product");
        const query = currentParams.toString();
        const currentPath = window.location.pathname || "/";
        router.replace(query ? `${currentPath}?${query}` : currentPath, {
          scroll: false,
        });
      }
    }
  }, [closeEtsyPopupIfOpen, router]);

  useEffect(() => {
    if (!activeProduct) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeQuickView();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handleReturnToMks() {
      const popupClosed = !popupRef.current || popupRef.current.closed;
      if (popupClosed) {
        popupRef.current = null;
        setPopupOpen(false);
      }
      setPopupState((current) => (current === "opened" ? "returned" : current));
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("focus", handleReturnToMks);
    document.addEventListener("visibilitychange", handleReturnToMks);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("focus", handleReturnToMks);
      document.removeEventListener("visibilitychange", handleReturnToMks);
      previousFocusRef.current?.focus({ preventScroll: true });
    };
  }, [activeProduct, closeQuickView]);

  useEffect(() => {
    if (bodyRef.current) {
      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bodyRef.current.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
  }, [activeProduct?.slug]);

  const recommended = useMemo(() => {
    if (!activeProduct) return [];
    return getRecommendedProducts(products, activeProduct);
  }, [products, activeProduct]);

  const recentEtsyProduct = useMemo(() => {
    if (!recentEtsySlug) return null;
    return products.find((item) => item.slug === recentEtsySlug) ?? null;
  }, [products, recentEtsySlug]);

  const available = activeProduct ? isProductAvailable(activeProduct) : false;
  const etsyPath = activeProduct
    ? getEtsyRedirectPath(activeProduct.slug, placement)
    : "";

  return (
    <ProductQuickViewContext.Provider value={{ openQuickView, closeQuickView }}>
      {children}

      <Suspense fallback={null}>
        <QuickViewUrlSync
          products={products}
          onSyncProduct={syncProductFromUrl}
        />
        <QuickViewWelcomeDock
          recentEtsyProduct={recentEtsyProduct}
          activeProduct={activeProduct}
          onRestore={(product) => {
            setActiveProduct(product);
            setPlacement("welcome_back_dock");
            setPopupState("returned");
            setPopupOpen(false);
          }}
          onDismiss={() => writeRecentEtsySlug(null)}
        />
      </Suspense>

      {activeProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-text/55 p-0 backdrop-blur-md sm:items-center sm:p-6"
          onClick={closeQuickView}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="mks-window-enter flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-b-0 border-border bg-bg pb-[env(safe-area-inset-bottom)] shadow-[0_32px_90px_rgba(17,17,17,0.32)] focus:outline-none sm:max-h-[90dvh] sm:rounded-2xl sm:border-b sm:pb-0"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Subtle champagne-gold luxury top hairline */}
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-accent to-transparent" />

            {/* macOS-style window title bar */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-surface-alt/90 px-3.5 py-2.5 backdrop-blur-md sm:gap-3 sm:px-5 sm:py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeQuickView}
                  aria-label="Close product window"
                  title="Close"
                  className="hidden size-3 rounded-full bg-[#ff5f57] ring-1 ring-black/15 transition-transform hover:scale-110 min-[380px]:inline-block"
                />
                <span
                  aria-hidden="true"
                  className="hidden size-3 rounded-full bg-[#febc2e]/85 ring-1 ring-black/10 min-[380px]:inline-block"
                />
                <span
                  aria-hidden="true"
                  className="hidden size-3 rounded-full bg-[#28c840]/85 ring-1 ring-black/10 min-[380px]:inline-block"
                />
                <button
                  type="button"
                  onClick={closeQuickView}
                  className="ml-2 hidden items-center gap-1 border-l border-border pl-3 text-[10px] font-medium uppercase tracking-[0.14em] text-text-muted transition-colors hover:text-text sm:inline-flex"
                >
                  ← Back to MKS
                </button>
              </div>

              {/* macOS Safari-inspired address pill */}
              <div className="flex min-w-0 max-w-sm flex-1 items-center justify-center">
                <div className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border/80 bg-bg/85 px-3 py-1 text-[11px] text-text-muted shadow-[inset_0_1px_2px_rgba(17,17,17,0.03)]">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${
                      available ? "bg-emerald-600" : "bg-accent"
                    }`}
                  />
                  <span className="truncate font-medium">
                    {available
                      ? `etsy.com · ${activeProduct.title}`
                      : `mksfinejewelry.com · ${activeProduct.category}`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeQuickView}
                aria-label="Close product window"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-border/40 hover:text-text"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>

            {/* Scrollable window body */}
            <div ref={bodyRef} className="flex-1 overflow-y-auto">
              <div className="px-4 py-6 text-center sm:px-10 sm:py-10">
                <div className="mx-auto flex max-w-xl flex-col items-center">
                  {/* Small luxury framed thumbnail */}
                  <div className="relative mb-4 aspect-[4/5] w-20 overflow-hidden border border-accent/60 bg-surface-alt p-1 shadow-[0_10px_24px_rgba(17,17,17,0.08)] sm:mb-5 sm:w-24">
                    <div className="relative h-full w-full overflow-hidden bg-surface-alt">
                      {activeProduct.images?.[0] ? (
                        <Image
                          src={activeProduct.images[0].url}
                          alt={activeProduct.images[0].alt}
                          fill
                          sizes="96px"
                          className="object-cover"
                          style={{
                            objectPosition: `${activeProduct.images[0].focalX * 100}% ${activeProduct.images[0].focalY * 100}%`,
                          }}
                        />
                      ) : (
                        <div className="h-full w-full [background:radial-gradient(circle_at_50%_58%,transparent_0_14%,rgba(197,168,128,.75)_14.5%_16.5%,transparent_17%),linear-gradient(145deg,#eee9df,#dcd3c4)]" />
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
                    {activeProduct.category}
                  </p>
                  <h2
                    id="quick-view-title"
                    className="mt-2 font-serif text-3xl leading-[1.06] tracking-[-0.025em] sm:text-4xl"
                  >
                    {activeProduct.title}
                  </h2>
                  <div className="mt-4 h-px w-12 bg-accent" aria-hidden="true" />
                </div>

                {available ? (
                  <div className="mx-auto mt-5 max-w-xl border border-border bg-surface-alt/65 p-4 shadow-[0_8px_28px_rgba(17,17,17,0.04)] sm:mt-6 sm:p-6">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                      {popupState === "returned"
                        ? "Welcome Back to MKS"
                        : popupState === "opened"
                          ? "Live in Etsy Window"
                          : popupState === "blocked"
                            ? "Popup Blocked by Browser"
                            : "Official Etsy Listing"}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-text-muted">
                      {popupState === "returned"
                        ? "Done viewing on Etsy? Return straight to the MKS collection or explore curated MKS recommendations below."
                        : popupState === "opened"
                          ? "This piece is open in a floating Etsy window. Return to MKS anytime with one click or browse recommended pieces below."
                          : popupState === "blocked"
                            ? "Your browser blocked the floating popup window. Open the live Etsy listing directly below."
                            : "Open the live Etsy listing in a separate window to view full availability, options, and secure checkout."}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
                      <button
                        type="button"
                        onClick={closeQuickView}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-text bg-bg px-5 text-xs font-medium uppercase tracking-[0.1em] text-text transition-colors hover:bg-text hover:text-white sm:w-auto"
                      >
                        ← Return to MKS
                      </button>

                      <button
                        type="button"
                        onClick={() => launchEtsyForProduct(activeProduct, placement)}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 bg-text px-5 text-xs font-medium uppercase tracking-[0.1em] text-white shadow-sm transition-all hover:bg-text/90 sm:w-auto"
                      >
                        {popupOpen
                          ? "Focus Etsy Window"
                          : "Open Etsy Window"}
                        <ExternalArrow />
                      </button>

                      {popupOpen && (
                        <button
                          type="button"
                          onClick={() => {
                            closeEtsyPopupIfOpen();
                            setPopupState("returned");
                          }}
                          className="inline-flex min-h-11 w-full items-center justify-center border border-border bg-bg px-4 text-xs font-medium text-text transition-colors hover:border-accent sm:w-auto"
                        >
                          Close Etsy Window
                        </button>
                      )}

                      <a
                        href={etsyPath}
                        target="_blank"
                        rel="noopener"
                        onClick={() => writeRecentEtsySlug(activeProduct.slug)}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 border border-border bg-bg px-4 text-xs font-medium text-text transition-colors hover:border-accent sm:w-auto"
                      >
                        New Tab
                        <ExternalArrow />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto mt-5 max-w-xl border border-border bg-surface-alt/75 p-4 shadow-[0_8px_28px_rgba(17,17,17,0.04)] sm:mt-6 sm:p-6">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                      Availability Notice
                    </p>
                    <p className="mt-2 font-serif text-2xl text-text">
                      Currently not available
                    </p>
                    <p className="mt-2 text-sm leading-6 text-text-muted">
                      This piece is currently unavailable on Etsy. Explore recommended MKS pieces below, return to the catalog, or reach out to our studio.
                    </p>
                    <div className="mt-5 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
                      <button
                        type="button"
                        onClick={closeQuickView}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 border border-border bg-bg px-5 text-xs font-medium uppercase tracking-[0.1em] text-text transition-colors hover:border-text sm:min-h-10 sm:w-auto"
                      >
                        ← Return to MKS
                      </button>
                      <Link
                        href="/contact"
                        onClick={closeQuickView}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 border border-text bg-text px-5 text-xs font-medium uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90 sm:min-h-10 sm:w-auto"
                      >
                        Contact Studio
                        <Arrow />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Site-wide MKS product recommendations at the bottom of the window */}
              {recommended.length > 0 && (
                <section
                  aria-label="Recommended MKS pieces"
                  className="border-t border-border bg-surface-alt/80 px-4 py-5 sm:px-8 sm:py-8"
                >
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                        Curated from MKS Fine Jewelry
                      </p>
                      <h3 className="mt-1 font-serif text-2xl tracking-[-0.02em] sm:text-3xl">
                        Recommended pieces
                      </h3>
                    </div>
                    <Link
                      href="/shop"
                      onClick={closeQuickView}
                      className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium underline decoration-accent underline-offset-4 hover:decoration-text"
                    >
                      View full catalog
                      <Arrow />
                    </Link>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    {recommended.map((item) => {
                      const img = item.images?.[0];
                      const itemPrice = resolveProductPrice(
                        item,
                        currency,
                        eurToGbpRate,
                      );
                      const itemAvailable = isProductAvailable(item);
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => openQuickView(item, "quick_view_recommendation")}
                          className="group flex flex-col border border-border bg-bg p-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_10px_24px_rgba(17,17,17,0.06)]"
                        >
                          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-alt">
                            {img ? (
                              <Image
                                src={img.url}
                                alt={img.alt}
                                fill
                                sizes="(max-width: 640px) 45vw, 200px"
                                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                style={{
                                  objectPosition: `${img.focalX * 100}% ${img.focalY * 100}%`,
                                }}
                              />
                            ) : (
                              <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04] [background:radial-gradient(circle_at_50%_58%,transparent_0_12%,rgba(197,168,128,.75)_12.5%_14%,transparent_14.5%),linear-gradient(145deg,#eee9df,#dcd3c4)]" />
                            )}
                          </div>
                          <span className="mt-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-text-muted">
                            {item.category}
                          </span>
                          <span className="mt-0.5 line-clamp-2 font-serif text-sm font-medium leading-5 text-text">
                            {item.title}
                          </span>
                          <span className="mt-1 text-[11px] text-text-muted">
                            {itemAvailable
                              ? itemPrice.formatted
                              : "Currently not available"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </ProductQuickViewContext.Provider>
  );
}

export function useProductQuickView() {
  return useContext(ProductQuickViewContext);
}
