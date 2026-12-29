"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { Product } from "@/data/catalog";
import { filterCatalog, paginateItems } from "@/lib/catalog";
import { INDICATIVE_PRICE_NOTE } from "@/lib/currency";
import { useCurrency } from "./currency-context";
import { SearchIcon } from "./icons";
import { ProductCard } from "./product-card";
import { VirtualGrid } from "./virtual-grid";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

const fieldClass = "min-h-11 w-full border border-border bg-bg px-3 text-sm";

export function CatalogBrowser({
  products,
  basePath = "/shop",
  placement = "shop",
  hideCategoryFilter = false,
  hideCollectionFilter = false,
  pageSize = 60,
}: {
  products: Product[];
  basePath?: string;
  placement?: string;
  hideCategoryFilter?: boolean;
  hideCollectionFilter?: boolean;
  pageSize?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { currency, eurToGbpRate } = useCurrency();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const queryParam = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const collection = searchParams.get("collection") ?? "";
  const metal = searchParams.get("metal") ?? "";
  const minValue = searchParams.get("min") ?? "";
  const maxValue = searchParams.get("max") ?? "";
  const sort = searchParams.get("sort") ?? "featured";
  const pageParam = Number(searchParams.get("page") ?? "1") || 1;

  const activeFilterCount = [
    queryParam,
    !hideCategoryFilter && category,
    !hideCollectionFilter && collection,
    metal,
    minValue,
    maxValue,
  ].filter(Boolean).length;

  const filtered = useMemo(
    () =>
      filterCatalog(products, {
        query: queryParam,
        category: hideCategoryFilter ? undefined : category,
        collection: hideCollectionFilter ? undefined : collection,
        metal,
        min: minValue ? Number(minValue) : undefined,
        max: maxValue ? Number(maxValue) : undefined,
        sort,
        currency,
        eurToGbpRate,
      }),
    [
      products,
      queryParam,
      hideCategoryFilter,
      category,
      hideCollectionFilter,
      collection,
      metal,
      minValue,
      maxValue,
      sort,
      currency,
      eurToGbpRate,
    ],
  );

  const paged = useMemo(
    () => paginateItems(filtered, pageParam, pageSize),
    [filtered, pageParam, pageSize],
  );

  useGSAP(
    () => {
      const grid = gridRef.current;
      if (!grid || paged.items.length > 16) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const cards = grid.querySelectorAll<HTMLElement>("[data-gsap='catalog-card']");
        if (cards.length === 0) return;

        gsap.set(cards, { y: 24, opacity: 0 });
        ScrollTrigger.batch(cards, {
          start: "top 88%",
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              y: 0,
              opacity: 1,
              duration: 0.7,
              stagger: 0.055,
              ease: "power3.out",
              clearProps: "transform,opacity",
            });
          },
        });
      });

      return () => mm.revert();
    },
    { scope: gridRef, dependencies: [paged.items] },
  );

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products],
  );
  const collections = useMemo(() => {
    const map = new Map<string, string>();
    for (const product of products) {
      for (const col of product.collections ?? []) {
        map.set(col.slug, col.name);
      }
    }
    return [...map.entries()];
  }, [products]);
  const metals = useMemo(
    () => [...new Set(products.flatMap((product) => (product.metal ? [product.metal] : [])))].sort(),
    [products],
  );

  const hasFilters = Boolean(
    queryParam ||
      (!hideCategoryFilter && category) ||
      (!hideCollectionFilter && collection) ||
      metal ||
      minValue ||
      maxValue,
  );

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    const query = params.toString();
    router.push(query ? `${pathname || basePath}?${query}` : pathname || basePath, {
      scroll: false,
    });
  }

  function pageHref(targetPage: number): string {
    const params = new URLSearchParams(searchParams.toString());
    if (targetPage <= 1) params.delete("page");
    else params.set("page", String(targetPage));
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  }

  const currencySymbol = currency === "GBP" ? "£" : "€";

  return (
    <>
      {!hideCategoryFilter && categories.length > 1 && (
        <div
          role="navigation"
          aria-label="Quick category filter"
          className="no-scrollbar mt-6 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1"
        >
          <button
            type="button"
            onClick={() => updateParam("category", "")}
            className={`min-h-9 shrink-0 border px-4 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
              !category
                ? "border-text bg-text text-white"
                : "border-border bg-bg text-text-muted hover:border-text hover:text-text"
            }`}
          >
            All Pieces
          </button>
          {categories.map((value) => {
            const active = category.toLowerCase() === value.toLowerCase();
            return (
              <button
                key={value}
                type="button"
                onClick={() => updateParam("category", active ? "" : value)}
                className={`min-h-9 shrink-0 border px-4 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? "border-text bg-text text-white"
                    : "border-border bg-bg text-text-muted hover:border-text hover:text-text"
                }`}
              >
                {value}
              </button>
            );
          })}
        </div>
      )}

      <section className="mt-5 border-y border-border py-4 sm:mt-6 sm:py-5" aria-label="Catalog filters">
        <div className="mb-4 flex items-center gap-2 border border-border bg-bg px-3 md:hidden">
          <SearchIcon className="size-4 shrink-0 text-text-muted" />
          <input
            type="search"
            aria-label="Search pieces"
            placeholder="Search pieces, metals..."
            value={queryParam}
            onChange={(event) => updateParam("q", event.target.value)}
            className="min-h-10 w-full bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none"
          />
          {queryParam && (
            <button
              type="button"
              onClick={() => updateParam("q", "")}
              className="text-xs uppercase tracking-[0.1em] text-text-muted"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 md:hidden">
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className="inline-flex min-h-10 items-center gap-2 border border-border bg-bg px-3.5 text-xs font-medium uppercase tracking-[0.14em] text-text"
          >
            <span>{filtersOpen ? "Hide Filters" : "Filters & Sort"}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-text text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
          <span className="text-xs text-text-muted">
            {paged.totalItems} {paged.totalItems === 1 ? "piece" : "pieces"}
          </span>
        </div>

        <div
          className={`${filtersOpen ? "mt-4 grid" : "hidden"} gap-3.5 sm:grid-cols-2 md:mt-0 md:grid lg:grid-cols-6 lg:gap-4`}
        >
          <label className="hidden text-xs text-text-muted md:block">
            Search
            <input
              type="search"
              placeholder="Keyword..."
              value={queryParam}
              onChange={(event) => updateParam("q", event.target.value)}
              className={`${fieldClass} mt-2`}
            />
          </label>
          {!hideCategoryFilter && (
            <label className="text-xs text-text-muted">
              Category
              <select
                className={`${fieldClass} mt-2`}
                value={category}
                onChange={(event) => updateParam("category", event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          )}

          {!hideCollectionFilter && (
            <label className="text-xs text-text-muted">
              Collection
              <select
                className={`${fieldClass} mt-2`}
                value={collection}
                onChange={(event) => updateParam("collection", event.target.value)}
              >
                <option value="">All collections</option>
                {collections.map(([slug, name]) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="text-xs text-text-muted">
            Metal / Material
            <select
              className={`${fieldClass} mt-2`}
              value={metal}
              onChange={(event) => updateParam("metal", event.target.value)}
            >
              <option value="">All materials</option>
              {metals.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-text-muted">
            Minimum ({currencySymbol})
            <input
              className={`${fieldClass} mt-2`}
              type="number"
              min="0"
              inputMode="decimal"
              value={minValue}
              onChange={(event) => updateParam("min", event.target.value)}
            />
          </label>

          <label className="text-xs text-text-muted">
            Maximum ({currencySymbol})
            <input
              className={`${fieldClass} mt-2`}
              type="number"
              min="0"
              inputMode="decimal"
              value={maxValue}
              onChange={(event) => updateParam("max", event.target.value)}
            />
          </label>

          <label className="text-xs text-text-muted">
            Sort
            <select
              className={`${fieldClass} mt-2`}
              value={sort}
              onChange={(event) => updateParam("sort", event.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-text-muted">
            {paged.totalItems} {paged.totalItems === 1 ? "piece" : "pieces"}
          </p>
          <p className="mt-1 text-xs text-text-muted">{INDICATIVE_PRICE_NOTE}</p>
        </div>
        {hasFilters && (
          <button
            type="button"
            className="min-h-11 text-sm underline underline-offset-4"
            onClick={() => router.push(basePath, { scroll: false })}
          >
            Reset filters
          </button>
        )}
      </div>

      {paged.items.length ? (
        <>
          <VirtualGrid
            items={paged.items}
            getKey={(product) => product.slug}
            gridRef={gridRef}
            gridClassName="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 min-[375px]:gap-x-3.5 min-[375px]:gap-y-8 sm:mt-8 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4"
            renderItem={(product, index) => (
              <ProductCard
                product={product}
                placement={placement}
                priority={index < 4}
              />
            )}
          />

          {paged.totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-14 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-8"
            >
              {Array.from({ length: paged.totalPages }, (_, index) => index + 1).map(
                (num) => {
                  const active = num === paged.page;
                  return (
                    <Link
                      key={num}
                      href={pageHref(num)}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex size-11 items-center justify-center border text-sm ${
                        active
                          ? "border-text bg-text text-white"
                          : "border-border text-text hover:border-text"
                      }`}
                    >
                      {num}
                    </Link>
                  );
                },
              )}
            </nav>
          )}
        </>
      ) : (
        <div className="mt-8 border-y border-border py-14 text-center">
          <p className="font-serif text-3xl">
            {products.length === 0
              ? "New pieces are coming soon."
              : "No pieces match these filters."}
          </p>
          <p className="mt-3 text-sm text-text-muted">
            {products.length === 0
              ? "Explore our curated collections or visit our official Etsy store."
              : "Try another filter or clear the price range."}
          </p>
          {hasFilters ? (
            <button
              type="button"
              className="mt-5 min-h-11 border-b border-text text-sm"
              onClick={() => router.push(basePath, { scroll: false })}
            >
              Reset filters
            </button>
          ) : (
            <Link
              href="/collections"
              className="mt-5 inline-flex min-h-11 items-center border-b border-text text-sm"
            >
              Browse Collections
            </Link>
          )}
        </div>
      )}
    </>
  );
}
