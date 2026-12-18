import type { Metadata } from "next";
import Link from "next/link";
import { FaqAccordion } from "@/components/faq-accordion";
import { ExternalArrow } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { getPublishedFaqs } from "@/lib/catalog-data";
import { buildBreadcrumbJsonLd, buildFaqPageJsonLd } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about ordering through Etsy, shipping, materials, custom jewelry, and returns at MKS Fine Jewelry.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const [categories, settings] = await Promise.all([
    getPublishedFaqs(),
    getSiteSettings(),
  ]);

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ])}
      />
      <JsonLd data={buildFaqPageJsonLd(categories)} />

      <header className="max-w-3xl border-b border-border pb-10">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
          Questions &amp; Answers
        </p>
        <h1 className="mt-3 font-serif text-5xl tracking-[-0.03em] sm:text-6xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-5 text-base leading-7 text-text-muted">
          Clear guidance on how MKS pieces are ordered on Etsy, materials,
          shipping, bespoke commissions, and shop policies.
        </p>
      </header>

      <div className="grid gap-12 py-12 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4 text-sm text-text-muted">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-text">
            Need specific details?
          </p>
          <p className="leading-6">
            Binding shipping windows, VAT/customs charges, and return terms are
            always confirmed on each Etsy listing and in Etsy checkout.
          </p>
          {settings.etsyShopUrl && (
            <a
              href={settings.etsyShopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 text-text underline underline-offset-4"
            >
              View Etsy Shop Policies
              <ExternalArrow />
            </a>
          )}
          <div>
            <Link href="/bespoke" className="inline-flex min-h-11 items-center text-text underline underline-offset-4">
              Start a Bespoke Inquiry
            </Link>
          </div>
        </aside>

        <FaqAccordion categories={categories} />
      </div>
    </main>
  );
}
