"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { useCurrency } from "./currency-context";
import { CloseIcon, MenuIcon, SearchIcon } from "./icons";

const leftLinks = [
  ["Shop All", "/shop"],
  ["Rings", "/category/rings"],
  ["Necklaces", "/category/necklaces"],
  ["Earrings", "/category/earrings"],
] as const;

const rightLinks = [
  ["Collections", "/collections"],
  ["Bespoke", "/bespoke"],
  ["About", "/about"],
] as const;

const allMobileLinks = [
  ["Shop All", "/shop"],
  ["Rings", "/category/rings"],
  ["Necklaces", "/category/necklaces"],
  ["Earrings", "/category/earrings"],
  ["Bracelets", "/category/bracelets"],
  ["Bridal", "/category/bridal"],
  ["Collections", "/collections"],
  ["Bespoke", "/bespoke"],
  ["About", "/about"],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
] as const;

export function SiteHeader({ brandName = "MKS Fine Jewelry" }: { brandName?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const [searchOpenForPath, setSearchOpenForPath] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const { currency, setCurrency } = useCurrency();

  const open = openForPath === pathname;
  const searchOpen = searchOpenForPath === pathname;
  const isHome = pathname === "/";
  const isOverlay = isHome && !scrolled && !open && !searchOpen;

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 36);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open && !searchOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenForPath(null);
        setSearchOpenForPath(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, searchOpen]);

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setOpenForPath(null);
    setSearchOpenForPath(null);
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  }

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header
      className={`${
        isHome ? "fixed inset-x-0 top-0" : "sticky top-0"
      } z-50 transition-all duration-300 ${
        isOverlay
          ? "border-b border-white/15 bg-gradient-to-b from-black/50 via-black/20 to-transparent text-white"
          : "border-b border-border/80 bg-bg/95 text-text backdrop-blur-md"
      }`}
    >
      <div className="mx-auto grid h-16 max-w-[1380px] grid-cols-[auto_1fr_auto] items-center gap-2 px-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:h-20 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-10">
        {/* Left Category & Shop Nav */}
        <div className="flex items-center">
          <button
            type="button"
            className="-ml-2 inline-flex size-11 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpenForPath(open ? null : pathname)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>

          <nav className="hidden items-center gap-6 xl:gap-7 lg:flex" aria-label="Primary navigation">
            {leftLinks.map(([label, href]) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center text-[11px] font-medium uppercase tracking-[0.14em] transition-opacity ${
                    active
                      ? "underline decoration-accent underline-offset-8 opacity-100"
                      : isOverlay
                        ? "text-white/90 hover:text-white"
                        : "text-text-muted hover:text-text"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Centered Maison Wordmark */}
        <Link
          href="/"
          className="flex flex-col items-center justify-center text-center"
          aria-label={`${brandName} home`}
        >
          <span className="font-serif text-[19px] leading-none tracking-[0.2em] min-[375px]:text-[22px] min-[375px]:tracking-[0.24em] sm:text-[30px] sm:tracking-[0.26em]">
            MKS
          </span>
          <span
            className={`mt-1 text-[7.5px] uppercase tracking-[0.2em] min-[375px]:text-[8px] min-[375px]:tracking-[0.24em] sm:text-[9px] sm:tracking-[0.28em] ${
              isOverlay ? "text-white/80" : "text-text-muted"
            }`}
          >
            Fine Jewelry
          </span>
        </Link>

        {/* Right Editorial Nav, Search & Currency */}
        <div className="flex items-center justify-end gap-1 min-[375px]:gap-2 sm:gap-4 xl:gap-6">
          <nav className="hidden items-center gap-6 xl:gap-7 lg:flex" aria-label="Secondary navigation">
            {rightLinks.map(([label, href]) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center text-[11px] font-medium uppercase tracking-[0.14em] transition-opacity ${
                    active
                      ? "underline decoration-accent underline-offset-8 opacity-100"
                      : isOverlay
                        ? "text-white/90 hover:text-white"
                        : "text-text-muted hover:text-text"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setOpenForPath(null);
              setSearchOpenForPath(searchOpen ? null : pathname);
            }}
            aria-expanded={searchOpen}
            aria-label={searchOpen ? "Close catalog search" : "Search jewelry"}
            className="inline-flex size-9 items-center justify-center transition-opacity hover:opacity-75 sm:size-10"
          >
            {searchOpen ? <CloseIcon className="size-4" /> : <SearchIcon className="size-4" />}
          </button>

          <label className="inline-flex min-h-11 items-center">
            <span className="sr-only">Currency</span>
            <select
              aria-label="Display currency"
              className={`h-8 border bg-transparent px-2 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors sm:h-9 sm:px-2.5 sm:text-[11px] ${
                isOverlay
                  ? "border-white/40 text-white hover:border-white"
                  : "border-border/80 text-text hover:border-text"
              }`}
              value={currency}
              onChange={(event) => setCurrency(event.target.value === "GBP" ? "GBP" : "EUR")}
            >
              <option value="EUR" className="bg-bg text-text">
                EUR (€)
              </option>
              <option value="GBP" className="bg-bg text-text">
                GBP (£)
              </option>
            </select>
          </label>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-border bg-bg px-4 py-3.5 text-text shadow-[0_14px_34px_rgba(17,17,17,0.08)] sm:px-6 lg:px-10">
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto flex max-w-[780px] items-center gap-2 border-b border-text pb-1.5"
            role="search"
            aria-label="Search MKS Fine Jewelry"
          >
            <SearchIcon className="size-4 shrink-0 text-text-muted" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search rings, earrings, gold, bridal..."
              className="min-h-9 w-full bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 bg-text px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {open && (
        <nav
          id="mobile-menu"
          className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-border bg-bg px-5 pb-6 pt-5 text-text shadow-[0_24px_60px_rgba(17,17,17,0.16)] lg:hidden"
          aria-label="Mobile navigation"
        >
          <form
            onSubmit={handleSearchSubmit}
            className="mb-5 flex items-center gap-2 border border-border bg-surface-alt/65 px-3 py-1"
            role="search"
            aria-label="Mobile catalog search"
          >
            <SearchIcon className="size-4 shrink-0 text-text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search jewelry..."
              className="min-h-9 w-full bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 text-[11px] font-medium uppercase tracking-[0.14em] text-text"
            >
              Go
            </button>
          </form>

          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-text-muted">
            Shop Jewelry
          </p>
          <div className="mt-2 flex flex-col">
            {allMobileLinks.slice(0, 6).map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpenForPath(null)}
                className="flex min-h-11 items-center justify-between border-b border-border/75 text-xs font-medium uppercase tracking-[0.16em] transition-colors hover:text-text-muted"
              >
                <span>{label}</span>
                <span aria-hidden="true" className="text-text-muted">
                  →
                </span>
              </Link>
            ))}
          </div>

          <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.2em] text-text-muted">
            Maison &amp; Support
          </p>
          <div className="mt-2 grid grid-cols-2 gap-x-4">
            {allMobileLinks.slice(6).map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpenForPath(null)}
                className="flex min-h-11 items-center border-b border-border/75 text-xs font-medium uppercase tracking-[0.14em] text-text-muted transition-colors hover:text-text"
              >
                {label}
              </Link>
            ))}
          </div>

          <div className="mt-6 border border-border bg-surface-alt/70 px-4 py-3 text-center">
            <p className="text-[10px] uppercase tracking-[0.18em] text-text-muted">
              Fine Jewelry · Everyday Luxury
            </p>
          </div>
        </nav>
      )}
    </header>
  );
}
