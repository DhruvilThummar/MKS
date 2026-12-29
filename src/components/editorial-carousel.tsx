"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Arrow } from "./icons";

export function EditorialCarousel({
  eyebrow,
  heading,
  actionLabel,
  actionHref,
  actionExternal = false,
  trackClassName,
  showControls = true,
  children,
}: {
  eyebrow?: string;
  heading: string;
  actionLabel?: string;
  actionHref?: string;
  actionExternal?: boolean;
  trackClassName: string;
  showControls?: boolean;
  children: React.ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState({
    progress: 0,
    canPrev: false,
    canNext: false,
    hasOverflow: false,
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const updateMetrics = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const hasOverflow = maxScroll > 6;
    const progress = hasOverflow
      ? Math.min(1, Math.max(0, track.scrollLeft / maxScroll))
      : 0;
    setScrollState({
      progress,
      canPrev: track.scrollLeft > 6,
      canNext: track.scrollLeft < maxScroll - 6,
      hasOverflow,
    });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const rafId = requestAnimationFrame(updateMetrics);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateMetrics)
        : null;
    resizeObserver?.observe(track);
    for (const child of Array.from(track.children)) {
      resizeObserver?.observe(child);
    }

    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(updateMetrics)
        : null;
    mutationObserver?.observe(track, { childList: true });

    track.addEventListener("scroll", updateMetrics, { passive: true });
    window.addEventListener("resize", updateMetrics);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      track.removeEventListener("scroll", updateMetrics);
      window.removeEventListener("resize", updateMetrics);
    };
  }, [updateMetrics]);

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

  function getScrollBehavior(): ScrollBehavior {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return "auto";
    }
    return "smooth";
  }

  function scrollByDirection(direction: "prev" | "next") {
    const track = trackRef.current;
    if (!track) return;

    const behavior = getScrollBehavior();
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const items = Array.from(track.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement,
    );

    if (items.length === 0) {
      const fallbackDistance = Math.max(240, Math.round(track.clientWidth * 0.75));
      track.scrollBy({
        left: direction === "next" ? fallbackDistance : -fallbackDistance,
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
      // Advance cleanly by 1 full card past the current scroll position (or at least 1/2 viewport)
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

  return (
    <div className="min-w-0">
      <div
        data-gsap="reveal-up"
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          {eyebrow && (
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
              {eyebrow}
            </p>
          )}
          <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-[-0.02em] sm:mt-2 sm:text-4xl">
            {heading}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {showControls && scrollState.hasOverflow && (
            <>
              <button
                type="button"
                onClick={() => scrollByDirection("prev")}
                disabled={!scrollState.canPrev}
                aria-label={`Previous ${heading}`}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-text transition-all hover:border-text disabled:cursor-not-allowed disabled:opacity-35 sm:size-9"
              >
                <Arrow className="size-3.5 rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => scrollByDirection("next")}
                disabled={!scrollState.canNext}
                aria-label={`Next ${heading}`}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-bg text-text transition-all hover:border-text disabled:cursor-not-allowed disabled:opacity-35 sm:size-9"
              >
                <Arrow className="size-3.5" />
              </button>
            </>
          )}

          {actionLabel && actionHref && (
            actionExternal ? (
              <a
                href={actionHref}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 inline-flex min-h-9 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-text underline decoration-border underline-offset-8 transition-colors hover:decoration-text sm:ml-2"
              >
                {actionLabel}
                <Arrow className="size-3.5" />
              </a>
            ) : (
              <Link
                href={actionHref}
                className="ml-1 inline-flex min-h-9 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-text underline decoration-border underline-offset-8 transition-colors hover:decoration-text sm:ml-2"
              >
                {actionLabel}
                <Arrow className="size-3.5" />
              </Link>
            )
          )}
        </div>
      </div>

      <div
        ref={trackRef}
        tabIndex={0}
        role="region"
        aria-label={`${heading} carousel`}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            scrollByDirection("next");
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            scrollByDirection("prev");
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
        className={`no-scrollbar grid grid-flow-col overflow-x-auto pb-2 ${
          isDragging ? "cursor-grabbing select-none snap-none" : "snap-x snap-mandatory sm:cursor-grab"
        } ${trackClassName}`}
      >
        {children}
      </div>

      {scrollState.hasOverflow && (
        <div
          aria-hidden="true"
          className="mt-4 h-[2px] w-full overflow-hidden bg-border/80 sm:mt-5"
        >
          <div
            className="h-full w-1/3 bg-text transition-transform duration-150 ease-out"
            style={{
              transform: `translateX(${scrollState.progress * 200}%)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
