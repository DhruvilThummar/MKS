"use client";

import { useState } from "react";
import { saveSettingsAction } from "@/app/admin/actions";
import type { SiteSettings } from "@/lib/settings";
import { SocialLinksEditor } from "./social-links-editor";

const fieldClass =
  "mt-1.5 min-h-10 w-full border border-border bg-bg px-3 py-2 text-sm text-text";

export function SettingsEditor({ initial }: { initial: SiteSettings }) {
  const [form, setForm] = useState<SiteSettings>(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await saveSettingsAction(form);
      setMessage(res.ok ? "Settings saved." : res.error || "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl">Site Settings &amp; Compliance</h1>
          <p className="mt-1 text-xs text-text-muted">
            Owner-only controls for brand metadata, Claims Register, legal pages, and tracking.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="min-h-10 bg-text px-6 text-xs font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save All Settings"}
        </button>
      </div>

      {message && (
        <p className="border border-border bg-surface-alt p-4 text-xs text-text">
          {message}
        </p>
      )}

      <section className="grid gap-6 border border-border bg-bg p-6 sm:grid-cols-2 text-xs">
        <h2 className="font-serif text-2xl sm:col-span-2">Brand &amp; Storefront</h2>
        <label className="block font-medium">
          Brand Name
          <input
            className={fieldClass}
            value={form.brandName}
            onChange={(e) => setForm({ ...form, brandName: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Hero Tagline
          <input
            className={fieldClass}
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          />
        </label>
        <label className="block font-medium sm:col-span-2">
          Footer Supporting Line
          <input
            className={fieldClass}
            value={form.supportingLine}
            onChange={(e) => setForm({ ...form, supportingLine: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Contact Email
          <input
            type="email"
            className={fieldClass}
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Official Etsy Shop URL
          <input
            type="url"
            className={fieldClass}
            value={form.etsyShopUrl}
            onChange={(e) => setForm({ ...form, etsyShopUrl: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Instagram Handle
          <input
            className={fieldClass}
            value={form.instagramHandle}
            onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Instagram URL
          <input
            type="url"
            className={fieldClass}
            value={form.instagramUrl}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Bespoke Response Time
          <input
            className={fieldClass}
            value={form.bespokeResponseTime}
            onChange={(e) => setForm({ ...form, bespokeResponseTime: e.target.value })}
          />
        </label>
        <label className="block font-medium">
          Default Currency
          <select
            className={fieldClass}
            value={form.defaultCurrency}
            onChange={(e) =>
              setForm({
                ...form,
                defaultCurrency: e.target.value === "GBP" ? "GBP" : "EUR",
              })
            }
          >
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>
        </label>
        <label className="block font-medium">
          Analytics Mode
          <select
            className={fieldClass}
            value={form.analyticsMode}
            onChange={(e) =>
              setForm({
                ...form,
                analyticsMode:
                  e.target.value === "cookieless" ? "cookieless" : "consent_only",
              })
            }
          >
            <option value="consent_only">Consent-only (requires Accept/Analytics consent)</option>
            <option value="cookieless">Cookieless aggregate (respects opt-out)</option>
          </select>
        </label>
        <label className="block font-medium">
          Closed Inquiry Retention (months)
          <input
            type="number"
            min={1}
            max={60}
            className={fieldClass}
            value={form.inquiryRetentionMonths}
            onChange={(e) =>
              setForm({
                ...form,
                inquiryRetentionMonths: Number(e.target.value) || 12,
              })
            }
          />
        </label>
        <label className="flex items-center gap-2 font-medium sm:col-span-2">
          <input
            type="checkbox"
            checked={form.allowEtsyMe}
            onChange={(e) => setForm({ ...form, allowEtsyMe: e.target.checked })}
            className="size-4 accent-text"
          />
          Allow etsy.me shortlinks in /go/ allowlist (enable only if Etsy Shop uses etsy.me URLs)
        </label>
      </section>

      <section className="grid gap-4 border border-border bg-bg p-6 text-xs">
        <h2 className="font-serif text-2xl">Announcement Bar</h2>
        <label className="flex items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={form.announcement.enabled}
            onChange={(e) =>
              setForm({
                ...form,
                announcement: { ...form.announcement, enabled: e.target.checked },
              })
            }
            className="size-4 accent-text"
          />
          Show announcement bar
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <input
            placeholder="Announcement text"
            className={fieldClass}
            value={form.announcement.text}
            onChange={(e) =>
              setForm({
                ...form,
                announcement: { ...form.announcement, text: e.target.value },
              })
            }
          />
          <input
            placeholder="Link text"
            className={fieldClass}
            value={form.announcement.linkText}
            onChange={(e) =>
              setForm({
                ...form,
                announcement: { ...form.announcement, linkText: e.target.value },
              })
            }
          />
          <input
            placeholder="Link href (e.g. /shipping)"
            className={fieldClass}
            value={form.announcement.linkHref}
            onChange={(e) =>
              setForm({
                ...form,
                announcement: { ...form.announcement, linkHref: e.target.value },
              })
            }
          />
        </div>
      </section>

      <section className="space-y-4 border border-border bg-bg p-6 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl">Claims Register (Trust Section)</h2>
            <p className="text-text-muted">
              Only approved claims with recorded evidence and reviewer sign-off are published on the site.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                claimsRegister: [
                  ...form.claimsRegister,
                  {
                    id: `claim-${Date.now()}`,
                    claimText: "",
                    evidence: "",
                    reviewer: "",
                    reviewedAt: new Date().toISOString().slice(0, 10),
                    approved: false,
                  },
                ],
              })
            }
            className="min-h-9 border border-border px-3 font-medium hover:border-text"
          >
            + Add Claim
          </button>
        </div>

        {form.claimsRegister.map((claim, idx) => (
          <div key={claim.id} className="grid gap-3 border border-border bg-surface-alt p-4 sm:grid-cols-2">
            <input
              placeholder="Claim text"
              className={fieldClass}
              value={claim.claimText}
              onChange={(e) => {
                const next = [...form.claimsRegister];
                next[idx] = { ...claim, claimText: e.target.value };
                setForm({ ...form, claimsRegister: next });
              }}
            />
            <input
              placeholder="Evidence / owner approval"
              className={fieldClass}
              value={claim.evidence}
              onChange={(e) => {
                const next = [...form.claimsRegister];
                next[idx] = { ...claim, evidence: e.target.value };
                setForm({ ...form, claimsRegister: next });
              }}
            />
            <input
              placeholder="Reviewer"
              className={fieldClass}
              value={claim.reviewer}
              onChange={(e) => {
                const next = [...form.claimsRegister];
                next[idx] = { ...claim, reviewer: e.target.value };
                setForm({ ...form, claimsRegister: next });
              }}
            />
            <div className="flex items-center justify-between gap-3 pt-2">
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={claim.approved}
                  onChange={(e) => {
                    const next = [...form.claimsRegister];
                    next[idx] = { ...claim, approved: e.target.checked };
                    setForm({ ...form, claimsRegister: next });
                  }}
                  className="size-4 accent-text"
                />
                Approved for public site
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    claimsRegister: form.claimsRegister.filter((_, i) => i !== idx),
                  })
                }
                className="underline"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border border-border bg-bg p-6 text-xs">
        <div>
          <h2 className="font-serif text-2xl">
            Social Media Channels ({form.socialLinks.length})
          </h2>
          <p className="mt-1 text-text-muted">
            Manage Pinterest, Facebook, Instagram, TikTok, YouTube, WhatsApp, and any custom social links displayed across your homepage, footer, and contact page.
          </p>
        </div>
        <SocialLinksEditor
          links={form.socialLinks}
          onChange={(nextLinks) => setForm({ ...form, socialLinks: nextLinks })}
        />
      </section>

      <section className="space-y-4 border border-border bg-bg p-6 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Curated Instagram Strip (6–12 images)</h2>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                instagramImages: [
                  ...form.instagramImages,
                  { url: "", alt: "", href: "" },
                ],
              })
            }
            className="min-h-9 border border-border px-3 font-medium hover:border-text"
          >
            + Add Image
          </button>
        </div>
        {form.instagramImages.map((img, idx) => (
          <div key={idx} className="grid gap-3 border border-border bg-surface-alt p-3 sm:grid-cols-3">
            <input
              placeholder="HTTPS Image URL"
              className={fieldClass}
              value={img.url}
              onChange={(e) => {
                const next = [...form.instagramImages];
                next[idx] = { ...img, url: e.target.value };
                setForm({ ...form, instagramImages: next });
              }}
            />
            <input
              placeholder="Alt text"
              className={fieldClass}
              value={img.alt}
              onChange={(e) => {
                const next = [...form.instagramImages];
                next[idx] = { ...img, alt: e.target.value };
                setForm({ ...form, instagramImages: next });
              }}
            />
            <div className="flex items-center gap-2">
              <input
                placeholder="Post URL (optional)"
                className={fieldClass}
                value={img.href ?? ""}
                onChange={(e) => {
                  const next = [...form.instagramImages];
                  next[idx] = { ...img, href: e.target.value };
                  setForm({ ...form, instagramImages: next });
                }}
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    instagramImages: form.instagramImages.filter((_, i) => i !== idx),
                  })
                }
                className="mt-1 underline"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border border-border bg-bg p-6 text-xs">
        <h2 className="font-serif text-2xl">Legal Pages (Markdown)</h2>
        <label className="block font-medium">
          Last Updated Date
          <input
            type="date"
            className={fieldClass}
            value={form.legal.lastUpdated}
            onChange={(e) =>
              setForm({
                ...form,
                legal: { ...form.legal, lastUpdated: e.target.value },
              })
            }
          />
        </label>
        {(
          [
            ["impressumMarkdown", "Impressum (DE/AT)"],
            ["privacyPolicyMarkdown", "Privacy Policy"],
            ["termsMarkdown", "Terms of Use"],
            ["cookiePolicyMarkdown", "Cookie Policy"],
          ] as const
        ).map(([field, label]) => (
          <label key={field} className="block font-medium">
            {label}
            <textarea
              rows={5}
              className={fieldClass}
              value={form.legal[field]}
              onChange={(e) =>
                setForm({
                  ...form,
                  legal: { ...form.legal, [field]: e.target.value },
                })
              }
            />
          </label>
        ))}
      </section>
    </form>
  );
}
