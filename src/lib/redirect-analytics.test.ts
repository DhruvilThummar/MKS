import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  createDailySessionHash,
  createRateLimitKey,
  getClientIp,
  getCountry,
  getDeviceType,
  getReferrerHost,
  isBotOrPrefetch,
  normalizePlacement,
} from "./redirect-analytics";

describe("redirect analytics helpers", () => {
  it("limits placement values to known campaign locations", () => {
    expect(normalizePlacement("home_featured")).toBe("home_featured");
    expect(normalizePlacement("external_value")).toBe("product_page");
  });

  it("classifies bots and prefetch requests", () => {
    expect(isBotOrPrefetch(new NextRequest("https://mks.test/go/ring", {
      headers: { "user-agent": "Googlebot/2.1" },
    }))).toBe(true);
    expect(isBotOrPrefetch(new NextRequest("https://mks.test/go/ring", {
      headers: { purpose: "prefetch" },
    }))).toBe(true);
    expect(isBotOrPrefetch(new NextRequest("https://mks.test/go/ring", {
      headers: { "user-agent": "Mozilla/5.0" },
    }))).toBe(false);
  });

  it("uses proxy IP headers without persisting the address", () => {
    const request = new NextRequest("https://mks.test/go/ring", {
      headers: { "x-forwarded-for": "198.51.100.10, 203.0.113.4" },
    });

    expect(getClientIp(request)).toBe("203.0.113.4");
    const secret = "a".repeat(32);
    const firstDay = createRateLimitKey("203.0.113.4", secret, new Date("2026-12-15T00:00:00Z"));
    const sameDay = createRateLimitKey("203.0.113.4", secret, new Date("2026-12-15T23:59:00Z"));
    const nextDay = createRateLimitKey("203.0.113.4", secret, new Date("2026-12-16T00:00:00Z"));

    expect(firstDay).not.toContain("203.0.113.4");
    expect(firstDay).toBe(sameDay);
    expect(firstDay).not.toBe(nextDay);
  });

  it("rotates the session hash daily", () => {
    const first = createDailySessionHash("203.0.113.4", "browser", "b".repeat(32), new Date("2026-12-15T00:00:00Z"));
    const sameDay = createDailySessionHash("203.0.113.4", "browser", "b".repeat(32), new Date("2026-12-15T23:59:00Z"));
    const nextDay = createDailySessionHash("203.0.113.4", "browser", "b".repeat(32), new Date("2026-12-16T00:00:00Z"));

    expect(first).toBe(sameDay);
    expect(first).not.toBe(nextDay);
  });

  it("extracts coarse location, referrer, and device metadata", () => {
    const request = new NextRequest("https://mks.test/go/ring", {
      headers: {
        "x-vercel-ip-country": "gb",
        referer: "https://www.instagram.com/mks",
      },
    });

    expect(getCountry(request)).toBe("GB");
    expect(getReferrerHost(request)).toBe("www.instagram.com");
    expect(getDeviceType("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile")).toBe("mobile");
  });
});
