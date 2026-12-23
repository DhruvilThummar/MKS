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
import type { HeroSlideConfig } from "@/lib/settings";
import { AdminImageField } from "./admin-image-field";
import { SocialLinksEditor } from "./social-links-editor";

const inputClass = "mt-1 min-h-9 w-full border border-border bg-bg px-3 text-sm";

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

  function updateSlide(index: number, patch: Partial<HeroSlideConfig>) {
    setForm((prev) => {
      const next = [...prev.heroSlides];
      const current = next[index];
      if (!current) return prev;
      next[index] = { ...current, ...patch };
      return { ...prev, heroSlides: next };
    });
  }

  function moveSlide(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= form.heroSlides.length) return;
    setForm((prev) => {
      const next = [...prev.heroSlides];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, heroSlides: next };
    });
  }

  function addSlide() {
    if (form.heroSlides.length >= 8) return;
    const nextNum = form.heroSlides.length + 1;
    setForm((prev) => ({
      ...prev,
      heroSlides: [
        ...prev.heroSlides,
        {
          id: `hero-slide-${Date.now()}`,
          eyebrow: `Campaign ${nextNum} · MKS Studio`,
          headline: "Designed to wear every day.",
          subtitle: "Curated fine jewelry crafted with enduring proportions.",
          primaryImageUrl: "/images/preview/hero-campaign.jpg",
          primaryImageAlt: "MKS Fine Jewelry editorial campaign",
          secondaryImageUrl: "/images/preview/hero-lookbook.jpg",
          secondaryImageAlt: "MKS Fine Jewelry secondary campaign angle",
          ctaLabel: "Shop Now",
          ctaHref: "/shop",
          secondaryCtaLabel: "Explore Bespoke",
          secondaryCtaHref: "/bespoke",
        },
      ],
    }));
  }

  async function handleSaveHomepageStudio(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await saveSiteMediaAction(form);
      if (!res.ok) {
        setError(res.error ?? "Failed to save homepage studio settings.");
      } else {
        setMessage(
          "Homepage Hero Carousel, sections, standards strip, and community tiles saved.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl">
            Homepage Studio &amp; Site Media
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            Control every Hero carousel slide, section heading, standards bar, category thumbnail, collection banner, and community gallery from one screen.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/shop-the-look"
            className="inline-flex min-h-10 items-center border border-border px-4 text-xs font-medium hover:border-text"
          >
            Shop the Look Dots
          </Link>
          <Link
            href="/admin/products"
            className="inline-flex min-h-10 items-center bg-text px-4 text-xs font-medium text-white"
          >
            Manage Products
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

      {/* 1. Full-Screen Hero Carousel, Section Copy, Standards & Community Strip */}
      <form
        onSubmit={handleSaveHomepageStudio}
        className="space-y-8 border border-border bg-bg p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="font-serif text-2xl">
              1. Full-Screen Hero Carousel ({form.heroSlides.length} / 8 Slides)
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              Add, reorder, or customize every slide in the 100% full-screen Hero carousel across mobile, tablet, and desktop.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={form.heroSlides.length >= 8}
              onClick={addSlide}
              className="min-h-10 border border-border px-4 text-xs font-medium hover:border-text disabled:opacity-40"
            >
              + Add Hero Slide
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 bg-text px-6 text-xs font-medium uppercase tracking-[0.1em] text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Homepage Studio"}
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {form.heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className="space-y-4 border border-border bg-surface-alt/65 p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <strong className="font-serif text-xl">
                  Slide 0{idx + 1} · {slide.headline || "Untitled"}
                </strong>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSlide(idx, -1)}
                    className="border border-border bg-bg px-2.5 py-1 disabled:opacity-40"
                  >
                    ↑ Up
                  </button>
                  <button
                    type="button"
                    disabled={idx === form.heroSlides.length - 1}
                    onClick={() => moveSlide(idx, 1)}
                    className="border border-border bg-bg px-2.5 py-1 disabled:opacity-40"
                  >
                    ↓ Down
                  </button>
                  {form.heroSlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          heroSlides: prev.heroSlides.filter((_, i) => i !== idx),
                        }))
                      }
                      className="underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block font-medium">
                  Eyebrow Label
                  <input
                    type="text"
                    required
                    value={slide.eyebrow}
                    onChange={(e) => updateSlide(idx, { eyebrow: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="block font-medium">
                  Main Headline
                  <input
                    type="text"
                    required
                    value={slide.headline}
                    onChange={(e) => updateSlide(idx, { headline: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="block font-medium sm:col-span-2">
                  Subtitle Copy
                  <input
                    type="text"
                    required
                    value={slide.subtitle}
                    onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="block font-medium">
                  Primary Button Label
                  <input
                    type="text"
                    required
                    value={slide.ctaLabel}
                    onChange={(e) => updateSlide(idx, { ctaLabel: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="block font-medium">
                  Primary Button Link
                  <input
                    type="text"
                    required
                    value={slide.ctaHref}
                    onChange={(e) => updateSlide(idx, { ctaHref: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="block font-medium">
                  Secondary Button Label
                  <input
                    type="text"
                    required
                    value={slide.secondaryCtaLabel}
                    onChange={(e) =>
                      updateSlide(idx, { secondaryCtaLabel: e.target.value })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block font-medium">
                  Secondary Button Link
                  <input
                    type="text"
                    required
                    value={slide.secondaryCtaHref}
                    onChange={(e) =>
                      updateSlide(idx, { secondaryCtaHref: e.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2 border border-border bg-bg p-3">
                  <AdminImageField
                    label="Primary Photo (Mobile Full-Screen & Desktop Left)"
                    value={slide.primaryImageUrl}
                    onChange={(url) => updateSlide(idx, { primaryImageUrl: url })}
                    aspectClass="aspect-[4/5]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Primary photo alt text *"
                    value={slide.primaryImageAlt}
                    onChange={(e) =>
                      updateSlide(idx, { primaryImageAlt: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2 border border-border bg-bg p-3">
                  <AdminImageField
                    label="Secondary Photo (Desktop 50/50 Right)"
                    value={slide.secondaryImageUrl}
                    onChange={(url) => updateSlide(idx, { secondaryImageUrl: url })}
                    aspectClass="aspect-[4/5]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Secondary photo alt text *"
                    value={slide.secondaryImageAlt}
                    onChange={(e) =>
                      updateSlide(idx, { secondaryImageAlt: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Section Headings, Bespoke Tile & Standards Strip */}
        <div className="space-y-5 border-t border-border pt-6 text-xs">
          <div>
            <h3 className="font-serif text-xl">
              2. Homepage Section Headings, Bespoke Tile &amp; Standards Strip
            </h3>
            <p className="mt-1 text-text-muted">
              Customize every heading, eyebrow, category carousel Bespoke card, and standards strip bar item shown on the homepage.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block font-medium">
              Categories Section Heading
              <input
                type="text"
                required
                value={form.homeSections.categoriesHeading}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      categoriesHeading: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Categories Link Label
              <input
                type="text"
                required
                value={form.homeSections.categoriesLinkLabel}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      categoriesLinkLabel: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Bespoke Tile Label
              <input
                type="text"
                required
                value={form.homeSections.bespokeTileLabel}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      bespokeTileLabel: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Featured Carousel Eyebrow
              <input
                type="text"
                required
                value={form.homeSections.showcaseEyebrow}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      showcaseEyebrow: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Featured Carousel Heading
              <input
                type="text"
                required
                value={form.homeSections.showcaseHeading}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      showcaseHeading: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Stories Carousel Eyebrow
              <input
                type="text"
                required
                value={form.homeSections.storiesEyebrow}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      storiesEyebrow: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Stories Carousel Heading
              <input
                type="text"
                required
                value={form.homeSections.storiesHeading}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      storiesHeading: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Standards Eyebrow
              <input
                type="text"
                required
                value={form.homeSections.standardsEyebrow}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      standardsEyebrow: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Standards Heading
              <input
                type="text"
                required
                value={form.homeSections.standardsHeading}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      standardsHeading: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
            <label className="block font-medium">
              Instagram Carousel Eyebrow
              <input
                type="text"
                required
                value={form.homeSections.instagramEyebrow}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    homeSections: {
                      ...prev.homeSections,
                      instagramEyebrow: e.target.value,
                    },
                  }))
                }
                className={inputClass}
              />
            </label>
          </div>

          <div className="border border-border bg-surface-alt p-4">
            <AdminImageField
              label="Bespoke Category Card Image"
              value={form.homeSections.bespokeTileImageUrl}
              onChange={(url) =>
                setForm((prev) => ({
                  ...prev,
                  homeSections: {
                    ...prev.homeSections,
                    bespokeTileImageUrl: url,
                  },
                }))
              }
            />
          </div>

          <div className="space-y-2 border border-border bg-surface-alt p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">
                Hero Bottom Standards Strip ({form.standardsBar.length} / 8)
              </span>
              <button
                type="button"
                disabled={form.standardsBar.length >= 8}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    standardsBar: [...prev.standardsBar, "05 · Handcrafted Details"],
                  }))
                }
                className="min-h-8 border border-border bg-bg px-3 text-[11px] font-medium hover:border-text disabled:opacity-40"
              >
                + Add Item
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {form.standardsBar.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={item}
                    onChange={(e) => {
                      const next = [...form.standardsBar];
                      next[idx] = e.target.value;
                      setForm((prev) => ({ ...prev, standardsBar: next }));
                    }}
                    className="min-h-9 flex-1 border border-border bg-bg px-2.5 text-sm"
                  />
                  {form.standardsBar.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          standardsBar: prev.standardsBar.filter(
                            (_, i) => i !== idx,
                          ),
                        }))
                      }
                      className="text-[11px] underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Styled On You / Community Strip */}
        <div className="space-y-4 border-t border-border pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl">
                3. Styled On You / Community Strip Carousel ({form.instagramImages.length} / 12)
              </h3>
              <p className="text-xs text-text-muted">
                Leave empty to show the built-in studio gallery, or add up to 12 custom carousel tiles.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={form.instagramImages.length >= 12}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    instagramImages: [
                      ...prev.instagramImages,
                      {
                        url: "/images/preview/signet-ring.jpg",
                        alt: "MKS Fine Jewelry",
                        href: "",
                      },
                    ],
                  }))
                }
                className="min-h-9 border border-text px-3 text-xs font-medium hover:bg-text hover:text-white disabled:opacity-40"
              >
                + Add Tile
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-9 bg-text px-5 text-xs font-medium uppercase tracking-[0.1em] text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save All"}
              </button>
            </div>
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

        {/* 4. Social Media Channels (Pinterest, Facebook, Instagram & More) */}
        <div className="space-y-4 border-t border-border pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl">
                4. Social Media Channels ({(form.socialLinks ?? []).length} configured)
              </h3>
              <p className="text-xs text-text-muted">
                Add Pinterest, Facebook, Instagram, TikTok, YouTube, X, Threads, WhatsApp, or any custom channel. Active links appear on the homepage community hub, footer, and contact page.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="min-h-9 bg-text px-5 text-xs font-medium uppercase tracking-[0.1em] text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Homepage Studio"}
            </button>
          </div>
          <SocialLinksEditor
            links={form.socialLinks ?? []}
            onChange={(nextLinks) =>
              setForm((prev) => ({ ...prev, socialLinks: nextLinks }))
            }
          />
        </div>
      </form>

      {/* 5. Category Images */}
      <section className="space-y-4 border border-border bg-bg p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2 className="font-serif text-2xl">5. Category Carousel Images</h2>
            <p className="text-xs text-text-muted">
              Update the photo for each catalog category card.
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

      {/* 5. Collection Banners */}
      <section className="space-y-4 border border-border bg-bg p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2 className="font-serif text-2xl">5. Collection Split &amp; Story Carousel Banners</h2>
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
