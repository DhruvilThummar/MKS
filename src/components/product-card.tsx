"use client";

import Image from "next/image";
import type { Product } from "@/data/catalog";
import { resolveProductPrice } from "@/lib/currency";
import { useCurrency } from "./currency-context";
import { ExternalArrow } from "./icons";
import { useProductQuickView } from "./product-quick-view";

function metalSwatchClass(metal: string | null | undefined): string {
  const value = (metal ?? "").toLowerCase();
  if (value.includes("rose")) return "bg-[#d9a79c]";
  if (value.includes("silver") || value.includes("platinum") || value.includes("white")) {
    return "bg-[#d5d7da]";
  }
  return "bg-accent/85";
}

export function ProductCard({
  product,
  placement = "shop",
  priority = false,
}: {
  product: Product;
  placement?: string;
  priority?: boolean;
}) {
  const { currency, eurToGbpRate } = useCurrency();
  const { openQuickView } = useProductQuickView();
  const resolvedPrice = resolveProductPrice(product, currency, eurToGbpRate);
  const primaryImage = product.images?.[0];
  const secondaryImage = product.images?.[1];
  const isAvailable =
    Boolean(product.etsyUrl) && product.linkStatus !== "UNAVAILABLE";

  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={() => openQuickView(product, placement)}
        className="block w-full text-left"
        aria-label={`Open ${product.title} quick view`}
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-surface-alt">
          {primaryImage ? (
            <>
              <Image
                src={primaryImage.url}
                alt={primaryImage.alt}
                fill
                priority={priority}
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={`object-cover transition-all duration-700 ease-out group-hover:scale-[1.04] ${
                  secondaryImage ? "group-hover:opacity-0" : ""
                }`}
                style={{
                  objectPosition: `${primaryImage.focalX * 100}% ${primaryImage.focalY * 100}%`,
                }}
              />
              {secondaryImage && (
                <Image
                  src={secondaryImage.url}
                  alt={secondaryImage.alt}
                  fill
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover opacity-0 transition-all duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
                  style={{
                    objectPosition: `${secondaryImage.focalX * 100}% ${secondaryImage.focalY * 100}%`,
                  }}
                />
              )}
            </>
          ) : (
            <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04] [background:radial-gradient(circle_at_50%_58%,transparent_0_12%,rgba(197,168,128,.75)_12.5%_14%,transparent_14.5%),linear-gradient(145deg,#eee9df,#dcd3c4)]" />
          )}

          {product.featured && (
            <span className="absolute left-2 top-2 bg-bg/90 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.14em] text-text backdrop-blur-sm sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">
              Featured
            </span>
          )}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-3 hidden items-center justify-center bg-bg/92 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-text opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:flex md:translate-y-1.5"
          >
            {isAvailable ? "Open on Etsy ↗" : "Quick View"}
          </span>
        </div>
      </button>

      <div className="flex flex-1 flex-col pt-2.5 sm:pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => openQuickView(product, placement)}
            className="min-w-0 flex-1 text-left"
          >
            <p className="text-[9px] uppercase tracking-[0.14em] text-text-muted sm:text-[10px]">
              {product.category}
            </p>
            <h3 className="mt-1 line-clamp-2 text-[13px] font-medium leading-snug text-text transition-colors group-hover:text-text-muted sm:text-sm sm:leading-5">
              {product.title}
            </h3>
          </button>

          {isAvailable && (
            <button
              type="button"
              onClick={() => openQuickView(product, placement)}
              className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center text-text-muted transition-colors hover:text-text sm:mt-1 sm:size-8"
              aria-label={`Shop ${product.title} on Etsy`}
              title="Open on Etsy"
            >
              <ExternalArrow />
            </button>
          )}
        </div>

        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-text-muted">
          {product.metal && (
            <span
              aria-hidden="true"
              className={`inline-block size-2.5 shrink-0 rounded-full border border-border ${metalSwatchClass(product.metal)}`}
            />
          )}
          <span className="truncate">{product.metal ?? "Material details pending"}</span>
        </p>

        <div className="mt-2 pt-1">
          {resolvedPrice.amount !== null ? (
            <p className="text-sm font-medium text-text">
              {resolvedPrice.formatted}{" "}
              <span className="text-[11px] font-normal text-text-muted">
                ({resolvedPrice.basisLabel})
              </span>
            </p>
          ) : (
            <p className="text-xs text-text-muted">{resolvedPrice.formatted}</p>
          )}
        </div>
      </div>
    </article>
  );
}
