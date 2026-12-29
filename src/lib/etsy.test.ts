import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addRedirectParams,
  EtsySecurityError,
  extractEtsyListingId,
  extractTitleFromEtsyUrl,
  isAllowlistedEtsyUrl,
  isValidProductSlug,
  safeFetchEtsyUrl,
} from "./etsy";

describe("Etsy redirect helpers", () => {
  it("accepts clean product slugs", () => {
    expect(isValidProductSlug("gold-ring-2026")).toBe(true);
  });

  it("rejects tampered slugs", () => {
    expect(isValidProductSlug("../evil")).toBe(false);
    expect(isValidProductSlug("Ring")).toBe(false);
  });

  it("allows only clean HTTPS Etsy hosts without credentials or custom ports", () => {
    expect(isAllowlistedEtsyUrl("https://www.etsy.com/listing/123")).toBe(true);
    expect(isAllowlistedEtsyUrl("https://shop.etsy.com/listing/123")).toBe(true);
    expect(isAllowlistedEtsyUrl("http://www.etsy.com/listing/123")).toBe(false);
    expect(isAllowlistedEtsyUrl("https://evil.example.com")).toBe(false);
    expect(isAllowlistedEtsyUrl("https://etsy.com.evil.com/listing/123")).toBe(false);
    expect(isAllowlistedEtsyUrl("https://user:pass@www.etsy.com/listing/123")).toBe(false);
    expect(isAllowlistedEtsyUrl("https://www.etsy.com:8443/listing/123")).toBe(false);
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

describe("safeFetchEtsyUrl SSRF guard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("blocks redirects targeting non-allowlisted or metadata hosts", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { location: "http://169.254.169.254/latest/meta-data/" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      safeFetchEtsyUrl("https://www.etsy.com/listing/123"),
    ).rejects.toBeInstanceOf(EtsySecurityError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("follows allowlisted Etsy HTTPS redirects up to maxRedirects", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 301,
          headers: { location: "https://www.etsy.com/listing/123/canonical" },
        }),
      )
      .mockResolvedValueOnce(new Response("<title>Etsy</title>", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await safeFetchEtsyUrl("https://etsy.com/listing/123");
    expect(result.finalUrl).toBe("https://www.etsy.com/listing/123/canonical");
    expect(result.response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
