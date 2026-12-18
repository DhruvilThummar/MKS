import type { Metadata } from "next";
import Link from "next/link";
import { ExternalArrow } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Shipping & Buying on Etsy",
  description:
    "How checkout, shipping, duties, VAT, and tracking are handled securely through MKS Fine Jewelry's official Etsy store.",
  alternates: { canonical: "/shipping" },
};

export default async function ShippingPage() {
  const settings = await getSiteSettings();

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Shipping & Buying on Etsy", path: "/shipping" },
        ])}
      />
      <header className="max-w-3xl border-b border-border pb-10">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
          Checkout &amp; Fulfillment
        </p>
        <h1 className="mt-3 font-serif text-5xl tracking-[-0.03em] sm:text-6xl">
          Shipping &amp; Buying on Etsy
        </h1>
      </header>

      <div className="grid gap-10 py-12 md:grid-cols-[240px_1fr]">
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
