"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/data/catalog";
import { Arrow } from "./icons";
import { ProductCard } from "./product-card";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function HomeProductShowcase({
  products,
  eyebrow = "Most Coveted",
  heading = "Fine jewelry for every day",
}: {
  products: Product[];
  eyebrow?: string;
  heading?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [scrollState, setScrollState] = useState({
    progress: 0,
    canPrev: false,
    canNext: true,
    hasOverflow: false,
  });
  const [isDragging, setIsDragging] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const hasInteractedRef = useRef(false);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  const categories = useMemo(() => {
    const unique = [...new Set(products.map((p) => p.category).filter(Boolean))];
    return ["All", ...unique];
  }, [products]);

  const visibleProducts = useMemo(() => {
    if (selectedCategory === "All") {
      const featured = products.filter((p) => p.featured);
      return (featured.length ? featured : products).slice(0, 12);
    }
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  const updateScrollMetrics = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const hasOverflow = maxScroll > 8;
    const progress = hasOverflow ? Math.min(1, Math.max(0, track.scrollLeft / maxScroll)) : 0;
    setScrollState({
      progress,
      canPrev: track.scrollLeft > 8,
      canNext: track.scrollLeft < maxScroll - 8,
      hasOverflow,
    });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const rafId = requestAnimationFrame(updateScrollMetrics);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollMetrics)
        : null;
    observer?.observe(track);
    for (const child of Array.from(track.children)) {
      observer?.observe(child);
    }
    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(updateScrollMetrics)
        : null;
    mutationObserver?.observe(track, { childList: true });
    track.addEventListener("scroll", updateScrollMetrics, { passive: true });
    window.addEventListener("resize", updateScrollMetrics);
    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      mutationObserver?.disconnect();
      track.removeEventListener("scroll", updateScrollMetrics);
      window.removeEventListener("resize", updateScrollMetrics);
    };
  }, [selectedCategory, visibleProducts.length, updateScrollMetrics]);

  useEffect(() => {
    if (!isDragging) return;

    function onWindowPointerMove(event: PointerEvent) {
      const track = trackRef.current;
      if (!dragRef.current.active || !track) return;
      const delta = event.clientX - dragRef.current.startX;
      if (Math.abs(delta) > 6) {
        dragRef.current.moved = true;
      }
      if (dragRef.current.moved) {
        track.scrollLeft = dragRef.current.startScrollLeft - delta;
      }
    }

    function onWindowPointerUp() {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setIsDragging(false);
      requestAnimationFrame(() => {
        dragRef.current.moved = false;
      });
    }

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);
    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
    };
  }, [isDragging]);

  useGSAP(
    () => {
      const track = trackRef.current;
      if (!track) return;

      if (hasInteractedRef.current) {
        track.scrollTo({ left: 0, behavior: "auto" });
        requestAnimationFrame(updateScrollMetrics);
      }

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const cards = track.querySelectorAll<HTMLElement>("[data-gsap='showcase-card']");
        if (cards.length === 0) return;

        if (hasInteractedRef.current) {
          gsap.from(cards, {
            y: 18,
            opacity: 0,
            duration: 0.55,
            stagger: 0.055,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
          requestAnimationFrame(() => ScrollTrigger.refresh());
        } else {
          gsap.from(cards, {
            y: 26,
            opacity: 0,
            duration: 0.75,
            stagger: 0.065,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: track,
              start: "top 86%",
              once: true,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [selectedCategory, updateScrollMetrics] },
  );

  function getScrollBehavior(): ScrollBehavior {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return "auto";
    }
    return "smooth";
  }

  function scrollCarousel(direction: "prev" | "next") {
    const track = trackRef.current;
    if (!track) return;

    const behavior = getScrollBehavior();
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const items = Array.from(track.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );

    if (items.length === 0) {
      const distance = Math.max(260, Math.round(track.clientWidth * 0.75));
      track.scrollBy({
        left: direction === "next" ? distance : -distance,
        behavior,
      });
      return;
    }

    const trackRect = track.getBoundingClientRect();
    const itemOffsets = items.map((el) =>
      Math.max(0, Math.round(el.getBoundingClientRect().left - trackRect.left + track.scrollLeft)),
    );
    const currentLeft = track.scrollLeft;

    if (direction === "next") {
      const minStep = Math.min(maxScroll, currentLeft + Math.max(180, track.clientWidth * 0.45));
      const nextTarget =
        itemOffsets.find((pos) => pos > currentLeft + 16 && pos >= minStep - 40) ??
        itemOffsets.find((pos) => pos > currentLeft + 16) ??
        maxScroll;
      track.scrollTo({
        left: Math.min(maxScroll, nextTarget),
        behavior,
      });
    } else {
      const minStep = Math.max(0, currentLeft - Math.max(180, track.clientWidth * 0.45));
      const prevCandidates = itemOffsets.filter((pos) => pos < currentLeft - 16);
      const preferred =
        [...prevCandidates].reverse().find((pos) => pos <= minStep + 40) ??
        prevCandidates[prevCandidates.length - 1] ??
        0;
      track.scrollTo({
        left: Math.max(0, preferred),
        behavior,
      });
    }
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || event.button !== 0 || !scrollState.hasOverflow) {
      return;
    }
    const track = trackRef.current;
    if (!track) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-24"
    >
      <div
        data-gsap="reveal-up"
        className="flex flex-col gap-5 border-b border-border pb-5 sm:gap-6 sm:pb-6 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
            {eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-2xl font-normal tracking-[-0.02em] sm:text-4xl">
            {heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 md:justify-end">
          <div
            role="tablist"
            aria-label="Filter featured pieces by category"
            className="no-scrollbar flex w-full flex-nowrap items-center gap-5 overflow-x-auto pb-1 md:w-auto md:pb-0 [&>button]:shrink-0 [&>button]:whitespace-nowrap"
          >
            {categories.map((cat, idx) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowRight") {
                      event.preventDefault();
                      const nextCat = categories[(idx + 1) % categories.length];
                      hasInteractedRef.current = true;
                      setSelectedCategory(nextCat);
                    } else if (event.key === "ArrowLeft") {
                      event.preventDefault();
                      const prevCat = categories[(idx - 1 + categories.length) % categories.length];
                      hasInteractedRef.current = true;
                      setSelectedCategory(prevCat);
                    }
                  }}
                  onClick={() => {
                    hasInteractedRef.current = true;
                    setSelectedCategory(cat);
                  }}
                  className={`min-h-10 border-b-2 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                    active
                      ? "border-text text-text"
                      : "border-transparent text-text-muted hover:text-text"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollCarousel("prev")}
              disabled={!scrollState.canPrev}
              aria-label="Previous pieces"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-text transition-all hover:border-text disabled:cursor-not-allowed disabled:opacity-35 sm:size-9"
            >
              <Arrow className="size-3.5 rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel("next")}
              disabled={!scrollState.canNext}
              aria-label="Next pieces"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-text transition-all hover:border-text disabled:cursor-not-allowed disabled:opacity-35 sm:size-9"
            >
              <Arrow className="size-3.5" />
            </button>
            <Link
              href="/shop"
              className="ml-1 inline-flex min-h-9 items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-text underline decoration-border underline-offset-8 transition-colors hover:decoration-text sm:ml-2"
            >
              Shop all
            </Link>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        tabIndex={0}
        role="region"
        aria-label={`${heading} product carousel`}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            scrollCarousel("next");
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            scrollCarousel("prev");
          }
        }}
        onPointerDown={handlePointerDown}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (dragRef.current.moved) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        className={`no-scrollbar mt-6 grid auto-cols-[72%] grid-flow-col gap-3.5 overflow-x-auto pb-2 min-[380px]:auto-cols-[62%] sm:mt-10 sm:auto-cols-[44%] sm:gap-4 md:auto-cols-[31%] lg:auto-cols-[23.6%] lg:gap-6 ${
          isDragging ? "cursor-grabbing select-none snap-none" : "snap-x snap-mandatory sm:cursor-grab"
        }`}
      >
        {visibleProducts.map((product, index) => (
          <div key={product.slug} data-gsap="showcase-card" className="snap-start">
            <ProductCard
              product={product}
              placement="home_featured"
              priority={index < 4}
            />
          </div>
        ))}
      </div>

      {/* Smooth carousel scroll track indicator */}
      {scrollState.hasOverflow && (
        <div
          aria-hidden="true"
          className="mt-4 h-[2px] w-full overflow-hidden bg-border/80 sm:mt-6"
        >
          <div
            className="h-full w-1/3 bg-text transition-transform duration-150 ease-out"
            style={{
              transform: `translateX(${scrollState.progress * 200}%)`,
            }}
          />
        </div>
      )}
    </section>
  );
}
