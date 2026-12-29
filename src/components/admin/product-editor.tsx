"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  duplicateProductAction,
  generateDraftPreviewUrlAction,
  saveProductAction,
  type ProductFormPayload,
} from "@/app/admin/actions";
import { AdminImageField } from "@/components/admin/admin-image-field";
import { dedupeInFlight } from "@/lib/async-utils";
import { isPriceStale } from "@/lib/currency";
import { extractEtsyListingId } from "@/lib/etsy";
import { slugify } from "@/lib/security";

export type CategoryOption = { id: string; name: string };
export type CollectionOption = { id: string; name: string };

export type InitialProductState = ProductFormPayload & {
  linkStatus?: string | null;
  linkCheckedAt?: string | null;
  priceVerifiedAt?: string | null;
};

const fieldClass =
  "mt-1.5 min-h-11 w-full border border-border bg-bg px-3 py-2 text-sm text-text focus:border-text focus:outline-none";

export function ProductEditor({
  initial,
  categories,
  collections,
}: {
  initial: InitialProductState;
  categories: CategoryOption[];
  collections: CollectionOption[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProductFormPayload>(initial);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [fetchingEtsy, setFetchingEtsy] = useState(false);
  const savingRef = useRef(false);
  const verifyingRef = useRef(false);
  const fetchingRef = useRef(false);
  const [etsyNotice, setEtsyNotice] = useState<string | null>(null);
  const [linkInfo, setLinkInfo] = useState<{
    status: string | null;
    checkedAt: string | null;
    message?: string;
  }>({
    status: initial.linkStatus ?? null,
    checkedAt: initial.linkCheckedAt ?? null,
  });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const wordCount = form.description.trim()
    ? form.description.trim().split(/\s+/).length
    : 0;

  const stalePrice =
    form.priceType !== "ON_ETSY" && isPriceStale(initial.priceVerifiedAt);

  function updateField<K extends keyof ProductFormPayload>(
    key: K,
    value: ProductFormPayload[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function addImageRow() {
    if (form.images.length >= 8) return;
    updateField("images", [
      ...form.images,
      {
        url: "",
        alt: form.title || "",
        focalX: 0.5,
        focalY: 0.5,
        rightsConfirmed: false,
      },
    ]);
  }

  function moveImage(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= form.images.length) return;
    const next = [...form.images];
    [next[index], next[target]] = [next[target], next[index]];
    updateField("images", next);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const result = await saveProductAction(form);
      if (!result.ok) {
        setError(result.error ?? "Could not save product.");
      } else {
        setSuccess("Product saved.");
        if (!initial.id && result.id) {
          router.push(`/admin/products/${result.id}`);
        } else {
          router.refresh();
        }
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function handleFetchFromEtsy() {
    const cleanUrl = form.etsyUrl.trim();
    if (!cleanUrl) {
      setError("Paste an Etsy listing URL first.");
      return;
    }
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setFetchingEtsy(true);
    setError(null);
    setEtsyNotice(null);
    try {
      const { ok, data } = await dedupeInFlight(
        `etsy-fetch:${cleanUrl}`,
        async () => {
          const res = await fetch("/api/admin/etsy/fetch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: cleanUrl }),
          });
          const body = (await res.json()) as {
            error?: string;
            etsyListingId?: string | null;
            title?: string | null;
            slug?: string | null;
            description?: string | null;
            imageUrl?: string | null;
            priceAmount?: number | null;
            priceCurrency?: string | null;
            message?: string;
          };
          return { ok: res.ok, data: body };
        },
        { ttlMs: 10_000 },
      );
      if (!ok) {
        setError(data.error ?? "Could not parse Etsy link.");
        return;
      }

      setForm((prev) => {
        const nextTitle = prev.title || data.title || "";
        const nextSlug = prev.slug || data.slug || (nextTitle ? slugify(nextTitle) : "");
        const nextDesc = prev.description || data.description || "";
        const nextImages =
          prev.images.length === 0 && data.imageUrl
            ? [
                {
                  url: data.imageUrl,
                  alt: nextTitle || "MKS Fine Jewelry piece",
                  focalX: 0.5,
                  focalY: 0.5,
                  rightsConfirmed: false,
                },
              ]
            : prev.images;

        const nextPriceEUR =
          prev.priceEUR === null &&
          data.priceAmount &&
          data.priceCurrency === "EUR"
            ? data.priceAmount
            : prev.priceEUR;
        const nextPriceGBP =
          prev.priceGBP === null &&
          data.priceAmount &&
          data.priceCurrency === "GBP"
            ? data.priceAmount
            : prev.priceGBP;
        const nextPriceType =
          prev.priceType === "ON_ETSY" && (nextPriceEUR !== null || nextPriceGBP !== null)
            ? "FIXED"
            : prev.priceType;

        return {
          ...prev,
          title: nextTitle,
          slug: nextSlug,
          description: nextDesc,
          etsyListingId: prev.etsyListingId || data.etsyListingId || "",
          seoTitle: prev.seoTitle || nextTitle,
          seoDescription: prev.seoDescription || nextDesc.slice(0, 160),
          priceType: nextPriceType,
          priceEUR: nextPriceEUR,
          priceGBP: nextPriceGBP,
          images: nextImages,
        };
      });

      if (data.message) {
        setEtsyNotice(data.message);
      }
    } finally {
      fetchingRef.current = false;
      setFetchingEtsy(false);
    }
  }

  async function handleVerifyLink() {
    if (!initial.id || verifyingRef.current) return;
    verifyingRef.current = true;
    setVerifying(true);
    setError(null);
    try {
      const data = await dedupeInFlight(
        `verify-link:${initial.id}`,
        async () => {
          const res = await fetch(`/api/admin/products/${initial.id}/verify-link`, {
            method: "POST",
          });
          return (await res.json()) as {
            linkStatus?: string;
            linkCheckedAt?: string;
            message?: string;
          };
        },
        { ttlMs: 5_000 },
      );
      setLinkInfo({
        status: data.linkStatus ?? "INCONCLUSIVE",
        checkedAt: data.linkCheckedAt ?? new Date().toISOString(),
        message: data.message,
      });
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }

  async function handlePreview() {
    const result = await generateDraftPreviewUrlAction(form.slug);
    if (result.error) {
      setError(result.error);
    } else if (result.url) {
      setPreviewUrl(result.url);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl">
            {initial.id ? "Edit Product" : "New Product"}
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            {initial.id ? `Slug: /products/${form.slug}` : "Create a new curated catalog piece"}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {initial.id && (
            <>
              <button
                type="button"
                onClick={handlePreview}
                className="min-h-10 border border-border px-4 text-xs font-medium hover:border-text"
              >
                Generate Draft Preview Link
              </button>
              <button
                type="button"
                onClick={() => duplicateProductAction(initial.id!)}
                className="min-h-10 border border-border px-4 text-xs font-medium hover:border-text"
              >
                Duplicate
              </button>
            </>
          )}
          <button
            type="submit"
            disabled={saving}
            className="min-h-10 bg-text px-6 text-xs font-medium text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Product"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="border border-text bg-surface-alt p-4 text-sm text-text">
          {error}
        </p>
      )}

      {success && (
        <p className="border border-border bg-surface-alt p-4 text-sm text-text">
          {success}
        </p>
      )}

      {previewUrl && (
        <div className="border border-border bg-surface-alt p-4 text-xs">
          Signed draft preview (valid 1 hour):{" "}
          <a href={previewUrl} target="_blank" rel="noopener" className="underline">
            {previewUrl}
          </a>
        </div>
      )}

      {/* Prominent Etsy Link Quick-Fill Bar */}
      <div className="border border-border bg-surface-alt p-5 text-xs">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 font-medium sm:min-w-[260px]">
            Etsy Listing Link *
            <input
              type="url"
              placeholder="https://www.etsy.com/listing/..."
              className={fieldClass}
              value={form.etsyUrl}
              onChange={(e) => {
                const nextUrl = e.target.value;
                const autoId = extractEtsyListingId(nextUrl);
                setForm((prev) => ({
                  ...prev,
                  etsyUrl: nextUrl,
                  etsyListingId: prev.etsyListingId || autoId || "",
                }));
              }}
            />
          </label>
          <button
            type="button"
            disabled={fetchingEtsy || !form.etsyUrl.trim()}
            onClick={handleFetchFromEtsy}
            className="min-h-11 bg-text px-5 text-xs font-medium text-white disabled:opacity-40"
          >
            {fetchingEtsy ? "Fetching..." : "Fetch Details from Etsy Link"}
          </button>
          {form.etsyUrl && (
            <a
              href={form.etsyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center border border-border bg-bg px-4 text-xs font-medium hover:border-text"
            >
              Open Etsy ↗
            </a>
          )}
        </div>
        {etsyNotice && (
          <p className="mt-2.5 text-text-muted">{etsyNotice}</p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className="border border-border bg-bg p-6 space-y-4">
            <h2 className="font-serif text-2xl">Core Details</h2>

            <label className="block text-xs font-medium">
              Title *
              <input
                type="text"
                required
                className={fieldClass}
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title,
                    slug: initial.id ? prev.slug : slugify(title),
                  }));
                }}
              />
            </label>

            <label className="block text-xs font-medium">
              URL Slug *
              <input
                type="text"
                required
                className={fieldClass}
                value={form.slug}
                onChange={(e) => updateField("slug", e.target.value)}
              />
            </label>

            <div>
              <label className="block text-xs font-medium">
                Description (recommended ≥ 80 words in brand voice)
                <textarea
                  rows={6}
                  className={fieldClass}
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                />
              </label>
              <p className="mt-1 text-xs text-text-muted">
                Word count: {wordCount} {wordCount < 80 ? "(aim for 80+ unique words for SEO)" : "✓"}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium">
                Metal type
                <input
                  type="text"
                  placeholder="e.g. 14K Solid Yellow Gold"
                  className={fieldClass}
                  value={form.metal}
                  onChange={(e) => updateField("metal", e.target.value)}
                />
              </label>
              <label className="block text-xs font-medium">
                Gemstones
                <input
                  type="text"
                  placeholder="e.g. Natural diamond, 0.25 ct"
                  className={fieldClass}
                  value={form.gemstones}
                  onChange={(e) => updateField("gemstones", e.target.value)}
                />
              </label>
            </div>

            <label className="block text-xs font-medium">
              Material details
              <input
                type="text"
                className={fieldClass}
                value={form.materialDetails}
                onChange={(e) => updateField("materialDetails", e.target.value)}
              />
            </label>

            <label className="block text-xs font-medium">
              Customization notes
              <input
                type="text"
                className={fieldClass}
                value={form.customizationNotes}
                onChange={(e) => updateField("customizationNotes", e.target.value)}
              />
            </label>
          </div>

          <div className="border border-border bg-bg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Images (up to 8)</h2>
              <button
                type="button"
                onClick={addImageRow}
                disabled={form.images.length >= 8}
                className="min-h-9 border border-border px-3 text-xs font-medium hover:border-text disabled:opacity-40"
              >
                + Add Image
              </button>
            </div>

            {form.images.length === 0 && (
              <p className="text-xs text-text-muted">
                Add at least one image with alt text and confirmed rights before publishing.
              </p>
            )}

            {form.images.map((img, idx) => (
              <div key={idx} className="space-y-3 border border-border bg-surface-alt p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Image {idx + 1}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => moveImage(idx, -1)} className="underline">
                      Up
                    </button>
                    <button type="button" onClick={() => moveImage(idx, 1)} className="underline">
                      Down
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          "images",
                          form.images.filter((_, i) => i !== idx),
                        )
                      }
                      className="underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <AdminImageField
                  label="Product Photo"
                  value={img.url}
                  aspectClass="aspect-[4/5]"
                  onChange={(url) => {
                    const next = [...form.images];
                    next[idx] = { ...img, url };
                    updateField("images", next);
                  }}
                />
                <label className="block">
                  Alt text *
                  <input
                    type="text"
                    className={fieldClass}
                    value={img.alt}
                    onChange={(e) => {
                      const next = [...form.images];
                      next[idx] = { ...img, alt: e.target.value };
                      updateField("images", next);
                    }}
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    Focal X (0–1)
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="1"
                      className={fieldClass}
                      value={img.focalX}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...img, focalX: Number(e.target.value) || 0.5 };
                        updateField("images", next);
                      }}
                    />
                  </label>
                  <label className="block">
                    Focal Y (0–1)
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="1"
                      className={fieldClass}
                      value={img.focalY}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[idx] = { ...img, focalY: Number(e.target.value) || 0.5 };
                        updateField("images", next);
                      }}
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={img.rightsConfirmed}
                    onChange={(e) => {
                      const next = [...form.images];
                      next[idx] = { ...img, rightsConfirmed: e.target.checked };
                      updateField("images", next);
                    }}
                    className="size-4 accent-text"
                  />
                  Owner image rights confirmed (brand-owned asset, no unauthorized scraping)
                </label>
              </div>
            ))}
          </div>

          <div className="border border-border bg-bg p-6 space-y-4">
            <h2 className="font-serif text-2xl">SEO Metadata</h2>
            <label className="block text-xs font-medium">
              SEO Title *
              <input
                type="text"
                className={fieldClass}
                value={form.seoTitle}
                onChange={(e) => updateField("seoTitle", e.target.value)}
              />
            </label>
            <label className="block text-xs font-medium">
              SEO Description *
              <textarea
                rows={3}
                className={fieldClass}
                value={form.seoDescription}
                onChange={(e) => updateField("seoDescription", e.target.value)}
              />
            </label>
            <label className="block text-xs font-medium">
              Canonical Slug override (optional)
              <input
                type="text"
                className={fieldClass}
                value={form.canonicalSlug}
                onChange={(e) => updateField("canonicalSlug", e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="space-y-6">
          <div className="border border-border bg-surface-alt p-6 space-y-4">
            <h2 className="font-serif text-2xl">Publishing &amp; Organization</h2>
            <label className="block text-xs font-medium">
              Status
              <select
                className={fieldClass}
                value={form.status}
                onChange={(e) =>
                  updateField(
                    "status",
                    e.target.value as ProductFormPayload["status"],
                  )
                }
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>

            <label className="block text-xs font-medium">
              Primary Category *
              <select
                className={fieldClass}
                value={form.categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className="space-y-2 text-xs">
              <legend className="font-medium">Collections</legend>
              {collections.map((col) => (
                <label key={col.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.collectionIds.includes(col.id)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...form.collectionIds, col.id]
                        : form.collectionIds.filter((id) => id !== col.id);
                      updateField("collectionIds", next);
                    }}
                    className="size-4 accent-text"
                  />
                  {col.name}
                </label>
              ))}
            </fieldset>

            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => updateField("isFeatured", e.target.checked)}
                className="size-4 accent-text"
              />
              Featured on homepage
            </label>

            <label className="block text-xs font-medium">
              Sort order
              <input
                type="number"
                className={fieldClass}
                value={form.sortOrder}
                onChange={(e) => updateField("sortOrder", Number(e.target.value) || 0)}
              />
            </label>
          </div>

          <div className="border border-border bg-surface-alt p-6 space-y-4">
            <h2 className="font-serif text-2xl">Indicative Pricing</h2>
            <label className="block text-xs font-medium">
              Price Basis
              <select
                className={fieldClass}
                value={form.priceType}
                onChange={(e) =>
                  updateField(
                    "priceType",
                    e.target.value as ProductFormPayload["priceType"],
                  )
                }
              >
                <option value="FIXED">Fixed</option>
                <option value="FROM">From (starting price)</option>
                <option value="ON_ETSY">View price on Etsy</option>
              </select>
            </label>

            {form.priceType !== "ON_ETSY" && (
              <>
                <label className="block text-xs font-medium">
                  Price (EUR)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className={fieldClass}
                    value={form.priceEUR ?? ""}
                    onChange={(e) =>
                      updateField(
                        "priceEUR",
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </label>
                <label className="block text-xs font-medium">
                  Price (GBP — leave blank to derive via ECB rate)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className={fieldClass}
                    value={form.priceGBP ?? ""}
                    onChange={(e) =>
                      updateField(
                        "priceGBP",
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                  />
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={form.markPriceVerified}
                    onChange={(e) =>
                      updateField("markPriceVerified", e.target.checked)
                    }
                    className="size-4 accent-text"
                  />
                  Mark price verified today
                </label>
                {stalePrice && (
                  <p className="text-xs text-text-muted">
                    Price needs verification (unverified or older than 90 days).
                  </p>
                )}
              </>
            )}
          </div>

          <div className="border border-border bg-surface-alt p-6 space-y-4">
            <h2 className="font-serif text-2xl">Etsy Listing Link</h2>
            <label className="block text-xs font-medium">
              Etsy Listing URL *
              <input
                type="url"
                placeholder="https://www.etsy.com/listing/..."
                className={fieldClass}
                value={form.etsyUrl}
                onChange={(e) => updateField("etsyUrl", e.target.value)}
              />
            </label>
            <label className="block text-xs font-medium">
              Etsy Listing ID (used for CSV re-import matching)
              <input
                type="text"
                className={fieldClass}
                value={form.etsyListingId}
                onChange={(e) => updateField("etsyListingId", e.target.value)}
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.markUnavailable}
                onChange={(e) => updateField("markUnavailable", e.target.checked)}
                className="size-4 accent-text"
              />
              Mark currently unavailable on Etsy (replaces CTA on PDP)
            </label>

            {initial.id && (
              <div className="border-t border-border pt-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span>Status: {linkInfo.status || "Not checked"}</span>
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={handleVerifyLink}
                    className="min-h-9 border border-border bg-bg px-3 font-medium hover:border-text disabled:opacity-50"
                  >
                    {verifying ? "Checking..." : "Verify link"}
                  </button>
                </div>
                {linkInfo.message && (
                  <p className="mt-2 text-text-muted">{linkInfo.message}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
