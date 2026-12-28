import type { Metadata } from "next";
import Link from "next/link";
import { ExternalArrow } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { SocialIcon } from "@/components/social-icons";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildWebPageJsonLd,
} from "@/lib/seo";
import { getActiveSocialLinks, getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Reach MKS Fine Jewelry for bespoke design inquiries, order questions via Etsy, and studio correspondence.",
  path: "/contact",
});

export default async function ContactPage() {
  const settings = await getSiteSettings();

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <JsonLd
        data={buildWebPageJsonLd({
          type: "ContactPage",
          name: "Contact MKS Fine Jewelry",
          description:
            "Reach MKS Fine Jewelry for bespoke design inquiries, order questions via Etsy, and studio correspondence.",
          path: "/contact",
        })}
      />

      <header className="max-w-3xl border-b border-border pb-8 sm:pb-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
          Studio Correspondence
        </p>
        <h1 className="mt-2 font-serif text-[clamp(2rem,6vw,3.75rem)] leading-[1.04] tracking-[-0.03em] sm:mt-3">
          Contact
        </h1>
        <p className="mt-4 text-sm leading-6 text-text-muted sm:mt-5 sm:text-base sm:leading-7">
          Whether you are commissioning a custom piece or have a question about
          an existing Etsy order, here is the quickest way to reach us.
        </p>
      </header>

      <div className="grid gap-5 py-10 sm:grid-cols-2 sm:gap-6 sm:py-12 lg:grid-cols-3">
        <div className="border border-border bg-surface-alt p-5 sm:p-7">
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">
            Custom Design
          </p>
          <h2 className="mt-3 font-serif text-3xl">Bespoke Inquiries</h2>
          <p className="mt-3 text-sm leading-6 text-text-muted">
            Share your idea, materials, and inspiration images. We reply {settings.bespokeResponseTime}.
          </p>
          <Link
            href="/bespoke#bespoke-form"
            className="mt-6 inline-flex min-h-11 items-center border-b border-text text-sm font-medium"
          >
            Open bespoke inquiry form
          </Link>
        </div>

        <div className="border border-border bg-surface-alt p-5 sm:p-7">
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">
            Orders &amp; Shipping
          </p>
          <h2 className="mt-3 font-serif text-3xl">Official Etsy Store</h2>
          <p className="mt-3 text-sm leading-6 text-text-muted">
            For questions tied to an Etsy order, tracking, or listing details, message us directly on Etsy.
          </p>
          {settings.etsyShopUrl ? (
            <a
              href={settings.etsyShopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-11 items-center gap-1.5 border-b border-text text-sm font-medium"
            >
              Visit MKS on Etsy
              <ExternalArrow />
            </a>
          ) : (
            <p className="mt-6 text-xs text-text-muted">
              Official Etsy storefront link can be configured in Admin Settings.
            </p>
          )}
        </div>

        <div className="border border-border bg-surface-alt p-5 sm:p-7">
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">
            Direct &amp; Social
          </p>
          <h2 className="mt-3 font-serif text-3xl">Email &amp; Social</h2>
          <div className="mt-4 space-y-3 text-sm text-text-muted">
            {settings.contactEmail ? (
              <p>
                Email:{" "}
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="text-text underline underline-offset-4"
                >
                  {settings.contactEmail}
                </a>
              </p>
            ) : (
              <p>Business contact email will be published once configured in Admin Settings.</p>
            )}
            {getActiveSocialLinks(settings).map((social) => (
              <p key={social.id} className="flex items-center gap-2">
                <SocialIcon platform={social.platform} className="size-4 text-text" />
                <span>{social.label}:</span>
                <a
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-text underline underline-offset-4"
                >
                  {social.handle || social.label}
                  <ExternalArrow />
                </a>
              </p>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
