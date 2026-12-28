import { describe, expect, it } from "vitest";
import type { Product } from "../data/catalog";
import { filterCatalog } from "./catalog";

const fixtureCatalog: Product[] = [
  {
    slug: "signet-ring",
    title: "Sculpted Signet Ring",
    category: "Rings",
    categorySlug: "rings",
    metal: "18k Gold",
    priceEUR: null,
    priceGBP: null,
    priceType: "ON_ETSY",
    etsyUrl: "https://www.etsy.com/listing/1001",
    description: "Hand-finished signet ring.",
    featured: true,
  },
  {
    slug: "solitaire-necklace",
    title: "Solitaire Gold Necklace",
    category: "Necklaces",
    categorySlug: "necklaces",
    metal: "14k Gold",
    priceEUR: null,
    priceGBP: null,
    priceType: "ON_ETSY",
    etsyUrl: "https://www.etsy.com/listing/1002",
    description: "Minimalist diamond pendant.",
    featured: true,
  },
];

describe("filterCatalog", () => {
  it("filters by category without mutating the source catalog", () => {
    const result = filterCatalog(fixtureCatalog, { category: "Rings" });

    expect(result.map((product) => product.slug)).toEqual(["signet-ring"]);
    expect(fixtureCatalog).toHaveLength(2);
  });

  it("excludes unpriced products from a requested price range", () => {
    expect(filterCatalog(fixtureCatalog, { min: 100, max: 500 })).toEqual([]);
  });

  it("keeps all results when no filters are selected", () => {
    expect(filterCatalog(fixtureCatalog, { sort: "featured" })).toHaveLength(
      fixtureCatalog.length,
    );
  });

  it("filters by case-insensitive keyword query across product details", () => {
    const result = filterCatalog(fixtureCatalog, { query: "signet" });

    expect(result.map((product) => product.slug)).toEqual(["signet-ring"]);
  });
});
