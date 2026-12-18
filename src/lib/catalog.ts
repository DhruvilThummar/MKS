import type { Product } from "../data/catalog";
import { type CurrencyCode, resolveProductPrice } from "./currency";

export type CatalogFilters = {
  query?: string;
  category?: string;
  collection?: string;
  metal?: string;
  min?: number;
  max?: number;
  sort?: string;
  currency?: CurrencyCode;
  eurToGbpRate?: number;
};

export function filterCatalog(products: Product[], filters: CatalogFilters): Product[] {
  const currency = filters.currency ?? "EUR";
  const rate = filters.eurToGbpRate ?? 0.855;
  const searchQuery = filters.query?.trim().toLowerCase() ?? "";

  function effectivePrice(product: Product): number | null {
    if (currency === "EUR" && !filters.eurToGbpRate && product.priceType !== "ON_ETSY") {
      return product.priceEUR;
    }
    return resolveProductPrice(product, currency, rate).amount;
  }

  const filtered = products.filter((product) => {
    if (searchQuery) {
      const haystack = [
        product.title,
        product.category,
        product.metal ?? "",
        product.gemstones ?? "",
        product.description,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(searchQuery)) {
        return false;
      }
    }
    if (
      filters.category &&
      product.category.toLowerCase() !== filters.category.toLowerCase() &&
      product.categorySlug?.toLowerCase() !== filters.category.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.collection &&
      !product.collections?.some(
        (col) =>
          col.slug.toLowerCase() === filters.collection?.toLowerCase() ||
          col.name.toLowerCase() === filters.collection?.toLowerCase(),
      )
    ) {
      return false;
    }
    if (filters.metal && product.metal?.toLowerCase() !== filters.metal.toLowerCase()) {
      return false;
    }
    const price = effectivePrice(product);
    if (filters.min !== undefined && (price === null || price < filters.min)) {
      return false;
    }
    if (filters.max !== undefined && (price === null || price > filters.max)) {
      return false;
    }
    return true;
  });

  switch (filters.sort) {
    case "newest":
      return [...filtered].reverse();
    case "price-low":
      return [...filtered].sort(
        (a, b) =>
          (effectivePrice(a) ?? Number.POSITIVE_INFINITY) -
          (effectivePrice(b) ?? Number.POSITIVE_INFINITY),
      );
    case "price-high":
      return [...filtered].sort(
        (a, b) =>
          (effectivePrice(b) ?? Number.NEGATIVE_INFINITY) -
          (effectivePrice(a) ?? Number.NEGATIVE_INFINITY),
      );
    default:
      return [...filtered].sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      );
  }
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize = 24,
): {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
} {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    pageSize,
    totalItems,
    totalPages,
  };
}
