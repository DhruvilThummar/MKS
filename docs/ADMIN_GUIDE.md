# MKS Fine Jewelry — Admin User Guide

## Signing In

1. Visit `/admin/login`.
2. Enter your email and password.
3. On first login, scan the TOTP QR code using an authenticator app (1Password, Google Authenticator, or Authy) and enter the 6-digit code.
4. Sessions remain valid for up to 8 hours.

## Managing Products

- **Create / Edit (`/admin/products`)**: Fill in title, slug, ≥80-word brand-voice description, metal, materials, gemstones, EUR/GBP pricing, Etsy listing URL, category, collections, and SEO title/description.
- **Publish Validation**: A product cannot be switched to `PUBLISHED` without a title, unique slug, primary category, allowlisted HTTPS Etsy URL, price (or `View price on Etsy`), SEO title & description, and at least one image with alt text and **owner rights confirmed**.
- **Draft Preview**: Click **Generate Draft Preview Link** to share an expiring 1-hour preview link before publishing.
- **Price Verification**: Click **Mark price verified today** when reviewing EUR/GBP prices. Prices unverified for >90 days appear under **Needs Attention**.
- **Etsy Link Health**: Click **Verify link** inside any product editor. Because Etsy can throttle automated requests (`403`/`429`), inconclusive checks never auto-unpublish a product. Use **Mark currently unavailable on Etsy** if an item is temporarily sold out.

## Bulk CSV Import (`/admin/products/import`)

1. Export your listings CSV from Etsy Shop Manager.
2. Upload the CSV file and confirm column mappings (Title, Description, Price, Currency, Etsy URL, Listing ID, Metal, Category, Images).
3. Review warnings (e.g. missing images or categories) and click **Import rows as Drafts**.
4. Re-importing updates existing rows matched by `etsyListingId` without creating duplicates.

## Bespoke Inquiries (`/admin/inquiries`)

- Filter by status (`NEW`, `IN_PROGRESS`, `REPLIED`, `CLOSED`, `ARCHIVED`) or search by keyword.
- Reference images are stored privately and opened via short-lived 60-second signed links.
- Closed inquiries older than the configured retention period (default 12 months) can be purged via **Purge Expired Closed Inquiries**.

## Settings, Claims Register & Legal Pages (`/admin/settings`, Owner only)

- Update announcement bar, contact email, Etsy storefront URL, Instagram strip images, bespoke response time, and Markdown legal copy (`Impressum`, `Privacy Policy`, `Terms`, `Cookie Policy`).
- Use the **Claims Register** to record evidence and reviewer sign-off for any trust statement before approving it for public display.
