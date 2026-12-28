import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { DEFAULT_SITE_SETTINGS } from "@/data/default-settings";
import { readLocalStore } from "@/lib/local-store";
import { getPrismaClient } from "@/lib/prisma";
import { getActiveSocialLinks } from "@/lib/social-links";

export { DEFAULT_SITE_SETTINGS, getActiveSocialLinks };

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

export const socialPlatformSchema = z.enum([
  "instagram",
  "pinterest",
  "facebook",
  "tiktok",
  "youtube",
  "x",
  "threads",
  "linkedin",
  "whatsapp",
  "etsy",
  "custom",
]);

export const socialLinkSchema = z.object({
  id: z.string().min(1).max(60),
  platform: socialPlatformSchema,
  label: z.string().min(1).max(60),
  handle: z.string().max(80),
  url: z
    .string()
    .max(500)
    .refine(
      (value) =>
        value === "" ||
        value.startsWith("https://") ||
        value.startsWith("http://") ||
        value.startsWith("mailto:"),
      "Social URL must start with https://, http://, or mailto:.",
    ),
  enabled: z.boolean(),
});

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

export const heroSlideSchema = z.object({
  id: z.string().min(1).max(80),
  eyebrow: z.string().min(1).max(120),
  headline: z.string().min(1).max(180),
  subtitle: z.string().min(1).max(320),
  primaryImageUrl: siteImageUrlSchema,
  primaryImageAlt: z.string().min(1).max(240),
  secondaryImageUrl: siteImageUrlSchema,
  secondaryImageAlt: z.string().min(1).max(240),
  ctaLabel: z.string().min(1).max(60),
  ctaHref: z.string().min(1).max(200),
  secondaryCtaLabel: z.string().min(1).max(60),
  secondaryCtaHref: z.string().min(1).max(200),
});

export const homeSectionsSchema = z.object({
  categoriesHeading: z.string().min(1).max(120),
  categoriesLinkLabel: z.string().min(1).max(60),
  bespokeTileLabel: z.string().min(1).max(60),
  bespokeTileImageUrl: siteImageUrlSchema,
  showcaseEyebrow: z.string().min(1).max(120),
  showcaseHeading: z.string().min(1).max(180),
  storiesEyebrow: z.string().min(1).max(120),
  storiesHeading: z.string().min(1).max(180),
  standardsEyebrow: z.string().min(1).max(120),
  standardsHeading: z.string().min(1).max(180),
  instagramEyebrow: z.string().min(1).max(120),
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
  socialLinks: z.array(socialLinkSchema).max(16),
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
  heroSlides: z.array(heroSlideSchema).min(1).max(8),
  standardsBar: z.array(z.string().min(1).max(120)).max(8),
  homeSections: homeSectionsSchema,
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
export type SocialPlatform = z.infer<typeof socialPlatformSchema>;
export type SocialLink = z.infer<typeof socialLinkSchema>;
export type HeroSlideConfig = z.infer<typeof heroSlideSchema>;
export type HomeSectionsConfig = z.infer<typeof homeSectionsSchema>;
export type ShopTheLookHotspot = z.infer<typeof shopTheLookHotspotSchema>;
export type ShopTheLookConfig = z.infer<typeof shopTheLookSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;

function mergeWithDefaultSettings(raw: Partial<SiteSettings> | null | undefined): SiteSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_SITE_SETTINGS;

  const fallbackFirstSlide: HeroSlideConfig = {
    ...DEFAULT_SITE_SETTINGS.heroSlides[0],
    headline: raw.tagline || DEFAULT_SITE_SETTINGS.heroSlides[0].headline,
    primaryImageUrl:
      raw.heroPrimaryImageUrl || DEFAULT_SITE_SETTINGS.heroSlides[0].primaryImageUrl,
    primaryImageAlt:
      raw.heroPrimaryImageAlt || DEFAULT_SITE_SETTINGS.heroSlides[0].primaryImageAlt,
    secondaryImageUrl:
      raw.heroSecondaryImageUrl || DEFAULT_SITE_SETTINGS.heroSlides[0].secondaryImageUrl,
    secondaryImageAlt:
      raw.heroSecondaryImageAlt || DEFAULT_SITE_SETTINGS.heroSlides[0].secondaryImageAlt,
  };

  const rawSlides =
    Array.isArray(raw.heroSlides) && raw.heroSlides.length > 0
      ? raw.heroSlides
          .filter(
            (slide) =>
              slide &&
              slide.id !== "hero-bespoke" &&
              slide.ctaHref !== "/bespoke",
          )
          .map((slide) =>
            slide.secondaryCtaHref === "/bespoke"
              ? {
                  ...slide,
                  secondaryCtaLabel: "Explore Collections",
                  secondaryCtaHref: "/collections",
                }
              : slide,
          )
      : [fallbackFirstSlide, ...DEFAULT_SITE_SETTINGS.heroSlides.slice(1)];

  const mergedSlides =
    rawSlides.length > 0 ? rawSlides : DEFAULT_SITE_SETTINGS.heroSlides;

  const rawStandardsBar =
    Array.isArray(raw.standardsBar) && raw.standardsBar.length > 0
      ? raw.standardsBar.map((item) =>
          item === "04 · Direct Bespoke Dialogue"
            ? "04 · Crafted With Intention"
            : item,
        )
      : DEFAULT_SITE_SETTINGS.standardsBar;

  const mergedSocialLinks: SocialLink[] = Array.isArray(raw.socialLinks)
    ? raw.socialLinks
    : DEFAULT_SITE_SETTINGS.socialLinks.map((entry) =>
        entry.platform === "instagram"
          ? {
              ...entry,
              handle: raw.instagramHandle || entry.handle,
              url: raw.instagramUrl ?? entry.url,
            }
          : entry,
      );

  return {
    ...DEFAULT_SITE_SETTINGS,
    ...raw,
    heroSlides: mergedSlides,
    standardsBar: rawStandardsBar,
    socialLinks: mergedSocialLinks,
    homeSections: {
      ...DEFAULT_SITE_SETTINGS.homeSections,
      ...(raw.homeSections ?? {}),
    },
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

export function syncSocialAndLegacySettings(settings: SiteSettings): SiteSettings {
  const igEntry = settings.socialLinks.find((item) => item.platform === "instagram");
  if (!igEntry) return settings;
  return {
    ...settings,
    instagramUrl: igEntry.enabled && igEntry.url ? igEntry.url : settings.instagramUrl,
    instagramHandle: igEntry.handle || settings.instagramHandle,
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
