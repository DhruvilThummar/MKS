import type { Metadata } from "next";
import Link from "next/link";
import { ExternalArrow } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = buildPageMetadata({
  title: "Shipping & Buying on Etsy",
  description:
    "How checkout, shipping, duties, VAT, and tracking are handled securely through MKS Fine Jewelry's official Etsy store.",
  path: "/shipping",
});

export default async function ShippingPage() {
  const settings = await getSiteSettings();

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shipping & Buying on Etsy", path: "/shipping" },
        ])}
      />
      <header className="max-w-3xl border-b border-border pb-8 sm:pb-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
          Checkout &amp; Fulfillment
        </p>
        <h1 className="mt-2 font-serif text-[clamp(2rem,6vw,3.75rem)] leading-[1.04] tracking-[-0.03em] sm:mt-3">
          Shipping &amp; Buying on Etsy
        </h1>
      </header>

      <div className="grid gap-8 py-10 sm:gap-10 sm:py-12 md:grid-cols-[200px_1fr] lg:grid-cols-[240px_1fr]">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
          Etsy Checkout
        </p>
        <div className="max-w-2xl space-y-6 text-base leading-7 text-text-muted">
          <p>
            {settings.brandName} uses Etsy as its official checkout. Selecting{" "}
            <strong className="font-medium text-text">View &amp; Buy on Etsy</strong>{" "}
            takes you directly to the matching product listing on Etsy.
          </p>
          <p>
            Available shipping methods, estimated dispatch and delivery windows,
            applicable local VAT or import duties, and parcel tracking are
            calculated and confirmed in Etsy checkout prior to payment.
          </p>
          <p>
            For returns, exchanges, and buyer protection terms, please review the
            verified policies on each Etsy listing and our official Etsy storefront.
          </p>

          <div className="flex flex-wrap gap-5 pt-4 text-sm">
            {settings.etsyShopUrl && (
              <a
                href={settings.etsyShopUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 bg-text px-5 text-white"
              >
                Read Official Etsy Shop Policies
                <ExternalArrow />
              </a>
            )}
            <Link
              href="/faq"
              className="inline-flex min-h-11 items-center border border-text px-5 text-text"
            >
              Read FAQ
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
