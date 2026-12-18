import { z } from "zod";

export const MAX_INQUIRY_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export const JEWELRY_TYPES = [
  "Ring",
  "Necklace",
  "Earrings",
  "Bracelet",
  "Bridal / Engagement",
  "Other",
] as const;

export const BUDGET_RANGES = [
  "Under €500 / £430",
  "€500 – €1,200 / £430 – £1,030",
  "€1,200 – €2,500 / £1,030 – £2,140",
  "€2,500 – €5,000 / £2,140 – £4,280",
  "€5,000+ / £4,280+",
  "Flexible / To be discussed",
] as const;

export const PREFERRED_MATERIALS = [
  "14K Solid Yellow Gold",
  "14K Solid White Gold",
  "14K Solid Rose Gold",
  "18K Solid Gold",
  "Platinum",
  "925 Sterling Silver",
  "Open to recommendation",
] as const;

export const ISO_COUNTRIES: Array<{ code: string; name: string }> = [
  { code: "GB", name: "United Kingdom" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" },
  { code: "BE", name: "Belgium" },
  { code: "CH", name: "Switzerland" },
  { code: "AT", name: "Austria" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "DK", name: "Denmark" },
  { code: "FI", name: "Finland" },
  { code: "IE", name: "Ireland" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "PT", name: "Portugal" },
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "OTHER", name: "Other country" },
];

export const attachmentSchema = z.object({
  storageKey: z.string().min(1).max(300).regex(/^inquiries\/[a-zA-Z0-9._/-]+$/),
  mime: z.enum(["image/jpeg", "image/png", "image/webp", "image/heic"]),
  sizeBytes: z.number().int().positive().max(MAX_ATTACHMENT_BYTES),
});

export const bespokeInquirySchema = z.object({
  name: z.string().trim().min(1, "Please enter your full name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  country: z.string().trim().max(10).optional().or(z.literal("")),
  jewelryType: z.string().trim().min(1, "Please choose a jewelry type.").max(60),
  budgetRange: z.string().trim().max(80).optional().or(z.literal("")),
  material: z.string().trim().max(80).optional().or(z.literal("")),
  description: z
    .string()
    .trim()
    .min(20, "Please describe your idea in at least 20 characters.")
    .max(2000, "Description must be 2000 characters or fewer."),
  privacyConsent: z.literal(true, {
    error: "Please confirm you have read our Privacy Policy.",
  }),
  attachments: z.array(attachmentSchema).max(MAX_INQUIRY_ATTACHMENTS).default([]),
  website: z.string().max(200).optional().or(z.literal("")),
  turnstileToken: z.string().max(4096).optional().or(z.literal("")),
});

export type BespokeInquiryInput = z.infer<typeof bespokeInquirySchema>;
