# MKS Fine Jewelry — Admin Panel Architecture & Operations Guide

This document explains how every part of the `/admin` Studio Panel works, including authentication, local vs. database persistence, page workflows, image uploads, Etsy listing integration, Server Actions, and API routes.

---

## 1. Dual-Mode Persistence & Authentication

The admin panel automatically adapts between **Standalone Local Mode** (zero external accounts required) and **Connected Production Mode** (Supabase + PostgreSQL via Prisma + Cloudinary).

### A. Authentication Modes (`src/lib/admin-auth.ts`, `src/lib/local-admin-auth.ts`)

1. **Standalone Local Auth Mode** (active automatically when `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is not configured):
   - Route protection runs in `src/proxy.ts` and server helpers (`requireAdmin`, `requireAdminApi`, `getAdminSession`) using HMAC-SHA256 signed cookies (`mks_local_admin`, 8-hour TTL).
   - **Credentials:**
     - If `ADMIN_PASSWORD` (and optional `ADMIN_EMAIL`) is set in environment variables, `verifyLocalAdminCredentials()` validates against those values using constant-time comparison.
     - In non-production (`NODE_ENV !== "production"`) when `ADMIN_PASSWORD` is unset, default local dev credentials are enabled:
       - Email: `admin@mksfinejewelry.com`
       - Password: `mks-admin`
   - **Secret Key:** Uses `ADMIN_SESSION_SECRET`, `DRAFT_PREVIEW_SECRET`, or `RATE_LIMIT_SECRET` (minimum 16 chars), or falls back to a built-in dev secret outside production.
   - Authenticates via `POST /api/admin/auth/session` (rate-limited: 15 attempts per 15 minutes per IP) and logs out via `DELETE /api/admin/auth/session`.

2. **Connected Supabase Auth + MFA Mode** (active when `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured):
   - Verifies Supabase user authentication, enforces **`aal2` TOTP MFA** (`supabase.auth.mfa.getAuthenticatorAssuranceLevel()`), checks the `AdminUser` table in Prisma for role authorization, and records login events in `AuditLog`.
   - Enforces an 8-hour session window via `mks_admin_session_at`.

### B. Role-Based Access Control (RBAC)

- Two roles exist: **`EDITOR`** and **`OWNER`**.
- `EDITOR`: Accesses Dashboard, Products, CSV Import, Categories, Collections, Site Images, Shop the Look, Inquiries, Analytics, and FAQ.
- `OWNER`: Full access, plus **Site Settings & RBAC** (`/admin/settings`), **Audit Log** (`/admin/audit-log`), and **Purging Expired Closed Inquiries** (`/admin/inquiries`).

### C. Data Storage (`src/lib/local-store.ts` vs. Prisma)

- When `DATABASE_URL` is configured, Prisma reads/writes directly to PostgreSQL (`Product`, `ProductImage`, `Category`, `Collection`, `SiteSettings`, `Inquiry`, `AnalyticsEvent`, `AuditLog`, `FaqCategory`, `FaqItem`).
- When Prisma is unavailable (`getPrismaClient()` returns `null`), catalog/taxonomy/media/lookbook mutations automatically persist to `data/local-store.json` via `src/lib/local-store.ts` (seeded cleanly on first use from `src/data/catalog.ts`), so products, categories, collections, site images, and Shop the Look dots remain editable end-to-end without a database.

---

## 2. Layout, Streaming & Security Guardrails

- **Route Protection & Headers (`src/proxy.ts`)**:
  - Every `/admin/**` request receives `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`.
  - Unauthenticated requests redirect immediately to `/admin/login`.
- **Next.js App Router `<Suspense>` Boundaries**:
  - Because `cacheComponents: true` is active in Next.js 16, every dynamic admin page wraps its async auth/data loader inside a `<Suspense fallback={<AdminLoadingFallback />}>` boundary (`src/components/admin/admin-loading.tsx`), after calling `await connection()` inside `getAdminSession()`.
- **Navigation Shell (`src/components/admin/admin-shell.tsx`)**:
  - Groups navigation into **Catalog**, **Visual Studio**, **Operations**, and **System** (owner-only), highlights the active route with a champagne-gold left accent, and collapses into a sticky mobile **Menu** toggle on `< lg` screens.

---

## 3. Admin Modules Breakdown

### Dashboard (`/admin` — `src/app/admin/page.tsx`)
- **KPI Summary Tiles:** Clickable metrics for **Products** (published/drafts), **Taxonomy** (categories/collections), **30-Day Outbound Etsy Clicks**, and **Bespoke Inquiries** (new/total).
- **Quick Add Product from Etsy URL:** Inline form redirecting to `/admin/products/new?etsyUrl=...` to immediately scaffold a new piece from an Etsy link.
- **Needs Attention Diagnostics:** Highlights counts and links for broken/unavailable Etsy links, stale prices (`>90` days old or unverified), products missing photography, and products missing SEO metadata.
- **Top Products, Countries & Audit Feed:** Shows top outbound Etsy click products, country breakdowns, and recent `AuditLog` entries.

### Products Catalog (`/admin/products` — `src/app/admin/products/page.tsx`)
- **Status Filter Tabs:** Quick pills for **All Active**, **Published**, **Drafts**, **Archived**, and **Trash** (30-day soft-delete restore window).
- **Instant Etsy Link Quick-Create:** Paste an Etsy URL at the top to launch `/admin/products/new?etsyUrl=...`.
- **Search & Filter:** Filter by keyword (`q` matching title or slug) and status.
- **Bulk Actions (`bulkProductAction`):** Select multiple products via checkboxes to Publish (with validation), Move to Draft, Archive, Assign to Collection, Move to Trash (soft delete), or Restore from Trash.
- **Table Indicators:** Displays thumbnail preview, slug, status badge, category, EUR/GBP pricing summary, Etsy link status (`VERIFIED` / `UNAVAILABLE` / `Missing` + direct link), flags (`No img`, `Stale price`, `No SEO`), and direct **Edit** link.

### Product Editor (`/admin/products/new` & `/admin/products/[id]` — `src/components/admin/product-editor.tsx`)
- **Etsy Listing Fetcher (`POST /api/admin/etsy/fetch`):** Paste an Etsy listing URL and click fetch to extract listing ID, title, slug, description, preview image URL, and public price metadata into the form.
- **Live Link Verification (`POST /api/admin/products/[id]/verify-link`):** Checks Etsy link availability/health and updates `linkStatus` and `linkCheckedAt`.
- **Multi-Image Gallery (`AdminImageField`):** Up to 8 images per product with focal point coordinates (`focalX`, `focalY`), alt text, reorder arrows (`moveImage`), upload/built-in picker, and explicit `rightsConfirmed` checkbox.
- **Publishing Safeguards & Helpers:** Tracks description word count, highlights stale price verification, generates signed draft preview URLs (`generateDraftPreviewUrlAction`), duplicates products (`duplicateProductAction`), and enforces validation in `saveProductAction` before publishing.

### Bulk CSV Import (`/admin/products/import` — `src/components/admin/csv-importer.tsx`)
- Client-side CSV parser (`parseCsv`) with automatic Etsy column header inference (`inferEtsyColumnMapping`) for title, description, price, currency, `etsyUrl`, `etsyListingId`, metal, category, and image URLs.
- Previews mapped rows, warnings, and errors in the browser before submitting batches to `POST /api/admin/products/import`.

### Categories & Collections (`/admin/categories`, `/admin/collections`)
- **Categories (`src/app/admin/categories/page.tsx`):** Create and edit primary catalog categories (`name`, `slug`, `status`, `sortOrder`, `description`, `seoTitle`, `seoDescription`, and visual category image via `AdminImageField`) using `saveCategoryAction`.
- **Collections (`src/app/admin/collections/page.tsx`):** Manage editorial edits (`name`, `slug`, `status`, `isFeatured` homepage toggle, `sortOrder`, `description`, SEO fields, and banner photo via `AdminImageField`) using `saveCollectionAction`.

### Site Images & Media Hub (`/admin/media` — `src/components/admin/media-manager.tsx`)
- Centralized visual studio for all non-product storefront photography (`saveSiteMediaAction`):
  - **50/50 Split Hero Campaign Images:** Primary (left / mobile full-bleed) and Secondary (right desktop split) hero photos + alt text.
  - **Styled On You (Instagram 6-Tile Strip):** Manage image URL, alt text, and link href for all 6 community tiles.
  - **Category Tile & Collection Banner Previews:** Inline editing of category thumbnails and collection editorial banners directly from one screen via `saveCategoryAction` and `saveCollectionAction`.

### Visual Upload & Gallery Component (`src/components/admin/admin-image-field.tsx`)
- Supports controlled (`value` + `onChange`) and Server Action form (`name` + `defaultValue`) inputs.
- **Upload Priority Chain:**
  1. Tries signed Cloudinary upload (`POST /api/admin/upload` -> direct upload to `api.cloudinary.com`) when Cloudinary env vars are set.
  2. Automatically falls back to local disk upload (`POST /api/admin/upload/local`), validating magic bytes (`jpg`, `png`, `webp`, `avif`, max 5 MB) and storing files in `public/uploads/`.
- **Built-In Preview Picker:** Toggle **Choose Built-In** to select any curated MKS asset from `BUILT_IN_GALLERY_IMAGES` (`src/lib/image-utils.ts`).

### Shop the Look Visual Hotspot Editor (`/admin/shop-the-look` — `src/components/admin/shop-the-look-editor.tsx`)
- Controls the interactive homepage lookbook section (`saveShopTheLookAction`):
  - Toggle module `enabled`, edit eyebrow, heading, description, and lookbook photo (via preset studio photos, upload, or URL).
  - **Interactive Drag/Click Canvas:** Click anywhere or drag numbered transparent circles (`1`..`8`) directly over the photo to set exact `xPercent` and `yPercent` coordinates matching each jewelry piece in the stack.
  - Bind each hotspot pin to a catalog product (`productSlug`) and optional display label.

### Bespoke Inquiries (`/admin/inquiries` — `src/app/admin/inquiries/page.tsx`)
- Search inquiries by customer name, email, or description, and filter by status (`ALL`, `NEW`, `IN_PROGRESS`, `REPLIED`, `CLOSED`, `ARCHIVED`).
- Update statuses & studio notes (`updateInquiryStatusAction`), download private customer inspiration attachments safely (`GET /api/admin/inquiries/attachment`), and—for `OWNER`—purge expired closed inquiries according to the configured retention policy (`purgeExpiredClosedInquiriesAction`).

### Analytics & Export (`/admin/analytics` — `src/app/admin/analytics/page.tsx`)
- Filters privacy-safe, bot/prefetcher-excluded traffic across **7d**, **30d**, and **90d** windows: consented page views, unique outbound Etsy clicks, placement attribution, and country breakdowns.
- **CSV Export (`GET /api/admin/analytics/export`):** Downloads analytics reports for the selected date window.

### FAQ Manager (`/admin/faq` — `src/app/admin/faq/page.tsx`)
- Manage FAQ categories (`saveFaqCategoryAction`) and Q&A items (`saveFaqItemAction`), including `DRAFT`/`PUBLISHED` state and `markReviewed` timestamps to keep shop policy answers aligned with Etsy.

### Site Settings, Claims Register & RBAC (`/admin/settings` — `src/components/admin/settings-editor.tsx`)
- **Owner-only** controls (`saveSettingsAction`):
  - Brand identity, homepage tagline, supporting line, Etsy shop URL & attribution text, Instagram handle/URL, contact info, bespoke response SLA, and inquiry retention months.
  - Announcement banner config (`enabled`, text, link).
  - **Claims Register:** Approved material/compliance statements rendered on the storefront.
  - **Admin Access Control (`saveAdminUserAction`):** Add/update/remove Supabase User UUIDs and assign `EDITOR` or `OWNER` roles.

### Audit Log (`/admin/audit-log` — `src/app/admin/audit-log/page.tsx`)
- **Owner-only** chronological table displaying the latest 100 recorded `AuditLog` events (`userId`, `action`, `entity`, `entityId`, and JSON `diff`).

---

## 4. Admin Server Actions & API Route Reference

### Server Actions (`src/app/admin/actions.ts`)
| Action | Purpose |
| :--- | :--- |
| `saveProductAction` | Create or update product record, images, pricing, Etsy URL, and SEO fields |
| `generateDraftPreviewUrlAction` | Generate signed temporary preview link for draft pieces |
| `duplicateProductAction` | Clone an existing product into a new draft |
| `bulkProductAction` | Publish, unpublish, archive, assign collection, soft-delete, or restore products |
| `saveCategoryAction` | Create or update a category & its image |
| `saveCollectionAction` | Create or update a collection & its banner/homepage feature flag |
| `updateInquiryStatusAction` | Update bespoke inquiry workflow status and internal notes |
| `purgeExpiredClosedInquiriesAction` | Remove closed inquiries older than configured retention months (`OWNER`) |
| `saveFaqCategoryAction` | Create or update an FAQ category |
| `saveFaqItemAction` | Create or update an FAQ item and review timestamp |
| `saveSettingsAction` | Save storefront settings, metadata, announcement bar, and claims (`OWNER`) |
| `saveShopTheLookAction` | Save Shop the Look lookbook image and numbered hotspot coordinates |
| `saveSiteMediaAction` | Save 50/50 split hero photography and 6-tile community strip |
| `saveAdminUserAction` | Add, update role, or remove Supabase admin RBAC users (`OWNER`) |

### API Routes (`src/app/api/admin/**`)
| Endpoint | Purpose |
| :--- | :--- |
| `POST / DELETE /api/admin/auth/session` | Sign in (local HMAC or Supabase MFA verified) / sign out and clear admin cookies |
| `POST /api/admin/etsy/fetch` | Validate allowlisted Etsy URL and scrape public `og:*` & `product:price:*` metadata |
| `POST /api/admin/products/[id]/verify-link` | Verify live Etsy URL reachability and update link status |
| `POST /api/admin/products/import` | Commit mapped CSV product imports in bulk |
| `POST /api/admin/upload` | Generate signed Cloudinary upload parameters |
| `POST /api/admin/upload/local` | Validate image magic bytes (max 5 MB) and write directly to `public/uploads/` |
| `GET /api/admin/analytics/export` | Export filtered analytics report as CSV |
| `GET /api/admin/inquiries/attachment` | Serve stored customer bespoke inquiry attachments to authenticated admins |

---

## 5. Practical Step-by-Step Guide: How Every Admin Feature Works

This section explains **what each button and screen does in everyday workflow** and how edits reflect immediately on the storefront.

### 1. Signing In (`/admin/login`)
- Open `/admin` -> automatically redirects to `/admin/login` if not signed in.
- In local/standalone mode (no Supabase env vars), sign in with default dev credentials (`admin@mksfinejewelry.com` / `mks-admin`, or your configured `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
- Your browser receives an HTTP-only `mks_local_admin` cookie valid for 8 hours; clicking **Sign out** in the left sidebar clears the cookie and signs you out.

### 2. Using the Dashboard (`/admin`)
- **Top Metric Cards:** Show live totals for Published/Draft products, Categories/Collections count, 30-day Etsy outbound clicks, and New Bespoke Inquiries. Clicking any card jumps directly to that management section.
- **Quick Add Product from Etsy URL bar:** Paste any valid `https://www.etsy.com/listing/...` URL and click **Import Etsy Link ->** to open `/admin/products/new` pre-populated with that URL.
- **Needs Attention cards:** Automatically flag items with missing/unavailable Etsy links, unverified or stale prices (`>90 days`), missing photography, or missing SEO titles/descriptions.

### 3. Adding or Updating a Product via Etsy Link (`/admin/products` -> `/admin/products/new`)
1. Paste an Etsy listing URL into **Add Product from Etsy Listing Link** (either on Dashboard or `/admin/products`) or inside the Product Editor's **Etsy Link** field.
2. Click fetch (`POST /api/admin/etsy/fetch`):
   - Extracts the numeric `etsyListingId` and slug from the URL.
   - Fetches public Etsy `og:title`, `og:description`, `og:image`, and `product:price:amount` / currency when Etsy responds.
   - Auto-fills empty fields (**Title**, **Slug**, **Description**, **SEO Title**, **SEO Description**, price, and lead image) without overwriting text you already typed.
3. Review **Price & Availability**:
   - Choose **`FIXED`**, **`FROM`**, or **`ON_ETSY`** pricing (`ON_ETSY` hides local numeric prices and displays `"View price on Etsy"`).
   - Check **Mark Unavailable** if an Etsy listing is sold out or paused — the storefront Quick View window will automatically display **"Currently not available"** with MKS alternative recommendations instead of opening Etsy.
4. Click **Verify Etsy Link** (`POST /api/admin/products/[id]/verify-link`) on saved products to check live reachability (`VERIFIED`, `INCONCLUSIVE`, or `UNAVAILABLE`).
5. **Images (up to 8 per piece):**
   - Upload a local photo (`JPG`, `PNG`, `WebP`, `AVIF`, <= 5 MB), click **Choose Built-In** to select preview studio assets, or paste an HTTPS URL.
   - Reorder images with arrow buttons (Image #1 is the card primary photo; Image #2 is used for the hover cross-fade angle on product cards).
   - Adjust **Focal X / Focal Y** (`0..1`) to keep rings/necklaces centered when cropped `4:5`, and check **Rights Confirmed** before publishing.
6. Set status to **`PUBLISHED`** and click **Save**: the piece appears immediately across Home showcase tabs, `/shop`, `/category/[slug]`, and `/collections/[slug]` (clicking **Duplicate** clones it as a draft; **Preview** creates a temporary signed link for draft inspection).

### 4. Managing Bulk Products & Trash (`/admin/products`)
- **Status Tabs (`All Active`, `Published`, `Drafts`, `Archived`, `Trash`):** Quickly isolate items by lifecycle stage.
- **Bulk Action Bar:** Tick product checkboxes, choose an action (**Publish**, **Move to Draft**, **Archive**, **Assign to Collection**, **Move to Trash**, or **Restore from Trash**), and click **Apply to selected**. Soft-deleted items remain restorable in **Trash** for 30 days.

### 5. Bulk CSV Import (`/admin/products/import`)
1. Select or upload your Etsy CSV export file (`CsvImporter`).
2. Column headers (Title, Description, Price, Currency, Etsy URL, Listing ID, Metal, Category, Image URLs) are automatically mapped—adjust dropdown mappings if your CSV uses custom headers.
3. Inspect the live validation preview table (row warnings/errors highlight bad URLs or missing fields) before clicking **Import** to create/update products via `POST /api/admin/products/import`.

### 6. Categories & Collections Images (`/admin/categories` & `/admin/collections`)
- **Categories (`/admin/categories`):** Edit category names, slugs, sort order, SEO tags, `DRAFT`/`PUBLISHED` status, and upload or pick a **Category Image** directly using `AdminImageField` (displayed in the homepage **Shop by Category** strip).
- **Collections (`/admin/collections`):** Configure curated stories, upload **Collection Banners**, and check **Feature on homepage** to display collections in the homepage **2-Up Iconic Edit Split** and **3-Column Collection Trio**.

### 7. Changing Homepage Photography (`/admin/media`)
- Controls every homepage visual in one place:
  - **Homepage Hero Split:** Replace the **Left Hero Campaign Image** (shown on desktop left + mobile full-bleed) and **Right Hero Editorial Image** (desktop 50/50 split) via file upload, built-in picker, or URL.
  - **Styled On You (6-Tile Strip):** Update any of the 6 square Instagram gallery tiles (`url`, `alt`, optional click `href`).
  - **Quick Category & Collection Media Cards:** Update thumbnails/banners directly at the bottom without leaving `/admin/media`.

### 8. Placing & Dragging Dots on "Shop the Look" (`/admin/shop-the-look`)
1. Toggle **Enable Shop the Look section** on/off and customize the heading/copy.
2. Pick a studio lookbook photo from presets, upload your own photo, or enter an image URL.
3. **Add & Position Pins (up to 8):**
   - Click **+ Add Product Pin** to create numbered transparent circle pins (`1`, `2`, `3`...).
   - **Drag any numbered circle** directly over the jewelry piece on the photo (or click anywhere on the canvas to snap the selected pin there); `xPercent` and `yPercent` update in real time.
   - Choose which **Product** (`productSlug`) and optional label (e.g., `"Stud Earrings"`, `"Signet Ring"`) belong to each pin.
4. Click **Save Shop the Look**: the live homepage `<ShopTheLook>` lookbook immediately reflects the updated transparent numbered pins, photo, and product links.

### 9. Reviewing Customer Bespoke Inquiries (`/admin/inquiries`)
- Customer requests submitted on `/bespoke` appear here in reverse chronological order.
- Search by name, email, or project description, filter by status (`NEW`, `IN_PROGRESS`, `REPLIED`, `CLOSED`, `ARCHIVED`), view attached customer inspiration photos safely, and save internal status notes.
- Owners can click **Purge Expired Closed Inquiries** to clean up closed inquiries older than the configured retention period.

### 10. Viewing Analytics & Exporting Reports (`/admin/analytics`)
- Track **Consented Page Views**, **Unique Outbound Etsy Clicks**, **Placement Attribution** (Quick View vs. Shop the Look vs. Product Card), and **Top Countries** over **Last 7d / 30d / 90d** windows.
- Click **Export CSV** to download metrics for external reporting. *(Bots and link prefetchers are excluded, and clicks represent Etsy visits—not completed Etsy checkouts.)*

### 11. Updating Policies & FAQs (`/admin/faq`)
- Organize customer questions into categories (e.g., Shipping, Sizing, Bespoke, Care), toggle `PUBLISHED` vs `DRAFT`, and check **Mark reviewed today** to record verification against your current Etsy shop policies.

### 12. Global Brand Controls, Claims & Team Access (`/admin/settings`, Owner Only)
- Edit brand name, tagline, Etsy shop URL, contact email, social links, SEO defaults, bespoke SLA text, inquiry retention months, and top **Announcement Bar** (`enabled`, message text, link).
- Maintain the **Claims Register** (approved statements displayed under **MKS 101** on the homepage when configured).
- Add or remove authorized Supabase Admin User UUIDs and assign `EDITOR` or `OWNER` roles.

### 13. Tracking Changes (`/admin/audit-log`, Owner Only)
- Inspect the latest 100 security and catalog actions (`LOGIN`, product saves, bulk edits, inquiry updates, settings saves) with timestamp, actor ID, entity target, and JSON field diffs.

