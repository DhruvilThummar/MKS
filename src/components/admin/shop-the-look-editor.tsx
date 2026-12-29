"use client";

import { useRef, useState } from "react";
import { saveShopTheLookAction } from "@/app/admin/actions";
import type { Product } from "@/data/catalog";
import type { ShopTheLookConfig, ShopTheLookHotspot } from "@/lib/settings";

const fieldClass = "mt-1.5 min-h-10 w-full border border-border bg-bg px-3 text-sm";

const PRESET_LOOKBOOK_IMAGES = [
  {
    label: "Hero Campaign (Model Stack)",
    url: "/images/preview/hero-campaign.jpg",
    alt: "Model wearing curated MKS gold necklace, earrings, and signet ring stack",
  },
  {
    label: "Editorial Lookbook (Silk & Gold)",
    url: "/images/preview/hero-lookbook.jpg",
    alt: "18k gold diamond solitaire ring, layered chains, and hoops on ivory silk",
  },
  {
    label: "Everyday Essentials",
    url: "/images/preview/collection-everyday.jpg",
    alt: "Layered 18k gold chains, band ring, and hoops on cream travertine",
  },
  {
    label: "The Bridal Edit",
    url: "/images/preview/collection-bridal.jpg",
    alt: "18k gold diamond solitaire ring and diamond drop earrings on ivory silk",
  },
  {
    label: "Gold Classics",
    url: "/images/preview/collection-gold.jpg",
    alt: "Sculptural 18k gold signet ring, band, and cuff on alabaster blocks",
  },
  {
    label: "Timeless Diamonds",
    url: "/images/preview/collection-diamonds.jpg",
    alt: "Diamond necklace, stud earrings, and ring on champagne suede",
  },
  {
    label: "Atelier Craft",
    url: "/images/preview/atelier-craft.jpg",
    alt: "MKS Fine Jewelry atelier workbench with bespoke ring sketches",
  },
] as const;

function clampPercent(value: number): number {
  return Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;
}

export function ShopTheLookEditor({
  initial,
  products,
}: {
  initial: ShopTheLookConfig;
  products: Product[];
}) {
  const [form, setForm] = useState<ShopTheLookConfig>(initial);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const safeActiveIndex =
    form.hotspots.length === 0
      ? -1
      : Math.min(activeIndex, form.hotspots.length - 1);
  const activeSpot =
    safeActiveIndex >= 0 ? form.hotspots[safeActiveIndex] : null;

  function updateSpot(index: number, patch: Partial<ShopTheLookHotspot>) {
    setForm((prev) => {
      const next = [...prev.hotspots];
      const existing = next[index];
      if (!existing) return prev;
      next[index] = { ...existing, ...patch };
      return { ...prev, hotspots: next };
    });
  }

  function updateCoordsFromPointer(
    clientX: number,
    clientY: number,
    targetIndex: number,
  ) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const xPercent = clampPercent(((clientX - rect.left) / rect.width) * 100);
    const yPercent = clampPercent(((clientY - rect.top) / rect.height) * 100);
    updateSpot(targetIndex, { xPercent, yPercent });
  }

  function handleCanvasClick(event: React.MouseEvent<HTMLDivElement>) {
    if (draggingIndex !== null) return;
    if (safeActiveIndex < 0) return;
    updateCoordsFromPointer(event.clientX, event.clientY, safeActiveIndex);
  }

  function handleAddDot() {
    if (form.hotspots.length >= 8) return;
    const unusedProduct =
      products.find(
        (p) => !form.hotspots.some((spot) => spot.productSlug === p.slug),
      ) ?? products[0];
    if (!unusedProduct) return;

    const nextSpot: ShopTheLookHotspot = {
      id: `spot-${Date.now()}`,
      productSlug: unusedProduct.slug,
      label: unusedProduct.category,
      xPercent: 50,
      yPercent: 50,
    };

    setForm((prev) => {
      const nextHotspots = [...prev.hotspots, nextSpot];
      setActiveIndex(nextHotspots.length - 1);
      return { ...prev, hotspots: nextHotspots };
    });
  }

  function handleMoveDot(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= form.hotspots.length) return;
    setForm((prev) => {
      const next = [...prev.hotspots];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, hotspots: next };
    });
    setActiveIndex(target);
  }

  function handleRemoveDot(index: number) {
    setForm((prev) => ({
      ...prev,
      hotspots: prev.hotspots.filter((_, idx) => idx !== index),
    }));
    setActiveIndex((prev) => Math.max(0, prev - (index <= prev ? 1 : 0)));
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await saveShopTheLookAction(form);
      if (!res.ok) {
        setError(res.error ?? "Failed to save Shop the Look settings.");
      } else {
        setMessage("Shop the Look saved and published to the homepage.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-serif text-4xl">Shop the Look Hotspots</h1>
          <p className="mt-1 text-xs text-text-muted">
            Choose the lookbook image, assign products, and drag or click on the photo to place each numbered dot (`1`, `2`, `3`…).
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-11 bg-text px-6 text-xs font-medium uppercase tracking-[0.12em] text-white disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Shop the Look"}
        </button>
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

      <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
        {/* Left: Interactive Visual Canvas + Preview List */}
        <div className="space-y-6">
          <div className="border border-border bg-bg p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-text">
                {activeSpot
                  ? `Editing Dot #${safeActiveIndex + 1} (${activeSpot.xPercent}% , ${activeSpot.yPercent}%) — Drag any dot or click the image to place`
                  : "Add a dot on the right to start placing pins"}
              </span>
              <span className="text-text-muted">
                {form.hotspots.length} / 8 dots
              </span>
            </div>

            <div
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="relative aspect-[16/11] w-full cursor-crosshair select-none overflow-hidden border border-border bg-surface-alt"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={form.imageUrl}
                alt={form.imageAlt || "Shop the Look preview"}
                draggable={false}
                className="pointer-events-none h-full w-full object-cover object-center"
              />

              {/* Crosshair guide for active dot */}
              {activeSpot && (
                <>
                  <div
                    aria-hidden="true"
                    style={{ left: `${activeSpot.xPercent}%` }}
                    className="pointer-events-none absolute inset-y-0 w-px bg-white/60 shadow-[0_0_2px_rgba(0,0,0,0.45)]"
                  />
                  <div
                    aria-hidden="true"
                    style={{ top: `${activeSpot.yPercent}%` }}
                    className="pointer-events-none absolute inset-x-0 h-px bg-white/60 shadow-[0_0_2px_rgba(0,0,0,0.45)]"
                  />
                </>
              )}

              {form.hotspots.map((spot, index) => {
                const selected = index === safeActiveIndex;
                const matchedProduct = products.find(
                  (p) => p.slug === spot.productSlug,
                );
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setActiveIndex(index);
                    }}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setActiveIndex(index);
                      setDraggingIndex(index);
                    }}
                    onPointerMove={(event) => {
                      if (draggingIndex !== index) return;
                      updateCoordsFromPointer(
                        event.clientX,
                        event.clientY,
                        index,
                      );
                    }}
                    onPointerUp={(event) => {
                      if (draggingIndex === index) {
                        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                          event.currentTarget.releasePointerCapture(event.pointerId);
                        }
                        setDraggingIndex(null);
                      }
                    }}
                    style={{
                      left: `${spot.xPercent}%`,
                      top: `${spot.yPercent}%`,
                    }}
                    title={`${index + 1}. ${matchedProduct?.title ?? spot.productSlug} (${spot.xPercent}%, ${spot.yPercent}%)`}
                    className={`absolute flex size-9 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full bg-transparent text-xs font-semibold transition-transform active:cursor-grabbing [text-shadow:0_1px_4px_rgba(0,0,0,0.95)] ${
                      selected
                        ? "z-20 scale-115 border-2 border-accent text-white ring-1 ring-white/90"
                        : "z-10 border-[1.5px] border-white/95 text-white hover:scale-110 hover:border-accent"
                    }`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>

            {/* Live "In This Look" Stack Preview */}
            <div className="mt-5 border-t border-border pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                Live List Preview
              </p>
              <div className="mt-2 divide-y divide-border border-y border-border">
                {form.hotspots.map((spot, index) => {
                  const matched = products.find(
                    (p) => p.slug === spot.productSlug,
                  );
                  const selected = index === safeActiveIndex;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      className={`flex w-full items-center justify-between gap-3 px-2 py-2.5 text-left transition-colors ${
                        selected ? "bg-surface-alt" : "hover:bg-surface-alt/50"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`inline-flex size-6 items-center justify-center rounded-full border text-[11px] font-medium ${
                            selected
                              ? "border-text bg-text text-white"
                              : "border-border text-text-muted"
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className="text-sm font-medium text-text">
                          {matched?.title ?? spot.productSlug}
                        </span>
                      </span>
                      <span className="text-xs text-text-muted underline decoration-border underline-offset-4">
                        View
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Image & Section Copy Controls */}
          <div className="space-y-4 border border-border bg-bg p-5 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Lookbook Image &amp; Copy</h2>
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) =>
                    setForm({ ...form, enabled: e.target.checked })
                  }
                  className="size-4 accent-text"
                />
                Show on homepage
              </label>
            </div>

            <div>
              <span className="block font-medium">Quick-Pick Built-In Image</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESET_LOOKBOOK_IMAGES.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        imageUrl: preset.url,
                        imageAlt: preset.alt,
                      })
                    }
                    className={`border px-2.5 py-1.5 text-[11px] transition-colors ${
                      form.imageUrl === preset.url
                        ? "border-text bg-text text-white"
                        : "border-border bg-surface-alt text-text hover:border-text"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block font-medium">
                Image URL (`https://...` or `/images/...`)
                <input
                  type="text"
                  required
                  className={fieldClass}
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                />
              </label>
              <label className="block font-medium">
                Image Alt Text
                <input
                  type="text"
                  required
                  className={fieldClass}
                  value={form.imageAlt}
                  onChange={(e) =>
                    setForm({ ...form, imageAlt: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block font-medium">
                Eyebrow
                <input
                  type="text"
                  className={fieldClass}
                  value={form.eyebrow}
                  onChange={(e) =>
                    setForm({ ...form, eyebrow: e.target.value })
                  }
                />
              </label>
              <label className="block font-medium">
                Heading
                <input
                  type="text"
                  required
                  className={fieldClass}
                  value={form.heading}
                  onChange={(e) =>
                    setForm({ ...form, heading: e.target.value })
                  }
                />
              </label>
            </div>

            <label className="block font-medium">
              Description
              <textarea
                rows={2}
                className="mt-1.5 w-full border border-border bg-bg p-3 text-sm"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
          </div>
        </div>

        {/* Right: Hotspot Dots Editor */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border border-border bg-surface-alt p-4">
            <div>
              <h2 className="font-serif text-2xl">Dots &amp; Linked Pieces</h2>
              <p className="text-xs text-text-muted">
                Click a dot row to select it, then click or drag on the photo.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddDot}
              disabled={form.hotspots.length >= 8 || products.length === 0}
              className="min-h-10 border border-text bg-bg px-4 text-xs font-medium hover:bg-text hover:text-white disabled:opacity-40"
            >
              + Add Dot
            </button>
          </div>

          {form.hotspots.length === 0 && (
            <p className="border border-border bg-bg p-6 text-center text-xs text-text-muted">
              No dots configured yet. Click <strong>+ Add Dot</strong> to place a product pin on the image.
            </p>
          )}

          {form.hotspots.map((spot, index) => {
            const selected = index === safeActiveIndex;
            return (
              <div
                key={spot.id}
                onClick={() => setActiveIndex(index)}
                className={`space-y-3 border p-4 text-xs transition-colors ${
                  selected
                    ? "border-text bg-surface-alt/75"
                    : "border-border bg-bg hover:border-text/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                        selected
                          ? "bg-text text-white"
                          : "border border-border bg-surface-alt text-text"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="font-medium text-text">
                      Dot #{index + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveDot(index, -1);
                      }}
                      disabled={index === 0}
                      className="underline disabled:opacity-30"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveDot(index, 1);
                      }}
                      disabled={index === form.hotspots.length - 1}
                      className="underline disabled:opacity-30"
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveDot(index);
                      }}
                      className="underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <label className="block font-medium">
                  Product
                  <select
                    className={fieldClass}
                    value={spot.productSlug}
                    onChange={(e) =>
                      updateSpot(index, { productSlug: e.target.value })
                    }
                  >
                    {products.map((product) => (
                      <option key={product.slug} value={product.slug}>
                        {product.title} ({product.category})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block font-medium">
                    Label
                    <input
                      type="text"
                      placeholder="e.g. Ring"
                      className={fieldClass}
                      value={spot.label}
                      onChange={(e) =>
                        updateSpot(index, { label: e.target.value })
                      }
                    />
                  </label>
                  <label className="block font-medium">
                    X Position (%)
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      className={fieldClass}
                      value={spot.xPercent}
                      onChange={(e) =>
                        updateSpot(index, {
                          xPercent: clampPercent(Number(e.target.value) || 0),
                        })
                      }
                    />
                  </label>
                  <label className="block font-medium">
                    Y Position (%)
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      className={fieldClass}
                      value={spot.yPercent}
                      onChange={(e) =>
                        updateSpot(index, {
                          yPercent: clampPercent(Number(e.target.value) || 0),
                        })
                      }
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
}
