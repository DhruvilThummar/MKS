import { describe, expect, it } from "vitest";
import { catalog } from "../data/catalog";
import { filterCatalog } from "./catalog";

describe("filterCatalog", () => {
  it("filters by category without mutating the source catalog", () => {
    const result = filterCatalog(catalog, { category: "Rings" });

    expect(result.map((product) => product.slug)).toEqual(["signet-ring"]);
    expect(catalog).toHaveLength(5);
  });

  it("excludes unpriced products from a requested price range", () => {
    expect(filterCatalog(catalog, { min: 100, max: 500 })).toEqual([]);
  });

  it("keeps all results when no filters are selected", () => {
    expect(filterCatalog(catalog, { sort: "featured" })).toHaveLength(catalog.length);
  });

  it("filters by case-insensitive keyword query across product details", () => {
    const result = filterCatalog(catalog, { query: "signet" });

    expect(result.map((product) => product.slug)).toEqual(["signet-ring"]);
  });
});
