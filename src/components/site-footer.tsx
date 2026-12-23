"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { INDICATIVE_PRICE_NOTE } from "@/lib/currency";
import type { SiteSettings } from "@/lib/settings";
import { getActiveSocialLinks } from "@/lib/social-links";
import { ExternalArrow } from "./icons";
import { MksBrandLogo } from "./mks-brand-logo";
import { SocialIcon } from "./social-icons";

export function SiteFooter({
  settings,
  currentYear,
}: {
  settings: SiteSettings;
  currentYear: number;
}) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return null;
  }

  function openCookiePreferences() {
    window.dispatchEvent(new CustomEvent("mks:open-cookie-preferences"));
  }

  return (
    <footer className="border-t border-border bg-bg">
      <div className="mx-auto grid max-w-[1380px] gap-9 px-5 py-12 sm:px-6 sm:py-16 md:grid-cols-4 md:gap-10 lg:px-10 lg:py-20">
        <div className="md:col-span-2">
          <Link href="/" className="inline-flex items-center transition-opacity hover:opacity-85" aria-label={`${settings.brandName} home`}>
            <MksBrandLogo variant="dark" size="footer" brandName={settings.brandName} />
          </Link>
          <p className="mt-4 max-w-md text-sm leading-6 text-text-muted sm:mt-5">
            {settings.supportingLine}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm sm:mt-5">
            {getActiveSocialLinks(settings).map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 underline decoration-border underline-offset-4 hover:decoration-text"
              >
                <SocialIcon platform={social.platform} className="size-4 text-text-muted" />
                <span>
                  {social.label}
                  {social.handle ? ` (${social.handle})` : ""}
                </span>
                <ExternalArrow />
              </a>
            ))}
            {settings.etsyShopUrl && (
              <a
                href={settings.etsyShopUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 underline decoration-border underline-offset-4 hover:decoration-text"
              >
                Official Etsy Store
                <ExternalArrow />
              </a>
            )}
            {settings.contactEmail && (
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 hover:decoration-text"
              >
                {settings.contactEmail}
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 md:contents">
          <nav className="flex flex-col gap-1.5 text-sm sm:gap-2" aria-label="Shop and support links">
            <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
              Discover
            </p>
            <Link href="/shop" className="py-1.5 hover:underline underline-offset-4">Shop All</Link>
            <Link href="/collections" className="py-1.5 hover:underline underline-offset-4">Collections</Link>
            <Link href="/bespoke" className="py-1.5 hover:underline underline-offset-4">Bespoke</Link>
            <Link href="/about" className="py-1.5 hover:underline underline-offset-4">About</Link>
            <Link href="/shipping" className="py-1.5 hover:underline underline-offset-4">Shipping &amp; Buying on Etsy</Link>
            <Link href="/faq" className="py-1.5 hover:underline underline-offset-4">FAQ</Link>
            <Link href="/contact" className="py-1.5 hover:underline underline-offset-4">Contact</Link>
          </nav>

          <nav className="flex flex-col gap-1.5 text-sm sm:gap-2" aria-label="Legal links">
            <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
              Legal &amp; Privacy
            </p>
            <Link href="/impressum" className="py-1.5 hover:underline underline-offset-4">Impressum</Link>
            <Link href="/privacy-policy" className="py-1.5 hover:underline underline-offset-4">Privacy Policy</Link>
            <Link href="/terms" className="py-1.5 hover:underline underline-offset-4">Terms of Use</Link>
            <Link href="/cookie-policy" className="py-1.5 hover:underline underline-offset-4">Cookie Policy</Link>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="mt-1 py-1.5 text-left text-sm text-text-muted underline decoration-border underline-offset-4 hover:text-text"
            >
              Manage Cookie Preferences
            </button>
          </nav>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1380px] flex-col gap-2 px-5 py-5 text-xs text-text-muted sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
          <span>© {currentYear} {settings.brandName}. All rights reserved.</span>
          <span>{INDICATIVE_PRICE_NOTE}</span>
        </div>
        {settings.etsyAttributionText && (
          <div className="mx-auto max-w-[1380px] px-5 pb-5 text-[11px] text-text-muted sm:px-6 lg:px-10">
            {settings.etsyAttributionText}
          </div>
        )}
      </div>
    </footer>
  );
}
