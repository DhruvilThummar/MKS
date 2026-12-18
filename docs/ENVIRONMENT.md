# Environment Setup Guide

## Required Variables

| Variable | Purpose | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical production URL | e.g. `https://mksfinejewelry.com` |
| `DATABASE_URL` | PostgreSQL connection string | EU Supabase Postgres pooled or direct URI |
| `RATE_LIMIT_SECRET` | HMAC key for daily-salted rate limiting | Minimum 32 random characters |
| `ANALYTICS_HASH_SECRET` | HMAC key for daily-rotating session hashes | Distinct random value, >= 32 chars |
| `DRAFT_PREVIEW_SECRET` | HMAC key for expiring `/products/[slug]?preview=` links | Distinct random value, >= 32 chars |

## Supabase Setup (EU Region)

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (used only for Auth SSR) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for private inquiry attachment signed URLs |

1. Enable **Email/Password** and **TOTP MFA** in Supabase Authentication settings.
2. Apply `prisma/migrations` (`npm run db:deploy`), then run `prisma/supabase-rls.sql` in the Supabase SQL Editor to enable Row Level Security on all tables.
3. Insert the owner's Supabase Auth user UUID into `"AdminUser"` with role `'OWNER'`.
4. Private bucket `inquiry-attachments` is created automatically on first bespoke upload with `public: false`.

## Optional Service Integrations

| Variable | Service | Behavior if omitted |
| --- | --- | --- |
| `RESEND_API_KEY` | Resend transactional emails | Bespoke inquiries save to DB; emails are skipped with a server log |
| `RESEND_FROM_EMAIL` | Verified sender address | Defaults to `inquiries@mksfinejewelry.com` |
| `OWNER_NOTIFICATION_EMAIL` | Fallback owner inbox | Uses `contactEmail` from Admin Settings first |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile | Honeypot + DB rate limiting remain active |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Image CDN | Admin accepts HTTPS image URLs directly |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` / `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Consent-gated analytics | Only first-party DB `PageView` runs behind consent |
| `SENTRY_DSN` | Error monitoring | Logs to stdout/Vercel logs |
