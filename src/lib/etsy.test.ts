import { describe, expect, it } from "vitest";
import {
  addRedirectParams,
  extractEtsyListingId,
  extractTitleFromEtsyUrl,
  isAllowlistedEtsyUrl,
  isValidProductSlug,
} from "./etsy";

describe("Etsy redirect helpers", () => {
  it("accepts clean product slugs", () => {
    expect(isValidProductSlug("gold-ring-2026")).toBe(true);
  });

  it("rejects tampered slugs", () => {
    expect(isValidProductSlug("../evil")).toBe(false);
    expect(isValidProductSlug("Ring")).toBe(false);
  });

  it("allows only HTTPS Etsy hosts", () => {
    expect(isAllowlistedEtsyUrl("https://www.etsy.com/listing/123")).toBe(true);
    expect(isAllowlistedEtsyUrl("https://shop.etsy.com/listing/123")).toBe(true);
    expect(isAllowlistedEtsyUrl("http://www.etsy.com/listing/123")).toBe(false);
    expect(isAllowlistedEtsyUrl("https://evil.example.com")).toBe(false);
  });

  it("adds campaign parameters without removing existing parameters", () => {
    const result = addRedirectParams(
      "https://www.etsy.com/listing/123?ref=shop",
      "product_page",
    );
    const url = new URL(result);

    expect(url.searchParams.get("ref")).toBe("shop");
    expect(url.searchParams.get("utm_source")).toBe("mks_website");
    expect(url.searchParams.get("utm_medium")).toBe("product_catalog");
    expect(url.searchParams.get("utm_campaign")).toBe("product_page");
  });

  it("extracts Etsy listing ID and readable title from listing URLs", () => {
    const listingUrl =
      "https://www.etsy.com/listing/1789456123/14k-gold-diamond-drop-earrings?ref=share";
    expect(extractEtsyListingId(listingUrl)).toBe("1789456123");
    expect(extractTitleFromEtsyUrl(listingUrl)).toBe(
      "14k Gold Diamond Drop Earrings",
    );
    expect(extractTitleFromEtsyUrl("https://www.etsy.com/shop/mks")).toBeNull();
  });
});
