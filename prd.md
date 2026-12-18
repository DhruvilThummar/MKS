# MKS Fine Jewelry — Product Requirements Document

| Document field | Value |
| --- | --- |
| Version | 3.1 (as-built alignment; supersedes 3.0) |
| Status | Current product baseline and roadmap |
| Brand | MKS Fine Jewelry |
| Instagram | [@mksfinejewelry](https://www.instagram.com/mksfinejewelry/) |
| Product | Editorial fine-jewelry brand site and curated catalog |
| Primary audience | English-speaking fine-jewelry shoppers; European-facing brand |
| Launch language | English |
| Display currencies | EUR (default), GBP (UK locale or visitor preference) |
| Checkout | Official Etsy store; no native checkout |

> This PRD records the product concept and capabilities implemented in the repository. It does not confirm that production hosting, legal review, service credentials, or launch content are complete.

## Contents

- [0. Document changes](#0-document-changes)
- [1. Executive summary](#1-executive-summary)
- [2. Goals, KPIs, and non-goals](#2-goals-kpis-and-non-goals)
- [3. Brand and design system](#3-brand-and-design-system)
- [4. Sitemap](#4-sitemap)
- [5. Public-site requirements](#5-public-site-requirements)
- [6. Admin CMS](#6-admin-cms)
- [7. Data model](#7-data-model)
- [8. Technical architecture](#8-technical-architecture)
- [9. Analytics and measurement](#9-analytics-and-measurement)
- [10. SEO and discoverability](#10-seo-and-discoverability)
- [11. Privacy and consent](#11-privacy-and-consent)
- [12. Non-functional requirements](#12-non-functional-requirements)
- [13. Compliance and content integrity](#13-compliance-and-content-integrity)
- [14. Production content and asset readiness](#14-production-content-and-asset-readiness)
- [15. Delivery plan](#15-delivery-plan)
- [16. Release acceptance criteria](#16-release-acceptance-criteria)
- [17. Production readiness, risks, and assumptions](#17-production-readiness-risks-and-assumptions)

## 0. Document changes
- Reframed this document from a pre-build brief into an as-built product baseline and forward-looking roadmap.
- Aligned the homepage, catalog, pricing, Etsy handoff, bespoke inquiry, consent, and admin requirements with the current site.
- Documented the actual stack and optional integrations; removed unconfirmed implementation choices from the core requirements.
- Separated implemented capabilities from launch readiness, operational controls, and future enhancements.
## 1. Executive summary
MKS Fine Jewelry needs a premium, European-facing brand site that makes the label feel like an established fine jewelry house rather than an Etsy seller. The site is a discovery and brand-authority layer. Every purchase happens on the official MKS Etsy store.

### Customer journey
1.  Customer arrives from Google, Instagram, Pinterest, or direct.
2.  Customer browses collections, categories, and product pages.
3.  Customer reviews photography, materials, and indicative pricing.
4.  Customer clicks View & Buy on Etsy ↗.
5.  The click is logged and the customer is redirected to the exact Etsy listing.
6.  Checkout, payment, shipping, returns, and order management happen on Etsy.
### Product principles
- The site never implies direct purchase: no cart, no "Add to bag", no "Buy now" without "on Etsy".
- No invented prices, certifications, delivery guarantees, or policies.
- No open redirects.
- Owner can run the whole site from the admin without touching code.
## 2. Goals, KPIs, and non-goals

### 2.1 Goals

| Goal | Outcome |
| --- | --- |
| Brand authority | Credible luxury identity for European buyers |
| Etsy traffic | High-intent outbound clicks to product listings |
| Organic growth | Rank for product and brand queries in target markets |
| Bespoke leads | Qualified custom-jewelry inquiries |
| Insight | Know which products, countries, and sources drive Etsy clicks |

### 2.2 KPIs
Visitors, organic visitors, product page views, collection engagement, Etsy outbound clicks, product-level outbound CTR (clicks ÷ product views), visitors by country, bespoke submissions, top products, mobile vs desktop split. Set numeric targets after 60 days of baseline data.
Outbound clicks are not purchases. Sales are not currently imported or inferred from clicks; any purchase reporting remains the responsibility of Etsy.
### 2.3 Non-goals (v1)
- Native cart, checkout, payments, or order management.
- Customer accounts or wishlists.
- Automated Etsy inventory or price sync (Phase 2, subject to Etsy API approval).
- Live Instagram feed.
## 3. Brand and design system
Positioning: timeless, elegant, minimalist, sophisticated, trustworthy, craftsmanship-driven. Tagline: "Your Idea. Made Real." Supporting lines: Designed With Intention · Crafted to Be Cherished · Fine Jewelry, Made Meaningful.
References (inspiration only, never imitation): Cartier, Mejuri, Missoma, Tiffany & Co.
### 3.1 Color tokens

| Token | Hex | Use | Text-safe? |
| --- | --- | --- | --- |
| --bg Warm Silk Cream | #F7F4EF | Page background | — |
| --surface-alt Soft Alabaster | #EFECE6 | Cards, alternate sections | — |
| --text Obsidian Noir | #111111 | Headings, key text | Yes |
| --text-muted Charcoal Muted | #55524D | Body, captions | Yes (≈7:1 on cream) |
| --accent Champagne Gold | #C5A880 | Hairlines, icons, hover accents | No (≈2:1 on cream) |
| --border Warm Taupe | #DCD6CC | Dividers | — |
| --white | #FFFFFF | Image surfaces | — |
Rules: gold is never used for body text, button labels, or the only indicator of state. Focus rings use #111111 with a 2px offset. No gold gradients or heavy shadows.

### 3.2 Typography
- Headings: Cormorant Garamond (fallback Playfair Display, Georgia, serif).
- Body/UI: Inter (fallback Plus Jakarta Sans, system-ui).
- Self-host fonts via next/font, subset to Latin and Latin-Extended, font-display: swap.
- Scale: display 56–72px (desktop) / 36–44px (mobile); H2 32–40px; body 16–17px; category labels 11–12px uppercase, 0.12em tracking.
- Product titles use sentence case, max two lines with ellipsis in grids.
### 3.3 Layout and motion
- Generous whitespace, 12-column grid, max content width 1280px, 8px spacing scale.
- Product grid images at 4:5; hero and collection banners at 3:2 / 16:9 with focal-point control.
- Hover zoom ≈1.03 scale on product images, fade-in reveals, smooth mobile drawer, skeleton/blur placeholders, button hover transitions.
- All motion respects prefers-reduced-motion. No motion may block LCP or cause layout shift.
## 4. Sitemap

### 4.1 Public routes

| Page | Route |
| --- | --- |
| Home | `/` |
| All collections | `/collections` |
| Collection | `/collections/[slug]` |
| Shop (all products) | `/shop` |
| Category | `/category/[slug]` |
| Product | `/products/[slug]` |
| About | `/about` |
| Bespoke | `/bespoke` |
| FAQ | `/faq` |
| Contact | `/contact` |
| Shipping & buying on Etsy | `/shipping` |
| Impressum / Legal notice | `/impressum` |
| Privacy Policy | `/privacy-policy` |
| Terms | `/terms` |
| Cookie Policy | `/cookie-policy` |
| Redirect (not indexed) | `/go/[productSlug]` |
| 404 / error | System |
| Sitemap and robots | `sitemap.xml`, `robots.txt` |

### 4.2 Admin routes
/admin/login, /admin, /admin/products (+ /new, /[id], /import), /admin/categories, /admin/collections, /admin/inquiries, /admin/analytics, /admin/faq, /admin/settings, /admin/audit-log.

All admin routes are authenticated and excluded from indexing.

## 5. Public-site requirements

### 5.1 Global elements
- Announcement bar: optional, editable, dismissible, text plus optional link.
- Header: logo, Shop, Collections, About, Bespoke, Contact, currency selector, mobile drawer. Transparent over the hero, solid and sticky after scroll. Full keyboard and screen-reader support, skip-to-content link.
- Footer: logo and one-line description, shop and support links, Instagram, Etsy storefront, contact email, legal links (including Impressum), copyright, currency note.
- Cookie consent banner: see Section 11.
### 5.2 Homepage
1.  Editorial hero: configurable tagline, short brand introduction, primary Explore Collection link to /shop, and secondary link to /bespoke; spotlight an available product when possible.
2.  Category tiles: up to five published categories plus a Bespoke tile, each with imagery and a short description.
3.  Featured collections: show up to four admin-selected collections; omit the section if none are featured.
4.  Selected pieces: show up to eight featured published products, falling back to the first available products if none are featured. Product cards link to detail pages and provide the Etsy handoff.
5.  Brand story: photography-led editorial section linking to About and Bespoke.
6.  Trust section: render only owner-approved Claims Register entries; if none are approved, use factual messaging about Etsy checkout, material details, and bespoke inquiries.
7.  Curated Instagram strip: show up to six manually managed images and a Follow on Instagram link when configured. This is not a live feed.
### 5.3 Catalog
- Filters: category, collection, metal/material, price range. Sort: featured, newest, price low→high, price high→low.
- Filter and sort state lives in the URL (shareable, back-button safe). Filtered/sorted URLs use canonical tags pointing at the unfiltered page.
- Pagination: numbered pages (SEO-friendly) or "Load more" that still exposes crawlable page links. 24 products per page default.
- Empty states for no results, with a reset-filters action.
- Product card: primary image (4:5), title, metal/material line, price label (see 5.6), optional badge (Featured / New), Shop on Etsy ↗ secondary action. Card body links to the product page; the Etsy CTA goes via /go/.
### 5.4 Product detail page
Content: title, gallery (1–8 images, zoom on desktop, swipe on mobile), description, metal type, material details, gemstone info, display price with basis label, customization notes, collections, related products (same category/collection, 4 items).
CTA: View & Buy on Etsy ↗, sticky on mobile. It links to /go/[slug] and opens in a new tab with rel="noopener". Beneath the CTA: "You'll complete your purchase securely on our Etsy store."
Unavailable state: if a product is flagged unavailable or its link is broken, show "Currently unavailable on Etsy" and a link to the shop, and replace the CTA. Never show a dead CTA.
### 5.5 Etsy redirect (`/go/[productSlug]`)
1.  Validate slug format (^[a-z0-9-]+$) and look up an active, published product.
2.  Read the stored Etsy URL; allowlist the host (www.etsy.com and regional subdomains of etsy.com, etsy.me only if the owner uses it) and require https. Revalidate at redirect time, not only at save time.
3.  Record the click server-side without delaying the redirect (fire-and-forget or queued).
4.  Append UTM parameters: utm_source=mks_website, utm_medium=product_catalog, utm_campaign=<placement> where placement is home_featured, collection, product_page, and so on. Do not overwrite existing query parameters.
5.  Return HTTP 302 (not 301) to the Etsy listing.
6.  Response headers: X-Robots-Tag: noindex, nofollow; robots.txt disallows /go/; Referrer-Policy: strict-origin-when-cross-origin.
7.  Unknown or inactive slug → 404 page with a link to the shop, never a redirect to an arbitrary location.
Security: the endpoint accepts only a slug, never a URL. Rate-limit per IP (e.g. 60 requests/minute). Known bots and prefetchers are excluded from click counts (user-agent and header heuristics, plus a bot flag stored on the row).
### 5.6 Currency and price display
- Supported display currencies are EUR and GBP. GBP is selected by the UK country signal unless the visitor has saved a preference; EUR is the default otherwise. The visitor can switch currency, and the choice is stored in a cookie.
- Products may store EUR and GBP prices independently. When only one currency is available, the other is derived using the ECB EUR/GBP reference rate, with a conservative fallback if the feed and cached rate are unavailable; converted values are labelled Indicative.
- Display the applicable Fixed, From, Indicative, or View price on Etsy basis. A FROM product retains its starting-price label when converted.
- Show the site-wide price note: "Prices shown are indicative. Final price, taxes, and shipping are confirmed at Etsy checkout."
- Store priceVerifiedAt and surface prices older than 90 days in admin follow-up. The Etsy checkout remains authoritative for final price, taxes, and shipping.
### 5.7 About
Brand identity, design philosophy, craftsmanship, materials and sourcing (only verified statements), quality standards, mission. Original photography only.
### 5.8 Bespoke and custom inquiry
Page sections: introduction, design inspiration, customization possibilities, materials and gemstone options (where available), inquiry process (3–4 steps with expected response time), CTA Discuss Your Design.

#### Inquiry form fields

| Field | Type | Required |
| --- | --- | --- |
| Full name | Text (max 100) | Yes |
| Email | Email | Yes |
| Country | Select (ISO list) | No |
| Jewelry type | Select | Yes |
| Budget range | Select (EUR/GBP bands) | No |
| Preferred material | Select | No |
| Reference images | Upload (up to 3; JPG, PNG, WebP, HEIC; 5 MB each) | No |
| Design description | Textarea (20–2000 chars) | Yes |
| Privacy consent | Checkbox linking the Privacy Policy | Yes |

#### Behavior and safeguards
- Server-side validation (Zod) mirrors client validation. Sanitize all text.
- Spam protection: Cloudflare Turnstile plus a honeypot field plus rate limiting (5 submissions/hour/IP).
- Uploads go directly to private storage via signed URLs; validate MIME type by content, not extension; strip EXIF/GPS metadata; no public URLs.
- On submit: save the inquiry (status NEW) and show an on-page confirmation with the expected reply time. When Resend is configured, send transactional notification and confirmation emails; inquiry capture must remain available if email delivery is not configured.
- Copy states clearly that an inquiry is not an order or a payment commitment.
### 5.9 Contact
Official Etsy shop link, Instagram link, verified business email, and the bespoke form (or a link to it). All values editable in Settings.
### 5.10 FAQ
Editable categories and Q&As (Orders & Payments, Shipping & Delivery, Materials & Quality, Custom Jewelry, Returns & Support). Rendered as an accordion with FAQPage structured data. Answers on shipping, returns, VAT, customs, and payment methods must mirror actual Etsy listing and seller policies, with a "last reviewed" date shown in the admin. Where a fact is uncertain, link to the Etsy shop policies instead of stating it.
### 5.11 Shipping page
Explains that shipping, duties, and tracking are handled in Etsy checkout, links to the Etsy shop policies, and states processing times only when verified.
## 6. Admin CMS
The authenticated admin is the operational workspace for catalog content, inquiries, site settings, and reporting. Admin access is server-authorized; public users cannot access private inquiry data or admin functions.
### 6.1 Access and roles
- Sign in with Supabase email/password authentication and complete TOTP MFA. Sessions are limited to eight hours.
- OWNER has full administrative access. EDITOR can manage permitted content but cannot change owner-only settings or access.
- Enforce authentication, MFA assurance, and role checks on the server for every protected page and action.
### 6.2 Products
Create and edit products, manage draft/published/archived state, and maintain title, unique slug, description, materials, gemstones, images, category, collections, featured order, price basis and EUR/GBP values, price verification date, customization notes, Etsy URL, and SEO fields.
- Publishing requires a title, unique slug, category, valid allowlisted HTTPS Etsy URL, price or View price on Etsy selection, SEO title and description, and an image with alt text and owner-confirmed rights.
- Generate an expiring one-hour preview link for draft products.
- Import an Etsy Shop Manager CSV as drafts, review row warnings, and update matching products by Etsy listing ID when re-imported.
- Product images are owner-managed; the system does not scrape Etsy images.
### 6.3 Collections and categories
Create and edit collections and categories, including image/banner, description, ordering, featured or published state, SEO fields, and product assignment. A product may belong to multiple collections and one category.
### 6.4 Etsy link health
- Validate Etsy URLs against the HTTPS host allowlist on save and again before redirecting.
- Admins can manually verify a listing link. Inconclusive or blocked checks do not automatically unpublish products; an admin can explicitly mark an item unavailable.
- A broken or unavailable listing must not expose a dead purchase CTA on the public product page.
### 6.5 Inquiries
List and search inquiries; manage NEW, IN_PROGRESS, REPLIED, CLOSED, and ARCHIVED statuses; add internal notes; access private attachments through short-lived signed URLs; and purge closed inquiries after the configured retention period (12 months by default).
### 6.6 Analytics
See Section 9. Provide available date-range reporting for page views and Etsy outbound clicks, including product performance and available country/referrer breakdowns, with CSV export. Report clicks as intent signals only; do not infer purchases.
### 6.7 Content, settings, and audit
- Manage FAQ categories and items, ordering, publication state, and review dates.
- Manage brand details, announcement bar, contact and Etsy links, Instagram handle and curated images, bespoke response-time copy, legal page Markdown, and claims register entries.
- The Claims Register gates public trust claims: only approved claims are displayed.
- Maintain an audit log of admin changes. OWNER-only settings and access controls must be protected by server-side role checks.
## 7. Data model

| Entity | Key fields |
| --- | --- |
| Product | `id`, `slug` (unique), `title`, `description`, `status`, `metal`, `materialDetails`, `gemstones`, `priceType`, `priceEUR`, `priceGBP`, `priceVerifiedAt`, `customizationNotes`, `etsyUrl`, `etsyListingId`, `linkStatus`, `linkCheckedAt`, `isFeatured`, `sortOrder`, SEO fields, `categoryId`, `deletedAt`, timestamps |
| ProductImage | `id`, `productId`, `url`, `publicId`, `alt`, focal point, `sortOrder`, `rightsConfirmed` |
| Category | `id`, `slug`, `name`, `description`, `imageUrl`, `sortOrder`, SEO fields, status |
| Collection | `id`, `slug`, `name`, `description`, `bannerUrl`, `isFeatured`, status, `sortOrder`, SEO fields |
| ProductCollection | `productId`, `collectionId`, `sortOrder` |
| ClickEvent | `id`, `productId`, `placement`, `country`, `referrerHost`, `deviceType`, `isBot`, `sessionHash`, `createdAt` |
| PageView | `id`, `path`, optional `productId`, `country`, `referrerHost`, `deviceType`, `sessionHash`, `createdAt` |
| Inquiry | `id`, name/email, country, jewelry type, budget range, material, description, status, consent fields, timestamps |
| InquiryAttachment | `id`, `inquiryId`, `storageKey`, MIME type, size |
| InquiryNote | `id`, `inquiryId`, `authorId`, body, `createdAt` |
| FAQ category/item | Category and question/answer content, order, status, review date |
| Setting | `key`, JSON `value` |
| AdminUser | Supabase user ID, role, `createdAt` |
| AuditLog | `id`, `userId`, action, entity, entity ID, change diff, `createdAt` |
Indexes: Product(slug), Product(status, sortOrder), ClickEvent(productId, createdAt), Inquiry(status, createdAt). Enable Supabase Row Level Security; public reads go only through server code or views limited to published rows; the admin and inquiry tables are never exposed to the anon key.
## 8. Technical architecture

### 8.1 Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js App Router 16, React 19, TypeScript | Server-rendered public site and protected admin experience |
| Styling | Tailwind CSS 4 | Tokens from Section 3, implemented in global styles |
| Database | PostgreSQL, Prisma ORM 7 | Supabase-hosted Postgres is the configured deployment model |
| Auth | Supabase Auth SSR | Email/password, TOTP MFA, and application roles |
| Images | Next.js Image | Owner-managed HTTPS image URLs; Cloudinary is optional |
| Email | Resend | Optional transactional inquiry notification and confirmation |
| Bot protection | Cloudflare Turnstile | Optional; honeypot and database rate limiting also apply |
| Analytics | First-party PageView and ClickEvent records | Optional Plausible or GA4 scripts; gated by consent |
| Hosting | Vercel-compatible Next.js deployment + Supabase | Confirm production regions, data residency, and processor terms |
| Monitoring | Application/server logs; optional Sentry | Depends on production configuration |
| Validation | Zod | Server-side validation for submitted and admin-managed data |
### 8.2 Rendering and caching
- Public catalog and content routes load published records from the database; unpublished and archived records are excluded from public listings and sitemap output.
- Admin and Etsy redirect routes are server-controlled. The redirect validates the stored destination at request time.
- FX reference rates and site settings may use server-side caching; if rate providers fail, use the defined fallback and keep the catalog available.
### 8.3 Environments and delivery
- The repository provides local development, production build, ESLint, TypeScript, Vitest, and Prisma migration commands. Browser automation and CI budget gates are not part of the current package scripts.
- Configure separate non-production and production data/services where available; never reuse production secrets in local development.
- Store credentials only in environment variables. Before launch, configure backups, monitoring, restore procedures, and incident ownership with the hosting providers.
- Maintain the README, environment setup guide, admin user guide, and operations runbook as the current handoff documentation.
## 9. Analytics and measurement

### Events
Page view, product view, collection view, filter used, Etsy CTA click (via `/go/`), bespoke form start, submit, submit error, and currency change.

### Measurement rules
- Etsy clicks are logged server-side in /go/, so they are accurate regardless of consent or ad blockers. They store no IP, no user ID, and a daily-rotating salted hash for session de-duplication.
- Country is derived from the edge geolocation header; the raw IP is never stored.
- Page-view and behavioral tracking beyond the server-side click log runs only after consent (or uses a cookieless tool that does not require consent).
- Product CTR = unique outbound clicks ÷ product page views in the selected range. Bot traffic excluded.
- Dashboards must label clicks as clicks. Purchases are never inferred.
## 10. SEO and discoverability
- Metadata: unique title/description per page (admin-editable for products, collections, categories); Open Graph and Twitter cards using the product's main image.
- Structured data (JSON-LD): Organization, WebSite, BreadcrumbList, CollectionPage, FAQPage, and Product on product pages (name, image, description, material, brand, and offers with price, currency, and the Etsy URL as the offer URL; only when a real price is set). Validate with Google's Rich Results Test.
- Technical: auto-generated sitemap.xml (published products, collections, categories, static pages), robots.txt (disallow /admin, /go/, /api/), canonical URLs, clean slugs, 301s when a slug changes (slug history table), custom 404.
- International: the current site is English-only. DE/FR routes, localized metadata, hreflang, and human-reviewed translations are future requirements, not current capabilities.
- Content: each product needs a unique description (≥80 words), meaningful alt text, and internal links to its category and collections. Avoid duplicating Etsy listing text verbatim; rewrite for the brand voice to avoid thin or duplicate content.
- Pinterest Rich Pins metadata is a future enhancement; keep image-led pages shareable.
## 11. Privacy and consent
- Cookie banner with equal-prominence Accept all / Reject all / Manage choices; no non-essential scripts load before consent; preferences can be changed from the footer at any time; consent is logged with a version.
- Essential cookies only by default: currency preference, consent record, admin session.
- Privacy Policy must cover: controller identity, data collected (inquiries, uploads, analytics), purposes and legal bases, processors (Supabase, Vercel, Cloudinary, Resend, Cloudflare), international transfers and safeguards, retention periods, and data-subject rights with a contact route.
- Inquiry data: collected only for responding to the request; retention per 6.5; deletion on request within 30 days; attachments private; access limited to admin users.
- Marketing emails (newsletter) are out of scope for v1. If added, use double opt-in.
## 12. Non-functional requirements
The targets below are release goals, not claims that the current deployment has been measured or certified against them.
### 12.1 Performance (mobile, 4G, 75th percentile)

| Metric | Target |
| --- | --- |
| LCP | ≤ 2.5 s |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |
| Lighthouse (Performance / SEO / Best Practices / Accessibility) | ≥ 90 each on home, collection, and product pages |
| Initial JS on a product page | ≤ 150 KB gzipped |
| Hero image | ≤ 200 KB served on mobile |
All images have explicit width/height or aspect-ratio. Only the hero and first row of product cards load eagerly; everything else is lazy.

### 12.2 Accessibility
WCAG 2.2 AA: keyboard navigation, visible focus, semantic landmarks, labeled form controls with inline errors, alt text on all meaningful images, color-independent states, 44px minimum touch targets, reduced-motion support. Test with axe, keyboard-only, and VoiceOver or NVDA before launch.
### 12.3 Security
- HTTPS everywhere with HSTS; strict CSP, X-Content-Type-Options, frame-ancestors 'none' on admin.
- Admin: MFA, RBAC, server-side authorization on every route and action, rate-limited login.
- Input validation and output encoding everywhere; parameterized queries via Prisma.
- CSRF protection on mutating routes; file upload hardening per 5.8.
- Dependency scanning (Dependabot) and secrets scanning in CI.
- Redirect hardening per 5.5.
### 12.4 Reliability and browser support
Target 99.9% availability; graceful fallbacks when analytics, FX, or image CDN calls fail (the site must render without them). Support the last two major versions of Chrome, Safari (including iOS), Firefox, and Edge.
## 13. Compliance and content integrity

### 13.1 Legal pages
- Impressum (required for sites targeting Germany/Austria): legal entity name, address, contact email and phone, and any registration or VAT ID where applicable. The owner must supply the details.
- Privacy Policy, Terms of Use, and Cookie Policy as above. Legal copy is editable in the admin; the owner is responsible for approval and review before publication.
- Have the final legal text reviewed by a qualified professional; this PRD is not legal advice.
### 13.2 Etsy and image rights
- Operate within Etsy's Terms of Use and API terms. Use brand-owned images uploaded by the owner. Do not scrape Etsy.
- If Etsy API access is later used (Phase 2), request only the scopes needed and comply with caching and attribution rules; include the required Etsy trademark attribution statement in the footer if applicable.
### 13.3 Claims register
Every trust claim published (hallmarking, certifications, ethical sourcing, insured shipping, lab-grown vs natural stones, metal purity, buyer protection, return window) must have an entry with: claim text, evidence/owner approval, date, and reviewer. Unverified claims are not published. Jewelry descriptions must state metal purity and gemstone type accurately (for example, 14K solid gold vs gold-plated vs vermeil), and must comply with applicable hallmarking and consumer-advertising rules in each target market.
## 14. Production content and asset readiness
The repository includes preview imagery and sample catalog content; these are not production-approved product claims or launch inventory. Before launch, the owner must provide or approve:
- Final logo and brand assets, hero imagery, category images, collection banners, and product photography with usage rights confirmed.
- The live catalog, with accurate descriptions, product images and alt text, categories, collections, Etsy listing URLs, and verified metal/gemstone details.
- Approved EUR/GBP prices or approval to show converted indicative values, with review dates.
- Final About, bespoke process, contact, and FAQ copy; shipping, tax, returns, and payment details must match the official Etsy shop.
- Legal entity/contact details and final Privacy Policy, Terms, Cookie Policy, and Impressum copy, reviewed by a qualified professional.
- Business email, official Etsy URL, Instagram URL/handle, and any curated Instagram images to publish.
- Evidence and owner approval for every public trust claim.
## 15. Delivery plan

### Current product baseline — implemented in repository
Editorial storefront and public catalog; category/collection/product routes; EUR/GBP price display; allowlisted Etsy checkout redirect with click logging; bespoke inquiry flow; consent controls; SEO and legal-content routes; and an authenticated admin for catalog, CSV import, inquiries, settings, claims, analytics, and audit history. Production deployment, content approval, integrations, and launch operations must be verified separately.
### Phase 2 — Optimize (subject to owner approval and feasibility)
DE/FR localization, scheduled link-health checks, Etsy API read-only sync if approved, newsletter with double opt-in, Pinterest catalog feed, and experiments on homepage/CTA copy.
### Phase 3 — Expand
Additional currencies, gift guides and editorial journal, size and ring-guide tools, review/testimonial display with verified sources.
## 16. Release acceptance criteria
These criteria define expected behavior; they are not marked as passed merely because related code exists.
1.  A visitor can go from home → category → product → Etsy listing in ≤4 clicks on mobile, and the browser lands on the matching Etsy listing page.
2.  /go/[slug] redirects only to allowlisted Etsy URLs; tampered, unknown, or inactive slugs return 404; a test suite proves no user-supplied URL is ever followed.
3.  Each outbound click creates exactly one non-bot ClickEvent and the redirect completes in <300 ms server time at p95.
4.  No page contains a cart, checkout, or wording implying on-site purchase; every price shows a basis label and the indicative-price note.
5.  The owner can, without developer help: add a product via form and via CSV, publish it, add it to two collections, change its Etsy URL, and see it live within 60 seconds.
6.  Draft, archived, and unpublished items never appear on the public site, sitemap, or search results.
7.  Bespoke form: valid submissions create an inquiry and send both emails; invalid files, oversized files, and bot submissions are rejected; attachments are inaccessible without admin auth.
8.  Admin routes are inaccessible when logged out or without MFA; role restrictions enforced server-side.
9.  Performance and accessibility targets in Section 12 met on home, a collection, and a product page; zero critical axe violations.
10.  Cookie banner blocks non-essential scripts until consent; "Reject all" is as easy as "Accept all".
11.  Structured data validates; sitemap and robots work; every public page has a unique title and description.
12.  Production backups and a restore test are in place; monitoring and incident alerts have named owners.
## 17. Production readiness, risks, and assumptions

### 17.1 Owner and deployment confirmations

| # | Confirmation | Owner |
| --- | --- | --- |
| 1 | Production domain, DNS, and registrar access are confirmed | Owner |
| 2 | Legal entity/contact details and qualified review of legal copy are complete | Owner |
| 3 | Launch catalog and rights-cleared product photography are approved | Owner |
| 4 | Per-product pricing and use of converted indicative prices are approved | Owner |
| 5 | Evidence and approval are recorded for each public trust claim | Owner |
| 6 | Production analytics provider, consent behavior, and environment settings are selected | Owner + Dev |
| 7 | Etsy listing use of `etsy.me` and whether that host is enabled are confirmed | Owner |
| 8 | Business contact details and bespoke response-time copy are approved | Owner |
| 9 | Production hosting/database region, backup policy, monitoring, and incident owner are confirmed | Owner + Dev |
### 17.2 Risks

| Risk | Mitigation |
| --- | --- |
| Prices drift from Etsy | Verified-date flags, indicative labeling, quarterly price audit, optional API sync in Phase 2 |
| Etsy blocks automated link checks | Treat failures as inconclusive; manual verification; never auto-unpublish |
| Duplicate-content or thin-content SEO penalty | Unique descriptions, canonical tags, editorial content |
| Unsubstantiated claims create legal exposure | Claims Register with owner sign-off |
| Inflated click data from bots | Bot filtering and server-side de-duplication |
| Owner overwhelmed by data entry | CSV import, bulk actions, admin guide |
| Image licensing issues | Rights confirmation and owner-managed assets |
### 17.3 Assumptions
The owner controls the Etsy shop and holds rights to all imagery; launch is English-only; traffic stays below ~100k visits/month in year one (within standard Vercel/Supabase tiers); Etsy remains the sole checkout.