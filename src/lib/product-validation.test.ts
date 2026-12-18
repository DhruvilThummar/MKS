import { describe, expect, it } from "vitest";
import { validateProductForPublish } from "./product-validation";

describe("validateProductForPublish", () => {
  const validCandidate = {
    title: "Sculpted Signet Ring",
    slug: "sculpted-signet-ring",
    categoryId: "cat-1",
    etsyUrl: "https://www.etsy.com/listing/1234567/sculpted-signet-ring",
    priceType: "FIXED" as const,
    priceEUR: 450,
    priceGBP: null,
    seoTitle: "Sculpted Signet Ring in 14K Gold",
    seoDescription: "Hand-finished 14K solid gold signet ring crafted by MKS Fine Jewelry.",
    images: [
      {
        url: "https://res.cloudinary.com/demo/image/upload/signet.webp",
        alt: "14K solid gold sculpted signet ring",
        rightsConfirmed: true,
      },
    ],
  };

  it("passes when all publish prerequisites are met", () => {
    expect(validateProductForPublish(validCandidate)).toEqual([]);
  });

  it("blocks publishing when image rights are not confirmed or Etsy URL is missing", () => {
    const errors = validateProductForPublish({
      ...validCandidate,
      etsyUrl: null,
      images: [{ ...validCandidate.images[0], rightsConfirmed: false }],
    });
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });
});
