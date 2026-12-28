import type { Metadata } from "next";
import { BespokeInquiryForm } from "@/components/bespoke-inquiry-form";
import { JsonLd } from "@/components/json-ld";
import {
  buildBespokeServiceJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = buildPageMetadata({
  title: "Bespoke Jewelry Commissions",
  description:
    "Commission custom fine jewelry with MKS Fine Jewelry. Share your design idea, materials, and inspiration.",
  path: "/bespoke",
  imageUrl: "/images/preview/atelier-craft.jpg",
  imageAlt: "MKS Fine Jewelry bespoke studio craftsmanship",
});

export default async function BespokePage() {
  const settings = await getSiteSettings();

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Bespoke", path: "/bespoke" },
        ])}
      />
      <JsonLd data={buildBespokeServiceJsonLd(settings)} />
      <header className="max-w-3xl border-b border-border pb-8 sm:pb-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
          Custom Commissions
        </p>
        <h1 className="mt-2 font-serif text-4xl tracking-[-0.03em] sm:mt-3 sm:text-5xl lg:text-6xl">
          Your Idea. Made Real.
        </h1>
        <p className="mt-4 text-sm leading-6 text-text-muted sm:mt-5 sm:text-base sm:leading-7">
          Collaborate directly with MKS Fine Jewelry to shape an heirloom ring,
          pendant, or milestone piece around your story, preferred metals, and
          stones.
        </p>
        <a
          href="#bespoke-form"
          className="mt-6 inline-flex min-h-11 items-center bg-text px-6 text-xs font-medium uppercase tracking-[0.14em] text-white sm:mt-7 sm:min-h-12"
        >
          Discuss Your Design
        </a>
      </header>

      <section className="grid gap-5 border-b border-border py-10 sm:grid-cols-2 sm:gap-6 sm:py-14 lg:grid-cols-4 lg:gap-8">
        <div className="sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
            The Process
          </p>
          <h2 className="mt-3 font-serif text-3xl">How bespoke works</h2>
          <p className="mt-3 text-sm leading-6 text-text-muted">
            We review every inquiry personally and reply {settings.bespokeResponseTime}.
          </p>
        </div>
        <div className="border border-border bg-surface-alt p-6">
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">01 · Share</p>
          <h3 className="mt-3 font-serif text-2xl">Your Vision</h3>
          <p className="mt-2 text-sm leading-6 text-text-muted">
            Describe the occasion, silhouette, metal preferences, and attach up to three inspiration photos.
          </p>
        </div>
        <div className="border border-border bg-surface-alt p-6">
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">02 · Refine</p>
          <h3 className="mt-3 font-serif text-2xl">Materials &amp; Quote</h3>
          <p className="mt-2 text-sm leading-6 text-text-muted">
            We confirm material options, gemstone availability, lead time, and clear pricing before anything begins.
          </p>
        </div>
        <div className="border border-border bg-surface-alt p-6">
          <p className="text-xs uppercase tracking-[0.12em] text-text-muted">03 · Create</p>
          <h3 className="mt-3 font-serif text-2xl">Craft &amp; Order</h3>
          <p className="mt-2 text-sm leading-6 text-text-muted">
            Once finalized, your custom listing is completed securely through our official Etsy storefront.
          </p>
        </div>
      </section>

      <section id="bespoke-form" className="grid gap-10 py-14 lg:grid-cols-[1fr_1.45fr]">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
            Start a Conversation
          </p>
          <h2 className="mt-3 font-serif text-4xl">Bespoke Design Inquiry</h2>
          <p className="mt-4 text-sm leading-6 text-text-muted">
            Tell us what you have in mind. Submitting an inquiry carries zero obligation and is not an order or payment commitment.
          </p>
          <dl className="mt-8 space-y-4 border-t border-border pt-6 text-sm">
            <div>
              <dt className="font-medium text-text">Possibilities</dt>
              <dd className="mt-1 text-text-muted">
                Custom ring proportions, engraving, stone selection, bridal sets, and meaningful heirloom gifts.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-text">Privacy of uploads</dt>
              <dd className="mt-1 text-text-muted">
                Reference images are stored privately, stripped of location/EXIF metadata, and accessible only to MKS administrators.
              </dd>
            </div>
          </dl>
        </div>

        <BespokeInquiryForm
          responseTime={settings.bespokeResponseTime}
          turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
        />
      </section>
    </main>
  );
}
