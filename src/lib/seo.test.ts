import { describe, expect, it } from "vitest";
import { buildFaqPageJsonLd, buildProductJsonLd } from "./seo";

describe("SEO JSON-LD builders", () => {
  it("omits offers when no price is set", () => {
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
      },
      currency: "EUR",
      eurToGbpRate: 0.85,
      brandName: "MKS Fine Jewelry",
    });

    expect(jsonLd.offers).toBeUndefined();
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
});
