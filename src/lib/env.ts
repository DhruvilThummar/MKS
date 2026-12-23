import { z } from "zod";

const optionalUrl = z.union([z.string().url(), z.literal("")]).optional();
const optionalStr = z.string().optional();

const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: optionalUrl,
  DATABASE_URL: optionalStr,
  DATABASE_URL_POOLED: optionalStr,
  POSTGRES_URL: optionalStr,
  DIRECT_URL: optionalStr,
  POSTGRES_PRISMA_URL: optionalStr,
  ADMIN_EMAIL: optionalStr,
  ADMIN_PASSWORD: optionalStr,
  ADMIN_SESSION_SECRET: optionalStr,
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalStr,
  SUPABASE_SERVICE_ROLE_KEY: optionalStr,
  RESEND_API_KEY: optionalStr,
  RESEND_FROM_EMAIL: optionalStr,
  OWNER_NOTIFICATION_EMAIL: optionalStr,
  TURNSTILE_SECRET_KEY: optionalStr,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalStr,
  CLOUDINARY_CLOUD_NAME: optionalStr,
  CLOUDINARY_API_KEY: optionalStr,
  CLOUDINARY_API_SECRET: optionalStr,
  RATE_LIMIT_SECRET: z.union([z.string().min(32), z.literal("")]).optional(),
  ANALYTICS_HASH_SECRET: z.union([z.string().min(32), z.literal("")]).optional(),
  DRAFT_PREVIEW_SECRET: z.union([z.string().min(32), z.literal("")]).optional(),
  NEXT_PUBLIC_PLAUSIBLE_DOMAIN: optionalStr,
  NEXT_PUBLIC_GA_MEASUREMENT_ID: optionalStr,
  SENTRY_DSN: optionalStr,
});

export const env = envSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  DATABASE_URL_POOLED: process.env.DATABASE_URL_POOLED,
  POSTGRES_URL: process.env.POSTGRES_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  POSTGRES_PRISMA_URL: process.env.POSTGRES_PRISMA_URL,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  OWNER_NOTIFICATION_EMAIL: process.env.OWNER_NOTIFICATION_EMAIL,
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  RATE_LIMIT_SECRET: process.env.RATE_LIMIT_SECRET,
  ANALYTICS_HASH_SECRET: process.env.ANALYTICS_HASH_SECRET,
  DRAFT_PREVIEW_SECRET: process.env.DRAFT_PREVIEW_SECRET,
  NEXT_PUBLIC_PLAUSIBLE_DOMAIN: process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN,
  NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  SENTRY_DSN: process.env.SENTRY_DSN,
});

function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/$/, "");
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function getSiteUrl(): string {
  const candidate =
    env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    "https://mksfinejewelry.com";
  return normalizeSiteUrl(candidate);
}
