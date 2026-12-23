import type { Metadata } from "next";
import type { FaqCategoryDTO, Product } from "@/data/catalog";
import { type CurrencyCode, resolveProductPrice } from "@/lib/currency";
import { getSiteUrl } from "@/lib/env";
import { getActiveSocialLinks, type SiteSettings } from "@/lib/settings";

export const DEFAULT_SEO_KEYWORDS = [
  "MKS Fine Jewelry",
  "fine jewelry",
  "18k gold jewelry",
  "14k solid gold rings",
  "diamond drop earrings",
  "bespoke jewelry design",
  "custom engagement rings",
  "everyday luxury jewelry",
  "solitaire diamond necklace",
];

export function toAbsoluteUrl(urlOrPath: string): string {
  const siteUrl = getSiteUrl();
  if (!urlOrPath) return siteUrl;
  if (urlOrPath.startsWith("https://") || urlOrPath.startsWith("http://")) {
    return urlOrPath;
  }
  const normalizedPath = urlOrPath.startsWith("/") ? urlOrPath : `/${urlOrPath}`;
  return `${siteUrl}${normalizedPath}`;
}

export function buildPageMetadata(options: {
  title?: string;
  description: string;
  path: string;
  imageUrl?: string;
  imageAlt?: string;
  keywords?: string[];
  brandName?: string;
  noIndex?: boolean;
}): Metadata {
  const siteUrl = getSiteUrl();
  const brandName = options.brandName || "MKS Fine Jewelry";
  const resolvedImage = toAbsoluteUrl(
    options.imageUrl || "/images/preview/hero-campaign.jpg",
  );
  const fullTitle = options.title ? `${options.title} | ${brandName}` : brandName;
  const canonicalUrl = toAbsoluteUrl(options.path);

  return {
    ...(options.title ? { title: options.title } : {}),
    description: options.description,
    ...(options.keywords?.length ? { keywords: options.keywords } : {}),
    alternates: {
      canonical: options.path,
    },
    ...(options.noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: brandName,
      url: canonicalUrl,
      title: fullTitle,
      description: options.description,
      images: [
        {
          url: resolvedImage,
          alt: options.imageAlt || fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: options.description,
      images: [resolvedImage],
    },
  };
}

export function buildOrganizationJsonLd(settings: SiteSettings) {
  const siteUrl = getSiteUrl();
  const heroImage =
    settings.heroSlides[0]?.primaryImageUrl || settings.heroPrimaryImageUrl;
  const sameAs = Array.from(
    new Set(
      [
        ...getActiveSocialLinks(settings).map((s) => s.url),
        settings.etsyShopUrl,
      ].filter(Boolean),
    ),
  );
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "JewelryStore"],
    name: settings.brandName,
    url: siteUrl,
    logo: toAbsoluteUrl("/images/mks-logo-dark.png"),
    image: toAbsoluteUrl(heroImage),
    description: settings.seoDefaultDescription,
    ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function buildWebSiteJsonLd(settings: SiteSettings) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: settings.brandName,
    url: siteUrl,
    description: settings.seoDefaultDescription,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/shop?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildProductJsonLd(options: {
  product: Product;
  currency: CurrencyCode;
  eurToGbpRate: number;
  brandName: string;
}) {
  const { product, currency, eurToGbpRate, brandName } = options;
  const resolved = resolveProductPrice(product, currency, eurToGbpRate);
  const images = (product.images ?? []).map((img) => toAbsoluteUrl(img.url));

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.slug,
    url: toAbsoluteUrl(`/shop?product=${encodeURIComponent(product.slug)}`),
    brand: {
      "@type": "Brand",
      name: brandName,
    },
    category: product.category,
  };

  if (images.length > 0) {
    jsonLd.image = images;
  }

  if (product.metal) {
    jsonLd.material = product.metal;
  }

  if (product.gemstones) {
    jsonLd.additionalProperty = [
      {
        "@type": "PropertyValue",
        name: "Gemstones",
        value: product.gemstones,
      },
    ];
  }

  // Include offers only when a real price is set and Etsy URL exists
  if (resolved.amount !== null && product.etsyUrl) {
    jsonLd.offers = {
      "@type": "Offer",
      price: resolved.amount.toFixed(2),
      priceCurrency: resolved.currency,
      url: product.etsyUrl,
      availability:
        product.linkStatus === "UNAVAILABLE"
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
    };
  }

  return jsonLd;
}

export function buildCollectionPageJsonLd(options: {
  name: string;
  description: string;
  path: string;
  products: Product[];
  currency?: CurrencyCode;
  eurToGbpRate?: number;
  brandName?: string;
}) {
  const currency = options.currency ?? "EUR";
  const eurToGbpRate = options.eurToGbpRate ?? 0.85;
  const brandName = options.brandName ?? "MKS Fine Jewelry";

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options.name,
    description: options.description,
    url: toAbsoluteUrl(options.path),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: options.products.length,
      itemListElement: options.products.slice(0, 24).map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: toAbsoluteUrl(`/shop?product=${encodeURIComponent(product.slug)}`),
        name: product.title,
        item: buildProductJsonLd({
          product,
          currency,
          eurToGbpRate,
          brandName,
        }),
      })),
    },
  };
}

export function buildBespokeServiceJsonLd(settings: SiteSettings) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Bespoke Fine Jewelry Commissions",
    serviceType: "Custom Jewelry Design",
    description:
      "Bespoke fine jewelry design and custom milestone commissions crafted directly with MKS Fine Jewelry.",
    url: `${siteUrl}/bespoke`,
    provider: {
      "@type": "Organization",
      name: settings.brandName,
      url: siteUrl,
    },
  };
}

export function buildWebPageJsonLd(options: {
  type?: "WebPage" | "AboutPage" | "ContactPage";
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": options.type ?? "WebPage",
    name: options.name,
    description: options.description,
    url: toAbsoluteUrl(options.path),
  };
}

export function buildFaqPageJsonLd(categories: FaqCategoryDTO[]) {
  const allItems = categories.flatMap((category) => category.items);
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: allItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
