import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "About",
  description:
    "Discover the design philosophy, craftsmanship, and honest materials behind MKS Fine Jewelry.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const approvedClaims = settings.claimsRegister.filter((c) => c.approved);

  return (
    <main className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />
      <header className="max-w-3xl border-b border-border pb-10">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
          The House
        </p>
        <h1 className="mt-3 font-serif text-5xl tracking-[-0.03em] sm:text-6xl">
          Designed With Intention.
        </h1>
        <p className="mt-5 text-base leading-7 text-text-muted">
          {settings.brandName} exists to turn personal ideas into fine jewelry
          with enduring proportion and meaning.
        </p>
      </header>

      <div className="grid gap-10 py-12 md:grid-cols-[240px_1fr]">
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
