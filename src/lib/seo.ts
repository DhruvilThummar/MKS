import type { FaqCategoryDTO, Product } from "@/data/catalog";
import { type CurrencyCode, resolveProductPrice } from "@/lib/currency";
import { getSiteUrl } from "@/lib/env";
import { getActiveSocialLinks, type SiteSettings } from "@/lib/settings";

export function buildOrganizationJsonLd(settings: SiteSettings) {
  const siteUrl = getSiteUrl();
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
    "@type": "Organization",
    name: settings.brandName,
    url: siteUrl,
    logo: `${siteUrl}/images/mks-logo-dark.png`,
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
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export function buildCollectionPageJsonLd(options: {
  name: string;
  description: string;
  path: string;
  products: Product[];
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options.name,
    description: options.description,
    url: `${siteUrl}${options.path}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: options.products.length,
      itemListElement: options.products.slice(0, 24).map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${siteUrl}/shop?product=${product.slug}`,
        name: product.title,
      })),
    },
  };
}

export function buildProductJsonLd(options: {
  product: Product;
  currency: CurrencyCode;
  eurToGbpRate: number;
  brandName: string;
}) {
  const siteUrl = getSiteUrl();
  const { product, currency, eurToGbpRate, brandName } = options;
  const resolved = resolveProductPrice(product, currency, eurToGbpRate);
  const images = (product.images ?? []).map((img) => img.url);

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    url: `${siteUrl}/products/${product.slug}`,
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

  // PRD 10: include offers only when a real price is set and Etsy URL exists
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
