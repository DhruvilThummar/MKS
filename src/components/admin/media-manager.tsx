"use client";

import Link from "next/link";
import { useState } from "react";
import {
  saveCategoryAction,
  saveCollectionAction,
  saveSiteMediaAction,
  type SiteMediaPayload,
} from "@/app/admin/actions";
import type { CategoryDTO, CollectionDTO } from "@/data/catalog";
import { AdminImageField } from "./admin-image-field";

export function MediaManager({
  initialMedia,
  categories,
  collections,
}: {
  initialMedia: SiteMediaPayload;
  categories: Array<CategoryDTO & { status?: string }>;
  collections: Array<CollectionDTO & { status?: string }>;
}) {
  const [form, setForm] = useState<SiteMediaPayload>(initialMedia);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [categoryImages, setCategoryImages] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(categories.map((cat) => [cat.id, cat.imageUrl ?? ""])),
  );
  const [collectionBanners, setCollectionBanners] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      collections.map((col) => [col.id, col.bannerUrl ?? ""]),
    ),
  );

  async function handleSaveHeroAndSocial(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await saveSiteMediaAction(form);
      if (!res.ok) {
        setError(res.error ?? "Failed to save site images.");
      } else {
        setMessage("Homepage hero and community images saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl">Site Images &amp; Media</h1>
          <p className="mt-1 text-xs text-text-muted">
            Upload, pick, or replace every image across the homepage, categories, collections, and community strip.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/shop-the-look"
            className="inline-flex min-h-10 items-center border border-border px-4 text-xs font-medium hover:border-text"
          >
            Manage Shop the Look Dots
          </Link>
          <Link
            href="/admin/products"
            className="inline-flex min-h-10 items-center bg-text px-4 text-xs font-medium text-white"
          >
            Manage Product Images
          </Link>
        </div>
      </div>

      {error && (
        <p role="alert" className="border border-text bg-surface-alt p-4 text-xs text-text">
          {error}
        </p>
      )}
      {message && (
        <p className="border border-border bg-surface-alt p-4 text-xs font-medium text-text">
          {message}
        </p>
      )}

      {/* 1. Homepage Hero & Community Strip */}
      <form
        onSubmit={handleSaveHeroAndSocial}
        className="space-y-6 border border-border bg-bg p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="font-serif text-2xl">
              Homepage Hero Split &amp; Styled On You Strip
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              Controls the 50/50 split hero photography and the 6-tile community strip at the bottom of the homepage.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-10 bg-text px-6 text-xs font-medium uppercase tracking-[0.1em] text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Hero & Strip"}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3 border border-border bg-surface-alt p-4">
            <AdminImageField
              label="Left Hero Campaign Image"
              value={form.heroPrimaryImageUrl}
              onChange={(url) =>
                setForm((prev) => ({ ...prev, heroPrimaryImageUrl: url }))
              }
              aspectClass="aspect-[4/5]"
            />
            <label className="block text-xs font-medium">
              Left Hero Alt Text
              <input
                type="text"
                required
                value={form.heroPrimaryImageAlt}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    heroPrimaryImageAlt: e.target.value,
                  }))
                }
                className="mt-1 min-h-9 w-full border border-border bg-bg px-3 text-sm"
              />
            </label>
          </div>

          <div className="space-y-3 border border-border bg-surface-alt p-4">
            <AdminImageField
              label="Right Hero Lookbook Image (Desktop)"
              value={form.heroSecondaryImageUrl}
              onChange={(url) =>
                setForm((prev) => ({ ...prev, heroSecondaryImageUrl: url }))
              }
              aspectClass="aspect-[4/5]"
            />
            <label className="block text-xs font-medium">
              Right Hero Alt Text
              <input
                type="text"
                required
                value={form.heroSecondaryImageAlt}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    heroSecondaryImageAlt: e.target.value,
                  }))
                }
                className="mt-1 min-h-9 w-full border border-border bg-bg px-3 text-sm"
              />
            </label>
          </div>
        </div>

        <div className="space-y-4 border-t border-border pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-xl">
                Styled On You / Community Strip ({form.instagramImages.length} / 12)
              </h3>
              <p className="text-xs text-text-muted">
                Leave empty to show the built-in preview studio gallery, or add your own custom photos.
              </p>
            </div>
            <button
              type="button"
              disabled={form.instagramImages.length >= 12}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  instagramImages: [
                    ...prev.instagramImages,
                    { url: "/images/preview/signet-ring.jpg", alt: "MKS Fine Jewelry", href: "" },
                  ],
                }))
              }
              className="min-h-9 border border-text px-3 text-xs font-medium hover:bg-text hover:text-white disabled:opacity-40"
            >
              + Add Tile
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {form.instagramImages.map((img, idx) => (
              <div
                key={idx}
                className="space-y-3 border border-border bg-surface-alt p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">Tile #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        instagramImages: prev.instagramImages.filter(
                          (_, i) => i !== idx,
                        ),
                      }))
                    }
                    className="underline"
                  >
                    Remove
                  </button>
                </div>
                <AdminImageField
                  value={img.url}
                  onChange={(url) => {
                    const next = [...form.instagramImages];
                    next[idx] = { ...img, url };
                    setForm((prev) => ({ ...prev, instagramImages: next }));
                  }}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    placeholder="Alt text *"
                    value={img.alt}
                    onChange={(e) => {
                      const next = [...form.instagramImages];
                      next[idx] = { ...img, alt: e.target.value };
                      setForm((prev) => ({ ...prev, instagramImages: next }));
                    }}
                    className="min-h-9 border border-border bg-bg px-2.5 text-sm"
                  />
                  <input
                    placeholder="Post link URL (optional)"
                    value={img.href ?? ""}
                    onChange={(e) => {
                      const next = [...form.instagramImages];
                      next[idx] = { ...img, href: e.target.value };
                      setForm((prev) => ({ ...prev, instagramImages: next }));
                    }}
                    className="min-h-9 border border-border bg-bg px-2.5 text-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* 2. Category Images */}
      <section className="space-y-4 border border-border bg-bg p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2 className="font-serif text-2xl">Category Images</h2>
            <p className="text-xs text-text-muted">
              Update the square lookbook photo for each catalog category.
            </p>
          </div>
          <Link href="/admin/categories" className="text-xs underline">
            Open full Category Editor →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {categories.map((cat) => (
            <form
              key={cat.id}
              action={saveCategoryAction}
              className="space-y-3 border border-border bg-surface-alt p-4 text-xs"
            >
              <input type="hidden" name="id" value={cat.id} />
              <input type="hidden" name="name" value={cat.name} />
              <input type="hidden" name="slug" value={cat.slug} />
              <input type="hidden" name="description" value={cat.description ?? ""} />
              <input type="hidden" name="sortOrder" value={String(cat.sortOrder)} />
              <input type="hidden" name="status" value={cat.status ?? "PUBLISHED"} />
              <input type="hidden" name="seoTitle" value={cat.seoTitle ?? ""} />
              <input type="hidden" name="seoDescription" value={cat.seoDescription ?? ""} />

              <div className="flex items-center justify-between">
                <strong className="font-serif text-xl">{cat.name}</strong>
                <span className="text-text-muted">/{cat.slug}</span>
              </div>

              <AdminImageField
                name="imageUrl"
                value={categoryImages[cat.id] ?? ""}
                onChange={(url) =>
                  setCategoryImages((prev) => ({ ...prev, [cat.id]: url }))
                }
              />

              <button
                type="submit"
                className="min-h-9 border border-text bg-bg px-4 font-medium hover:bg-text hover:text-white"
              >
                Save {cat.name} Image
              </button>
            </form>
          ))}
        </div>
      </section>

      {/* 3. Collection Banners */}
      <section className="space-y-4 border border-border bg-bg p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2 className="font-serif text-2xl">Collection Banners</h2>
            <p className="text-xs text-text-muted">
              Update the editorial campaign banners for each collection.
            </p>
          </div>
          <Link href="/admin/collections" className="text-xs underline">
            Open full Collection Editor →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {collections.map((col) => (
            <form
              key={col.id}
              action={saveCollectionAction}
              className="space-y-3 border border-border bg-surface-alt p-4 text-xs"
            >
              <input type="hidden" name="id" value={col.id} />
              <input type="hidden" name="name" value={col.name} />
              <input type="hidden" name="slug" value={col.slug} />
              <input type="hidden" name="description" value={col.description ?? ""} />
              <input type="hidden" name="sortOrder" value={String(col.sortOrder)} />
              <input type="hidden" name="status" value={col.status ?? "PUBLISHED"} />
              {col.isFeatured && (
                <input type="hidden" name="isFeatured" value="on" />
              )}
              <input type="hidden" name="seoTitle" value={col.seoTitle ?? ""} />
              <input type="hidden" name="seoDescription" value={col.seoDescription ?? ""} />

              <div className="flex items-center justify-between">
                <strong className="font-serif text-xl">{col.name}</strong>
                <span className="text-text-muted">/{col.slug}</span>
              </div>

              <AdminImageField
                name="bannerUrl"
                value={collectionBanners[col.id] ?? ""}
                onChange={(url) =>
                  setCollectionBanners((prev) => ({ ...prev, [col.id]: url }))
                }
                aspectClass="aspect-[16/10]"
              />

              <button
                type="submit"
                className="min-h-9 border border-text bg-bg px-4 font-medium hover:bg-text hover:text-white"
              >
                Save {col.name} Banner
              </button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
