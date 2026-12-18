"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { ProductImageDTO } from "@/data/catalog";
import { CloseIcon, ZoomIcon } from "./icons";

export function ProductGallery({
  images,
  title,
  onZoomChange,
}: {
  images: ProductImageDTO[];
  title: string;
  onZoomChange?: (open: boolean) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  function updateZoom(next: boolean) {
    setZoomOpen(next);
    onZoomChange?.(next);
  }

  const safeImages = images.slice(0, 8);
  const activeImage = safeImages[activeIndex] ?? null;

  useEffect(() => {
    if (!zoomOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") updateZoom(false);
      if (event.key === "ArrowRight" && safeImages.length > 1) {
        setActiveIndex((i) => (i + 1) % safeImages.length);
      }
      if (event.key === "ArrowLeft" && safeImages.length > 1) {
        setActiveIndex((i) => (i - 1 + safeImages.length) % safeImages.length);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomOpen, safeImages.length]);

  if (safeImages.length === 0) {
    return (
      <div className="aspect-[4/5] bg-[linear-gradient(145deg,#e9e4da,#d8cfbf)]">
        <div
          aria-label={`${title} placeholder preview`}
          className="h-full w-full [background:radial-gradient(circle_at_50%_58%,transparent_0_14%,rgba(197,168,128,.75)_14.5%_16.5%,transparent_17%),radial-gradient(ellipse_at_50%_100%,rgba(17,17,17,.13),transparent_38%)]"
        />
      </div>
    );
  }

  return (
    <div>
      {/* Mobile swipeable carousel */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 lg:hidden">
        {safeImages.map((img) => (
          <div
            key={img.id}
            className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-surface-alt"
          >
            <Image
              src={img.url}
              alt={img.alt}
              fill
              priority={img.id === safeImages[0]?.id}
              sizes="100vw"
              className="object-cover"
              style={{
                objectPosition: `${img.focalX * 100}% ${img.focalY * 100}%`,
              }}
            />
          </div>
        ))}
      </div>

      {/* Desktop primary image + zoom */}
      <div className="hidden lg:block">
        <div className="group relative aspect-[4/5] overflow-hidden bg-surface-alt">
          {activeImage && (
            <Image
              src={activeImage.url}
              alt={activeImage.alt}
              fill
              priority
              sizes="50vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              style={{
                objectPosition: `${activeImage.focalX * 100}% ${activeImage.focalY * 100}%`,
              }}
            />
          )}
          <button
            type="button"
            onClick={() => updateZoom(true)}
            aria-label="Inspect full-size photograph"
            className="absolute bottom-4 right-4 inline-flex size-11 items-center justify-center border border-border bg-white/95 text-text shadow-sm transition-colors hover:border-text"
          >
            <ZoomIcon />
          </button>
        </div>

        {safeImages.length > 1 && (
          <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6" role="list" aria-label="Product thumbnails">
            {safeImages.map((img, index) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View photograph ${index + 1} of ${safeImages.length}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className={`relative aspect-[4/5] overflow-hidden border transition-colors ${
                  index === activeIndex ? "border-text" : "border-border opacity-75 hover:opacity-100"
                }`}
              >
                <Image
                  src={img.url}
                  alt={img.alt}
                  fill
                  sizes="120px"
                  className="object-cover"
                  style={{
                    objectPosition: `${img.focalX * 100}% ${img.focalY * 100}%`,
                  }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {zoomOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} enlarged photograph`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-text/90 p-6"
          onClick={() => updateZoom(false)}
        >
          <button
            type="button"
            onClick={() => updateZoom(false)}
            aria-label="Close enlarged photograph"
            className="absolute right-6 top-6 inline-flex size-11 items-center justify-center border border-white/30 bg-bg text-text"
          >
            <CloseIcon />
          </button>
          <div
            className="relative h-[85vh] w-full max-w-4xl bg-surface-alt"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={activeImage.url}
              alt={activeImage.alt}
              fill
              sizes="90vw"
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
