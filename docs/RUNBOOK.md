# Operations & Recovery Runbook

## 1. Secret Rotation

1. Generate new 32+ character random secrets for:
   - `RATE_LIMIT_SECRET`
   - `ANALYTICS_HASH_SECRET`
   - `DRAFT_PREVIEW_SECRET`
2. Update environment variables in Vercel (Production + Preview) and redeploy.
   - Rotating `RATE_LIMIT_SECRET` resets active minute/hour rate-limit buckets cleanly.
   - Rotating `ANALYTICS_HASH_SECRET` rotates future daily session hashes without affecting historical `ClickEvent` rows.
   - Rotating `DRAFT_PREVIEW_SECRET` invalidates any previously generated draft preview links immediately.
3. For Supabase (`SUPABASE_SERVICE_ROLE_KEY`), Resend (`RESEND_API_KEY`), or Cloudinary (`CLOUDINARY_API_SECRET`), generate a new key in the provider dashboard, update Vercel env vars, redeploy, then revoke the old key.

## 2. Database Backups & Restore Verification

- Supabase Postgres daily backups and Point-in-Time Recovery (PITR) must be enabled in the EU Supabase project.
- **Pre-launch & Quarterly Restore Test**:
  1. Restore the latest daily snapshot into a staging Supabase project (or temporary branch).
  2. Verify row counts across `Product`, `Category`, `Collection`, `Inquiry`, `Setting`, and `AuditLog`.
  3. Point a preview deployment at the restored DB and verify `/shop`, `/products/[slug]`, and `/admin` load without schema errors.
  4. Document the restore test timestamp and outcome in the team log.

## 3. Incident Response

- **Broken / Compromised Etsy Redirect**: Check `/admin/audit-log` for recent `etsyUrl` edits and inspect `Product.etsyUrl`. Note that `/go/[productSlug]` enforces HTTPS `etsy.com` host allowlisting at request time and never follows arbitrary URLs.
- **Suspected Admin Account Compromise**: Remove the user's UUID from `"AdminUser"` and disable the user in Supabase Auth immediately, then rotate `SUPABASE_SERVICE_ROLE_KEY`.
- **Data Subject Erasure Request (GDPR)**: Search `/admin/inquiries` by customer email, delete any associated storage objects in `inquiry-attachments`, and delete the `Inquiry` row within 30 days.
