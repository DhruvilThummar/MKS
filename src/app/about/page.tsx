import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildWebPageJsonLd,
} from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = buildPageMetadata({
  title: "About",
  description:
    "Discover the design philosophy, craftsmanship, and honest materials behind MKS Fine Jewelry.",
  path: "/about",
  imageUrl: "/images/preview/atelier-craft.jpg",
  imageAlt: "MKS Fine Jewelry design studio",
});

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const approvedClaims = settings.claimsRegister.filter((c) => c.approved);

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />
      <JsonLd
        data={buildWebPageJsonLd({
          type: "AboutPage",
          name: "About MKS Fine Jewelry",
          description:
            "Discover the design philosophy, craftsmanship, and honest materials behind MKS Fine Jewelry.",
          path: "/about",
        })}
      />
      <header className="max-w-3xl border-b border-border pb-8 sm:pb-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
          The House
        </p>
        <h1 className="mt-2 font-serif text-[clamp(2rem,6vw,3.75rem)] leading-[1.04] tracking-[-0.03em] sm:mt-3">
          Designed With Intention.
        </h1>
        <p className="mt-4 text-sm leading-6 text-text-muted sm:mt-5 sm:text-base sm:leading-7">
          {settings.brandName} exists to turn personal ideas into fine jewelry
          with enduring proportion and meaning.
        </p>
      </header>

      <div className="grid gap-8 py-10 sm:gap-10 sm:py-12 md:grid-cols-[200px_1fr] lg:grid-cols-[240px_1fr]">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
          Philosophy &amp; Craft
        </p>
        <div className="max-w-2xl space-y-6 text-base leading-7 text-text-muted">
          <p>
            Our approach centers on restrained silhouettes, thoughtful detail,
            and transparent material descriptions—giving every buyer clear
            context before completing their purchase on our official Etsy store.
          </p>
          <p>
            Every piece listed on this website states its verified metal type,
            material details, and gemstone specifications accurately, without
            exaggerated claims or undisclosed compromises.
          </p>
          {approvedClaims.length > 0 && (
            <div className="border-t border-border pt-6">
              <h2 className="font-serif text-2xl text-text">Verified Commitments</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
                {approvedClaims.map((claim) => (
                  <li key={claim.id}>{claim.claimText}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-6 pt-4 text-sm">
            <Link href="/shop" className="border-b border-text pb-1 font-medium text-text">
              Explore the Catalog
            </Link>
            <Link href="/bespoke" className="border-b border-text pb-1 font-medium text-text">
              Begin a Bespoke Commission
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
