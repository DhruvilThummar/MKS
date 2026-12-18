import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";

export const claimSchema = z.object({
  id: z.string().min(1),
  claimText: z.string().min(1).max(300),
  evidence: z.string().min(1).max(500),
  reviewer: z.string().min(1).max(120),
  reviewedAt: z.string().min(1).max(40),
  approved: z.boolean(),
});

export const siteImageUrlSchema = z
  .string()
  .min(1)
  .max(500)
  .refine(
    (value) => value.startsWith("/") || value.startsWith("https://"),
    "Image URL must be a relative /images or /uploads path, or an https:// URL.",
  );

export const instagramImageSchema = z.object({
  url: siteImageUrlSchema,
  alt: z.string().min(1).max(200),
  href: z.string().url().optional().or(z.literal("")),
});

export const shopTheLookHotspotSchema = z.object({
  id: z.string().min(1),
  productSlug: z.string().min(1).max(200),
  label: z.string().max(80),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
});

export const shopTheLookSchema = z.object({
  enabled: z.boolean(),
  eyebrow: z.string().max(120),
  heading: z.string().min(1).max(180),
  description: z.string().max(400),
  imageUrl: siteImageUrlSchema,
  imageAlt: z.string().min(1).max(240),
  hotspots: z.array(shopTheLookHotspotSchema).max(8),
});

export const siteSettingsSchema = z.object({
  brandName: z.string().min(1).max(120),
  tagline: z.string().min(1).max(180),
  supportingLine: z.string().min(1).max(240),
  announcement: z.object({
    enabled: z.boolean(),
    text: z.string().max(200),
    linkText: z.string().max(80),
    linkHref: z.string().max(200),
  }),
  contactEmail: z.string().email().or(z.literal("")),
  etsyShopUrl: z.string().url().or(z.literal("")),
  allowEtsyMe: z.boolean(),
  instagramHandle: z.string().max(80),
  instagramUrl: z.string().url().or(z.literal("")),
  instagramImages: z.array(instagramImageSchema).max(12),
  bespokeResponseTime: z.string().min(1).max(120),
  defaultCurrency: z.enum(["EUR", "GBP"]),
  analyticsMode: z.enum(["consent_only", "cookieless"]),
  inquiryRetentionMonths: z.number().int().min(1).max(60),
  etsyAttributionText: z.string().max(300),
  seoDefaultTitle: z.string().max(120),
  seoDefaultDescription: z.string().max(300),
  heroPrimaryImageUrl: siteImageUrlSchema,
  heroPrimaryImageAlt: z.string().min(1).max(240),
  heroSecondaryImageUrl: siteImageUrlSchema,
  heroSecondaryImageAlt: z.string().min(1).max(240),
  claimsRegister: z.array(claimSchema),
  shopTheLook: shopTheLookSchema,
  legal: z.object({
    impressumMarkdown: z.string(),
    privacyPolicyMarkdown: z.string(),
    termsMarkdown: z.string(),
    cookiePolicyMarkdown: z.string(),
    lastUpdated: z.string(),
  }),
});

export type ClaimEntry = z.infer<typeof claimSchema>;
export type ShopTheLookHotspot = z.infer<typeof shopTheLookHotspotSchema>;
export type ShopTheLookConfig = z.infer<typeof shopTheLookSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: "MKS Fine Jewelry",
  tagline: "Your Idea. Made Real.",
  supportingLine: "Designed With Intention · Crafted to Be Cherished · Fine Jewelry, Made Meaningful.",
  announcement: {
    enabled: false,
    text: "All pieces are purchased securely through our official Etsy store.",
    linkText: "Learn more",
    linkHref: "/shipping",
  },
  contactEmail: "",
  etsyShopUrl: "",
  allowEtsyMe: false,
  instagramHandle: "@mksfinejewelry",
  instagramUrl: "https://www.instagram.com/mksfinejewelry/",
  instagramImages: [],
  bespokeResponseTime: "within 2 business days",
  defaultCurrency: "EUR",
  analyticsMode: "consent_only",
  inquiryRetentionMonths: 12,
  etsyAttributionText:
    "The term 'Etsy' is a trademark of Etsy, Inc. This website is an independent brand showcase whose purchases are completed on Etsy.",
  seoDefaultTitle: "MKS Fine Jewelry",
  seoDefaultDescription: "Fine jewelry, made meaningful. Explore curated collections and bespoke creations by MKS Fine Jewelry.",
  heroPrimaryImageUrl: "/images/preview/hero-campaign.jpg",
  heroPrimaryImageAlt:
    "MKS Fine Jewelry 18k gold solitaire necklace, sculpted rings, and diamond drop earrings worn on skin",
  heroSecondaryImageUrl: "/images/preview/hero-lookbook.jpg",
  heroSecondaryImageAlt:
    "MKS Fine Jewelry 18k gold solitaire ring, layered chains, and hoops styled on ivory silk",
  claimsRegister: [],
  shopTheLook: {
    enabled: true,
    eyebrow: "Style Stories · Shop the Stack",
    heading: "Everyday layering, effortlessly balanced",
    description:
      "Tap any piece below or select a pin on the lookbook to open it directly on Etsy or explore similar silhouettes.",
    imageUrl: "/images/preview/hero-campaign.jpg",
    imageAlt: "Model wearing curated MKS gold necklace, earrings, and signet ring stack",
    hotspots: [
      {
        id: "spot-1",
        productSlug: "diamond-drop-earrings",
        label: "Earrings",
        xPercent: 45,
        yPercent: 25,
      },
      {
        id: "spot-2",
        productSlug: "solitaire-necklace",
        label: "Necklace",
        xPercent: 52,
        yPercent: 54,
      },
      {
        id: "spot-3",
        productSlug: "signet-ring",
        label: "Ring",
        xPercent: 39,
        yPercent: 69,
      },
    ],
  },
  legal: {
    impressumMarkdown: [
      "## Legal Notice (Impressum)",
      "",
      "Required statutory information under § 5 DDG / § 5 ECG for visitors in Germany and Austria will be published here once the owner provides the finalized legal entity name, registered street address, contact details, and applicable VAT / registration identifiers.",
    ].join("\n"),
    privacyPolicyMarkdown: [
      "## Privacy Policy",
      "",
      "MKS Fine Jewelry respects your privacy under the UK GDPR, EU GDPR, and ePrivacy regulations.",
      "",
      "### 1. Data Controller",
      "Controller entity and contact route will be confirmed by the owner before launch.",
      "",
      "### 2. Data We Collect",
      "- **Bespoke Inquiries**: When you submit a bespoke design inquiry, we collect your name, email address, optional country, project preferences, and optional reference images solely to respond to your request.",
      "- **Outbound Clicks (/go/)**: When you click through to an Etsy listing, we record an anonymized click event (product, placement, coarse country header, device type, referrer host, and a daily-rotating salted hash). Raw IP addresses are never stored.",
      "- **Consent-Gated Analytics**: Non-essential analytics scripts and page-view tracking load only after you provide consent.",
      "",
      "### 3. Service Processors",
      "Our infrastructure relies on trusted processors including Vercel (EU hosting), Supabase (EU database, authentication, and private inquiry storage), Resend (transactional inquiry emails), Cloudflare (Turnstile spam protection), and Cloudinary (catalog image delivery).",
      "",
      "### 4. Retention & Your Rights",
      "Closed inquiry records are retained for the configured retention period (default 12 months) and deleted on request within 30 days. You have the right to access, rectify, erase, restrict, or object to processing of your personal data.",
    ].join("\n"),
    termsMarkdown: [
      "## Terms of Use",
      "",
      "### Discovery Layer Only",
      "This website presents the MKS Fine Jewelry brand and curated catalog. No orders, payments, or binding contracts of sale are processed on this site.",
      "",
      "### Completing Purchases on Etsy",
      "Selecting **View & Buy on Etsy** redirects you to the official MKS Fine Jewelry listing on Etsy. Final pricing, applicable taxes, shipping options, delivery estimates, and return policies are governed by Etsy and confirmed at Etsy checkout.",
      "",
      "### Bespoke Inquiries",
      "Submitting a bespoke inquiry is an initial design conversation and does not constitute an order or payment commitment.",
    ].join("\n"),
    cookiePolicyMarkdown: [
      "## Cookie Policy",
      "",
      "### Essential Cookies",
      "- `mks_currency`: Remembers your selected display currency (EUR or GBP).",
      "- `mks_consent`: Records your cookie consent choices and consent policy version.",
      "- Admin session cookies: Used strictly to authenticate authorized administrators.",
      "",
      "### Optional Analytics",
      "Non-essential analytics remain disabled until you choose **Accept all** or enable analytics in **Manage choices**. You may change or withdraw your consent at any time using the **Manage Cookie Preferences** link in the footer.",
    ].join("\n"),
    lastUpdated: "2026-12-15",
  },
};

function mergeWithDefaultSettings(raw: Partial<SiteSettings> | null | undefined): SiteSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...raw,
    announcement: {
      ...DEFAULT_SITE_SETTINGS.announcement,
      ...(raw.announcement ?? {}),
    },
    legal: {
      ...DEFAULT_SITE_SETTINGS.legal,
      ...(raw.legal ?? {}),
    },
    claimsRegister: Array.isArray(raw.claimsRegister)
      ? raw.claimsRegister
      : DEFAULT_SITE_SETTINGS.claimsRegister,
    shopTheLook: {
      ...DEFAULT_SITE_SETTINGS.shopTheLook,
      ...(raw.shopTheLook ?? {}),
      hotspots: Array.isArray(raw.shopTheLook?.hotspots)
        ? raw.shopTheLook.hotspots
        : DEFAULT_SITE_SETTINGS.shopTheLook.hotspots,
    },
    instagramImages: Array.isArray(raw.instagramImages)
      ? raw.instagramImages
      : DEFAULT_SITE_SETTINGS.instagramImages,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");

  const prisma = getPrismaClient();
  if (!prisma) {
    const store = await readLocalStore();
    return mergeWithDefaultSettings(store.settings as Partial<SiteSettings> | null);
  }

  try {
    const row = await prisma.setting.findUnique({
      where: { key: "site_settings" },
    });
    if (!row || typeof row.value !== "object" || row.value === null) {
      return DEFAULT_SITE_SETTINGS;
    }

    return mergeWithDefaultSettings(row.value as Partial<SiteSettings>);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
