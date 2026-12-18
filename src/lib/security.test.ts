import { describe, expect, it } from "vitest";
import {
  assertSameOrigin,
  createDraftPreviewToken,
  detectImageMimeFromBytes,
  slugify,
  stripImageMetadata,
  verifyDraftPreviewToken,
} from "./security";

describe("security helpers", () => {
  it("signs and verifies expiring draft preview tokens bound to slug", () => {
    const secret = "s".repeat(32);
    const now = 1_700_000_000_000;
    const token = createDraftPreviewToken("signet-ring", secret, 600, now);

    expect(verifyDraftPreviewToken(token, "signet-ring", secret, now + 1000)).toBe(true);
    expect(verifyDraftPreviewToken(token, "other-ring", secret, now + 1000)).toBe(false);
    expect(verifyDraftPreviewToken(token, "signet-ring", secret, now + 700_000)).toBe(false);
  });

  it("detects real image magic bytes and rejects spoofed text files", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
    const text = new TextEncoder().encode("<html><script>alert(1)</script></html>");

    expect(detectImageMimeFromBytes(jpeg)).toBe("image/jpeg");
    expect(detectImageMimeFromBytes(png)).toBe("image/png");
    expect(detectImageMimeFromBytes(text)).toBeNull();
  });

  it("strips APP1 EXIF segment from JPEG bytes", () => {
    // SOI + APP1 (len=8: 2 len bytes + 6 payload bytes) + SOS + EOI
    const jpegWithExif = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0xff, 0xda, 0x00, 0x02, 0xff, 0xd9,
    ]);
    const stripped = stripImageMetadata(jpegWithExif, "image/jpeg");
    expect(stripped).toEqual(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]));
  });

  it("verifies same-origin headers for CSRF defense", () => {
    const valid = new Request("https://mksfinejewelry.com/api/inquiries", {
      method: "POST",
      headers: {
        origin: "https://mksfinejewelry.com",
        host: "mksfinejewelry.com",
      },
    });
    const crossOrigin = new Request("https://mksfinejewelry.com/api/inquiries", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "mksfinejewelry.com",
      },
    });

    expect(assertSameOrigin(valid)).toBe(true);
    expect(assertSameOrigin(crossOrigin)).toBe(false);
  });

  it("normalizes clean slugs", () => {
    expect(slugify("14K Étoile Signet Ring!")).toBe("14k-etoile-signet-ring");
  });
});
