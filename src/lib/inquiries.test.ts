import { describe, expect, it } from "vitest";
import { bespokeInquirySchema } from "./inquiries";

describe("bespokeInquirySchema", () => {
  const validPayload = {
    name: "Elena Meyer",
    email: "elena@example.de",
    country: "DE",
    jewelryType: "Ring",
    budgetRange: "€1,200 – €2,500 / £1,030 – £2,140",
    material: "14K Solid Yellow Gold",
    description: "Looking for an engraved oval signet ring in 14k solid yellow gold.",
    privacyConsent: true as const,
    attachments: [],
    website: "",
    turnstileToken: "",
  };

  it("accepts valid inquiry payloads", () => {
    expect(bespokeInquirySchema.safeParse(validPayload).success).toBe(true);
  });

  it("requires privacy consent and minimum 20-char description", () => {
    expect(
      bespokeInquirySchema.safeParse({ ...validPayload, privacyConsent: false }).success,
    ).toBe(false);
    expect(
      bespokeInquirySchema.safeParse({ ...validPayload, description: "Too short" }).success,
    ).toBe(false);
  });

  it("rejects more than 3 attachments or non-inquiries storage keys", () => {
    const att = {
      storageKey: "inquiries/2026-12-15/abc.jpg",
      mime: "image/jpeg" as const,
      sizeBytes: 1024,
    };
    expect(
      bespokeInquirySchema.safeParse({
        ...validPayload,
        attachments: [att, att, att, att],
      }).success,
    ).toBe(false);
    expect(
      bespokeInquirySchema.safeParse({
        ...validPayload,
        attachments: [{ ...att, storageKey: "../secret.jpg" }],
      }).success,
    ).toBe(false);
  });
});
