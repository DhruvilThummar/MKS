"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

/**
 * Attaches calm, GPU-composited GSAP & ScrollTrigger animations to a Server Component
 * container by `rootId` without wrapping its React children in a Client boundary.
 */
export function GsapHomeEffects({
  rootId,
  showScrollProgress = false,
}: {
  rootId: string;
  showScrollProgress?: boolean;
}) {
  useGSAP(
    () => {
      const root = document.getElementById(rootId);
      if (!root) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Hero entrance & subtle media settle (above the fold)
        const heroItems = root.querySelectorAll<HTMLElement>("[data-gsap='hero-item']");
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 22,
            opacity: 0,
            duration: 0.9,
            stagger: 0.09,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        }

        const heroMedia = root.querySelector<HTMLElement>("[data-gsap='hero-media']");
        if (heroMedia) {
          heroMedia.classList.add("mks-scroll-parallax");
          gsap.from(heroMedia, {
            scale: 1.08,
            duration: 1.35,
            ease: "power2.out",
            clearProps: "transform",
          });
        }

        // 2. Editorial heading & copy reveals
        const revealEls = gsap.utils.toArray<HTMLElement>("[data-gsap='reveal-up']", root);
        for (const el of revealEls) {
          gsap.from(el, {
            y: 26,
            opacity: 0,
            duration: 0.85,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          });
        }

        // 3. Staggered grid reveals (categories, collections, trust, social)
        const groups = gsap.utils.toArray<HTMLElement>("[data-gsap='stagger-group']", root);
        for (const group of groups) {
          const items = group.querySelectorAll<HTMLElement>("[data-gsap='stagger-item']");
          if (items.length === 0) continue;

          gsap.from(items, {
            y: 28,
            opacity: 0,
            duration: 0.8,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 85%",
              once: true,
            },
          });
        }

        // 4. Architectural clip-path curtain reveals on lookbook media
        const curtains = gsap.utils.toArray<HTMLElement>("[data-gsap='curtain-reveal']", root);
        for (const curtain of curtains) {
          gsap.fromTo(
            curtain,
            { clipPath: "inset(8% 0% 0% 0%)", opacity: 0.35 },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              opacity: 1,
              duration: 1.05,
              ease: "power3.out",
              clearProps: "clipPath,opacity",
              scrollTrigger: {
                trigger: curtain,
                start: "top 86%",
                once: true,
              },
            },
          );
        }

        // 5. Compositor-thread parallax on full-bleed campaign media + smooth settle
        const parallaxMedia = gsap.utils.toArray<HTMLElement>(
          "[data-gsap='parallax-media']",
          root,
        );
        for (const media of parallaxMedia) {
          media.classList.add("mks-scroll-parallax");
          gsap.from(media, {
            opacity: 0.7,
            duration: 0.9,
            ease: "power2.out",
            clearProps: "opacity",
            scrollTrigger: {
              trigger: media,
              start: "top 90%",
              once: true,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { dependencies: [rootId] },
  );

  if (!showScrollProgress) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] bg-transparent"
    >
      <div className="mks-scroll-progress h-full w-full origin-left scale-x-0 bg-accent" />
    </div>
  );
}
