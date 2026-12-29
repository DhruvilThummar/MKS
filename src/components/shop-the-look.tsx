"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import type { Product } from "@/data/catalog";
import { resolveProductPrice } from "@/lib/currency";
import { isOptimizedImageSource } from "@/lib/image-utils";
import type { ShopTheLookConfig, ShopTheLookHotspot } from "@/lib/settings";
import { useCurrency } from "./currency-context";
import { ExternalArrow } from "./icons";
import { useProductQuickView } from "./product-quick-view";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export function ShopTheLook({
  products,
  config,
}: {
  products: Product[];
  config: ShopTheLookConfig;
}) {
  const { currency, eurToGbpRate } = useCurrency();
  const { openQuickView } = useProductQuickView();
  const [activeIndex, setActiveIndex] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const lookItems = useMemo(() => {
    const resolved: Array<{ spot: ShopTheLookHotspot; product: Product }> = [];
    for (const spot of config.hotspots) {
      const match = products.find((p) => p.slug === spot.productSlug);
      if (match) {
        resolved.push({ spot, product: match });
      }
    }
    return resolved;
  }, [products, config.hotspots]);

  const safeActiveIndex =
    lookItems.length === 0 ? 0 : Math.min(activeIndex, lookItems.length - 1);
  const activeEntry = lookItems[safeActiveIndex] ?? null;

  useGSAP(
    () => {
      if (!cardRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          cardRef.current,
          { y: 10, opacity: 0.5 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      });
      return () => mm.revert();
    },
    { scope: cardRef, dependencies: [safeActiveIndex] },
  );

  if (!config.enabled || !activeEntry) return null;

  const unoptimized = !isOptimizedImageSource(config.imageUrl);

  return (
    <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-24">
      <div className="grid items-start gap-7 md:grid-cols-[1.05fr_.95fr] md:items-center md:gap-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-16">
        {/* Left interactive lookbook photo with admin-managed hotspot pins */}
        <div
          data-gsap="curtain-reveal"
          className="relative aspect-[16/11] overflow-hidden bg-surface-alt"
        >
          <Image
            src={config.imageUrl}
            alt={config.imageAlt}
            fill
            unoptimized={unoptimized}
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover object-center"
          />

          {lookItems.map(({ spot, product }, index) => {
            const selected = index === safeActiveIndex;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Inspect ${product.title} in this look`}
                aria-pressed={selected}
                style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 ${
                  selected ? "scale-110" : "hover:scale-110"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`relative flex size-6 items-center justify-center rounded-full bg-transparent text-[10px] font-semibold transition-all before:absolute before:-inset-2 before:content-[''] [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] min-[375px]:size-7 sm:size-8 sm:text-xs ${
                    selected
                      ? "border-2 border-accent text-white ring-1 ring-white/85"
                      : "border-[1.5px] border-white/95 text-white hover:border-accent"
                  }`}
                >
                  {index + 1}
                </span>
              </button>
            );
          })}

          <div className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] bg-bg/90 px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-[0.12em] text-text backdrop-blur-sm sm:bottom-4 sm:left-4 sm:px-3.5 sm:py-2 sm:text-[10px] sm:tracking-[0.16em]">
            Select a numbered pin to explore the stack
          </div>
        </div>

        {/* Right styled-look product selector */}
        <div data-gsap="reveal-up" className="min-w-0">
          {config.eyebrow && (
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
              {config.eyebrow}
            </p>
          )}
          <h2 className="mt-2 font-serif text-2xl font-normal leading-[1.08] tracking-[-0.02em] sm:text-4xl">
            {config.heading}
          </h2>
          {config.description && (
            <p className="mt-3 text-sm leading-6 text-text-muted">
              {config.description}
            </p>
          )}

          {/* Highlighted piece card */}
          <div
            ref={cardRef}
            className="mt-5 flex items-center gap-3 border border-border bg-bg p-3 sm:mt-7 sm:gap-4 sm:p-4"
          >
            <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-surface-alt min-[375px]:w-20 sm:w-24">
              {activeEntry.product.images?.[0] ? (
                <Image
                  src={activeEntry.product.images[0].url}
                  alt={activeEntry.product.images[0].alt}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              ) : (
                <div className="h-full w-full bg-surface-alt" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-text-muted">
                0{safeActiveIndex + 1} ·{" "}
                {activeEntry.spot.label || activeEntry.product.category}
              </p>
              <h3 className="mt-1 font-serif text-xl text-text">
                {activeEntry.product.title}
              </h3>
              <p className="mt-1 text-xs text-text-muted">
                {
                  resolveProductPrice(
                    activeEntry.product,
                    currency,
                    eurToGbpRate,
                  ).formatted
                }
              </p>

              <button
                type="button"
                onClick={() => openQuickView(activeEntry.product, "shop_the_look")}
                className="mt-3 inline-flex min-h-9 items-center gap-1.5 bg-text px-4 text-[10px] font-medium uppercase tracking-[0.14em] text-white transition-opacity hover:opacity-90"
              >
                {activeEntry.product.etsyUrl &&
                activeEntry.product.linkStatus !== "UNAVAILABLE"
                  ? "Shop on Etsy"
                  : "View Availability"}
                <ExternalArrow className="size-3" />
              </button>
            </div>
          </div>

          {/* All pieces in the look */}
          <div className="mt-4 divide-y divide-border border-y border-border">
            {lookItems.map(({ spot, product }, index) => {
              const selected = index === safeActiveIndex;
              const price = resolveProductPrice(product, currency, eurToGbpRate);
              return (
                <div
                  key={spot.id}
                  className="flex items-center justify-between gap-3 py-2.5 sm:py-3"
                >
                  <button
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium transition-colors ${
                        selected
                          ? "border-text bg-text text-white"
                          : "border-border text-text-muted"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="truncate text-sm font-medium text-text">
                      {product.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuickView(product, "shop_the_look")}
                    className="shrink-0 text-xs text-text-muted underline decoration-border underline-offset-4 transition-colors hover:text-text hover:decoration-text"
                  >
                    {price.amount !== null ? price.formatted : "View"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
