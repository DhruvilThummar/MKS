"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { isOptimizedImageSource } from "@/lib/image-utils";
import { Arrow } from "./icons";

export type HeroCarouselSlide = {
  id: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  primaryImageUrl: string;
  primaryImageAlt: string;
  secondaryImageUrl: string;
  secondaryImageAlt: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
};

const AUTO_ADVANCE_MS = 6200;

export function HeroCampaignCarousel({
  slides,
}: {
  slides: HeroCarouselSlide[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const pointerSwipeRef = useRef<{ active: boolean; startX: number }>({
    active: false,
    startX: 0,
  });
  const total = slides.length;

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (total <= 1) return;
      setActiveIndex(((nextIndex % total) + total) % total);
    },
    [total],
  );

  const stepSlide = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setActiveIndex((prev) => (((prev + delta) % total) + total) % total);
    },
    [total],
  );

  useEffect(() => {
    if (total <= 1 || paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [paused, total]);

  const activeSlide = slides[activeIndex] ?? slides[0];
  if (!activeSlide) return null;

  return (
    <section
      data-gsap="hero-section"
      aria-roledescription="carousel"
      aria-label="Featured MKS Fine Jewelry campaigns"
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") stepSlide(1);
        if (event.key === "ArrowLeft") stepSlide(-1);
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchRef.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={(event) => {
        const start = touchRef.current;
        const end = event.changedTouches[0];
        touchRef.current = null;
        if (!start || !end) return;
        const dx = start.x - end.clientX;
        const dy = start.y - end.clientY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          stepSlide(dx > 0 ? 1 : -1);
        }
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "touch" || event.button !== 0 || total <= 1) return;
        const target = event.target as HTMLElement | null;
        if (target?.closest("a, button")) return;
        pointerSwipeRef.current = { active: true, startX: event.clientX };
      }}
      onPointerUp={(event) => {
        if (!pointerSwipeRef.current.active) return;
        const dx = pointerSwipeRef.current.startX - event.clientX;
        pointerSwipeRef.current.active = false;
        if (Math.abs(dx) > 55) {
          stepSlide(dx > 0 ? 1 : -1);
        }
      }}
      className="mks-hero-fullscreen relative isolate flex items-end overflow-hidden bg-text select-none"
    >
      {/* Layered cross-fade campaign slides with subtle Ken Burns scale */}
      <div data-gsap="hero-media" className="absolute inset-0">
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 grid transition-opacity duration-1000 ease-out lg:grid-cols-2 ${
                isActive ? "z-10 opacity-100" : "z-0 opacity-0"
              }`}
            >
              <div className="relative h-full w-full overflow-hidden">
                <Image
                  src={slide.primaryImageUrl}
                  alt={slide.primaryImageAlt}
                  fill
                  priority={index === 0}
                  unoptimized={!isOptimizedImageSource(slide.primaryImageUrl)}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className={`object-cover object-[50%_20%] transition-transform duration-[6200ms] ease-out lg:object-center ${
                    isActive ? "scale-100" : "scale-[1.06]"
                  }`}
                />
              </div>
              <div className="relative hidden h-full w-full overflow-hidden lg:block">
                <Image
                  src={slide.secondaryImageUrl}
                  alt={slide.secondaryImageAlt}
                  fill
                  priority={index === 0}
                  unoptimized={!isOptimizedImageSource(slide.secondaryImageUrl)}
                  sizes="50vw"
                  className={`object-cover object-center transition-transform duration-[6200ms] ease-out ${
                    isActive ? "scale-100" : "scale-[1.06]"
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Balanced editorial vignette for crisp sunlight legibility on every slide */}
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/85 via-black/35 to-black/40 lg:from-black/80 lg:via-black/25"
        aria-hidden="true"
      />

      {/* Side carousel arrows on tablet/desktop */}
      {total > 1 && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30 hidden -translate-y-1/2 justify-between px-4 sm:flex lg:px-8">
          <button
            type="button"
            onClick={() => stepSlide(-1)}
            aria-label="Previous campaign slide"
            className="pointer-events-auto inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/55 bg-black/55 text-white backdrop-blur-sm transition-all hover:scale-105 hover:border-white hover:bg-black/75 active:scale-95"
          >
            <Arrow className="size-4 rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => stepSlide(1)}
            aria-label="Next campaign slide"
            className="pointer-events-auto inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/55 bg-black/55 text-white backdrop-blur-sm transition-all hover:scale-105 hover:border-white hover:bg-black/75 active:scale-95"
          >
            <Arrow className="size-4" />
          </button>
        </div>
      )}

      {/* Hero foreground typography, CTAs & carousel slide progress controls */}
      <div className="pointer-events-none relative z-20 mx-auto w-full max-w-[1380px] px-4 pb-[max(1.35rem,env(safe-area-inset-bottom))] pt-20 text-white sm:px-6 sm:pb-10 sm:pt-24 lg:px-10 lg:pb-14 lg:pt-28">
        <div className="pointer-events-auto flex flex-col gap-5 sm:gap-6 md:flex-row md:items-end md:justify-between">
          <div key={activeSlide.id} className="mks-window-enter max-w-xl">
            <p
              data-gsap="hero-item"
              className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/85 sm:text-[11px]"
            >
              {activeSlide.eyebrow}
            </p>

            <h1
              data-gsap="hero-item"
              className="mt-2.5 font-serif text-[clamp(2.15rem,5.8vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-white sm:mt-4 sm:leading-[0.98]"
            >
              {activeSlide.headline}
            </h1>

            <p
              data-gsap="hero-item"
              className="mt-2.5 max-w-sm text-[13px] leading-5 text-white/90 sm:mt-4 sm:max-w-md sm:text-base sm:leading-6"
            >
              {activeSlide.subtitle}
            </p>

            <div
              data-gsap="hero-item"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="mt-5 grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-4"
            >
              <Link
                href={activeSlide.ctaHref}
                className="inline-flex min-h-11 items-center justify-center gap-2 bg-white px-4 text-[11px] font-medium uppercase tracking-[0.14em] text-text transition-colors hover:bg-bg sm:min-h-12 sm:px-7"
              >
                {activeSlide.ctaLabel}
                <Arrow />
              </Link>
              <Link
                href={activeSlide.secondaryCtaHref}
                className="inline-flex min-h-11 items-center justify-center border border-white/70 bg-black/20 px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-white backdrop-blur-sm transition-colors hover:bg-white/15 sm:min-h-12 sm:border-0 sm:border-b sm:border-white/80 sm:bg-transparent sm:px-1 sm:backdrop-blur-none sm:hover:bg-transparent sm:hover:opacity-80"
              >
                {activeSlide.secondaryCtaLabel}
              </Link>
            </div>
          </div>

          {/* Slide progress indicators + mobile arrow fallback */}
          {total > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 md:flex-col md:items-end md:gap-4">
              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-1.5"
                role="tablist"
                aria-label="Hero campaign slides"
              >
                {slides.map((slide, index) => {
                  const selected = index === activeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Show slide ${index + 1}: ${slide.headline}`}
                      onClick={() => goToSlide(index)}
                      className="group flex flex-col items-start gap-1 py-1.5"
                    >
                      <span
                        className={`text-[10px] font-medium tracking-[0.16em] transition-colors ${
                          selected
                            ? "text-white"
                            : "text-white/85 group-hover:text-white"
                        }`}
                      >
                        0{index + 1}
                      </span>
                      <span className="relative h-[2px] w-7 overflow-hidden bg-white/40 min-[375px]:w-9 sm:w-12">
                        {selected && (
                          <span
                            key={`bar-${activeIndex}-${paused ? "p" : "r"}`}
                            className={`absolute inset-0 bg-accent ${
                              paused ? "scale-x-100" : "mks-carousel-progress-active"
                            }`}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  onClick={() => stepSlide(-1)}
                  aria-label="Previous slide"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur-sm active:scale-95"
                >
                  <Arrow className="size-3.5 rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => stepSlide(1)}
                  aria-label="Next slide"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur-sm active:scale-95"
                >
                  <Arrow className="size-3.5" />
                </button>
              </div>

              <span
                aria-hidden="true"
                className="hidden shrink-0 items-center gap-2 text-[10px] font-medium uppercase tracking-[0.22em] text-white/75 md:inline-flex"
              >
                Scroll to explore
                <span className="inline-block h-px w-8 bg-white/60" />
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
