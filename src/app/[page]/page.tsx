import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/json-ld";
import { ManageCookiesButton } from "@/components/manage-cookies-button";
import { MarkdownContent } from "@/components/markdown-content";
import { CatalogRouteSkeleton } from "@/components/route-skeleton";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

type LegalPageKey = "impressum" | "privacy-policy" | "terms" | "cookie-policy";

const legalMeta: Record<
  LegalPageKey,
  { title: string; description: string; field: "impressumMarkdown" | "privacyPolicyMarkdown" | "termsMarkdown" | "cookiePolicyMarkdown" }
> = {
  impressum: {
    title: "Impressum",
    description: "Legal notice and statutory company details for MKS Fine Jewelry.",
    field: "impressumMarkdown",
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description: "UK GDPR and EU GDPR privacy notice for MKS Fine Jewelry.",
    field: "privacyPolicyMarkdown",
  },
  terms: {
    title: "Terms of Use",
    description: "Terms of use for visiting MKS Fine Jewelry and purchasing via Etsy.",
    field: "termsMarkdown",
  },
  "cookie-policy": {
    title: "Cookie Policy",
    description: "Essential cookies and consent-gated analytics preferences for MKS Fine Jewelry.",
    field: "cookiePolicyMarkdown",
  },
};

export function generateStaticParams() {
  return Object.keys(legalMeta).map((page) => ({ page }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  const meta = legalMeta[page as LegalPageKey];
  if (!meta) return { title: "Page not found" };
  return buildPageMetadata({
    title: meta.title,
    description: meta.description,
    path: `/${page}`,
  });
}

export default function LegalPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  return (
    <Suspense fallback={<CatalogRouteSkeleton />}>
      <LegalPageDetails params={params} />
    </Suspense>
  );
}

async function LegalPageDetails({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const meta = legalMeta[page as LegalPageKey];
  if (!meta) notFound();

  const settings = await getSiteSettings();
  const markdown = settings.legal[meta.field];

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: meta.title, path: `/${page}` },
        ])}
      />
      <header className="max-w-3xl border-b border-border pb-8 sm:pb-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-text-muted">
          Legal &amp; Compliance
        </p>
        <h1 className="mt-2 font-serif text-[clamp(2rem,6vw,3.75rem)] leading-[1.04] tracking-[-0.03em] sm:mt-3">
          {meta.title}
        </h1>
        {settings.legal.lastUpdated && (
          <p className="mt-4 text-xs text-text-muted">
            Last updated: {settings.legal.lastUpdated}
          </p>
        )}
      </header>

      <div className="grid gap-10 py-12 md:grid-cols-[240px_1fr]">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
          {settings.brandName}
        </p>
        <div className="max-w-2xl">
          <MarkdownContent source={markdown} />
          {page === "cookie-policy" && <ManageCookiesButton />}
        </div>
      </div>
    </main>
  );
}
