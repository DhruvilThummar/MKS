import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_SETTINGS } from "@/data/default-settings";
import {
  buildBespokeServiceJsonLd,
  buildCollectionPageJsonLd,
  buildFaqPageJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
  buildWebSiteJsonLd,
  toAbsoluteUrl,
} from "./seo";

describe("SEO JSON-LD builders", () => {
  it("omits offers when no price is set and resolves relative images to absolute URLs", () => {
    const jsonLd = buildProductJsonLd({
      product: {
        slug: "signet-ring",
        title: "Signet Ring",
        category: "Rings",
        metal: "14K Solid Gold",
        priceEUR: null,
        priceGBP: null,
        priceType: "ON_ETSY",
        etsyUrl: "https://www.etsy.com/listing/1234567",
        description: "Sample description.",
        images: [
          {
            id: "img-1",
            url: "/images/preview/signet-ring.jpg",
            alt: "Signet Ring",
            focalX: 50,
            focalY: 50,
            sortOrder: 0,
          },
        ],
      },
      currency: "EUR",
      eurToGbpRate: 0.85,
      brandName: "MKS Fine Jewelry",
    });

    expect(jsonLd.offers).toBeUndefined();
    expect(jsonLd.image).toEqual([toAbsoluteUrl("/images/preview/signet-ring.jpg")]);
  });

  it("includes offers with Etsy URL when a real price is configured", () => {
    const jsonLd = buildProductJsonLd({
      product: {
        slug: "signet-ring",
        title: "Signet Ring",
        category: "Rings",
        metal: "14K Solid Gold",
        priceEUR: 450,
        priceGBP: 385,
        priceType: "FIXED",
        etsyUrl: "https://www.etsy.com/listing/1234567",
        description: "Sample description.",
      },
      currency: "EUR",
      eurToGbpRate: 0.85,
      brandName: "MKS Fine Jewelry",
    });

    expect(jsonLd.offers).toMatchObject({
      "@type": "Offer",
      price: "450.00",
      priceCurrency: "EUR",
      url: "https://www.etsy.com/listing/1234567",
    });
  });

  it("builds FAQPage schema from categories", () => {
    const faq = buildFaqPageJsonLd([
      {
        id: "c1",
        name: "Orders",
        sortOrder: 1,
        items: [
          {
            id: "i1",
            question: "Where do I pay?",
            answer: "Checkout runs on Etsy.",
            sortOrder: 1,
            lastReviewedAt: null,
          },
        ],
      },
    ]);

    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity).toHaveLength(1);
  });

  it("builds Organization/JewelryStore JSON-LD with active social links and logo", () => {
    const org = buildOrganizationJsonLd(DEFAULT_SITE_SETTINGS);
    expect(org["@type"]).toEqual(["Organization", "JewelryStore"]);
    expect(org.logo).toMatch(/\/images\/mks-logo-dark\.png$/);
    expect(org.sameAs).toContain("https://www.pinterest.com/mksfinejewelry/");
    expect(org.sameAs).toContain("https://www.facebook.com/mksfinejewelry/");
  });

  it("builds WebSite SearchAction and Bespoke Service JSON-LD", () => {
    const website = buildWebSiteJsonLd(DEFAULT_SITE_SETTINGS);
    expect(website.potentialAction["@type"]).toBe("SearchAction");
    expect(website.potentialAction.target.urlTemplate).toContain("/shop?q=");

    const service = buildBespokeServiceJsonLd(DEFAULT_SITE_SETTINGS);
    expect(service["@type"]).toBe("Service");
    expect(service.url).toContain("/bespoke");
  });

  it("builds CollectionPage ItemList with rich nested Product entities and complete page metadata", () => {
    const collection = buildCollectionPageJsonLd({
      name: "Rings",
      description: "Crafted 18k rings",
      path: "/category/rings",
      products: [
        {
          slug: "signet-ring",
          title: "Signet Ring",
          category: "Rings",
          metal: "18K Gold",
          priceEUR: 450,
          priceGBP: 385,
          priceType: "FIXED",
          etsyUrl: "https://www.etsy.com/listing/1234567",
          description: "Sculpted gold signet ring.",
          images: [
            {
              id: "img-1",
              url: "/images/preview/signet-ring.jpg",
              alt: "Signet Ring",
              focalX: 50,
              focalY: 50,
              sortOrder: 0,
            },
          ],
        },
      ],
    });

    expect(collection.mainEntity.itemListElement[0].item["@type"]).toBe("Product");

    const meta = buildPageMetadata({
      title: "Rings",
      description: "Crafted 18k rings",
      path: "/category/rings",
      imageUrl: "/images/preview/signet-ring.jpg",
    });
    expect(meta.alternates?.canonical).toBe("/category/rings");
    expect(meta.openGraph?.url).toContain("/category/rings");
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
  });
});
