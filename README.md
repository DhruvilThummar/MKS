# MKS Fine Jewelry

Premium European-facing brand website and curated fine jewelry catalog with verified Etsy checkout redirects (`/go/[productSlug]`), bespoke inquiry handling, GDPR consent controls, and a Supabase-authenticated Admin CMS.

## Key Features

- **Public Storefront & Catalog**: Editorial Warm Silk Cream (`#F7F4EF`) design system, Cormorant Garamond + Inter typography (`next/font`), currency switching (`EUR` / `GBP` with ECB daily reference rate fallback), URL-synced catalog filtering, 24-item pagination, and responsive 4:5 galleries.
- **Hardened Etsy Redirect (`/go/[productSlug]`)**: Slug validation, strict HTTPS `etsy.com` host allowlist (optional `etsy.me` via Settings), HTTP `302`, `X-Robots-Tag: noindex, nofollow`, bot/prefetch filtering, DB-backed IP rate limiting (`60/min`), and asynchronous `ClickEvent` logging without storing raw IPs.
- **Bespoke Inquiries (`/bespoke`)**: Zod-validated form, Cloudflare Turnstile + honeypot + rate limiting (`5/hr`), private image upload with magic-byte MIME validation & EXIF/GPS metadata stripping, and Resend transactional emails.
- **GDPR & Privacy**: Consent-gated analytics (`Accept all` / `Reject all` / `Manage choices`), footer consent preferences trigger, Markdown-editable `Impressum`, `Privacy Policy`, `Terms`, and `Cookie Policy`.
- **Admin CMS (`/admin`)**: Supabase Auth + mandatory TOTP MFA (`aal2`) + RBAC (`OWNER` / `EDITOR`), product editor with publish validation, draft preview links, Etsy CSV bulk importer, link verification, bespoke inquiry inbox, analytics + CSV export, Claims Register, and audit log.

## Getting Started

1. Copy `.env.example` to `.env.local` and configure credentials (see [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md)).
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run db:generate`
4. Apply database migrations & Supabase RLS policies (`prisma/supabase-rls.sql`): `npm run db:migrate`
5. Start development server: `npm run dev`

## Scripts

- `npm run dev` — start Next.js locally
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript `--noEmit`
- `npm test` — Vitest unit tests
- `npm run db:generate` — generate Prisma Client
- `npm run db:migrate` — run development Prisma migrations
- `npm run db:deploy` — apply production migrations

## Documentation

- [Environment Setup Guide](docs/ENVIRONMENT.md)
- [Admin User Guide](docs/ADMIN_GUIDE.md)
- [Operations & Recovery Runbook](docs/RUNBOOK.md)
"# MKS" 
