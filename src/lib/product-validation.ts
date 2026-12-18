import { isAllowlistedEtsyUrl, isValidProductSlug } from "@/lib/etsy";

export type ProductPublishCandidate = {
  title: string;
  slug: string;
  categoryId: string | null;
  etsyUrl: string | null;
  priceType: "FIXED" | "FROM" | "ON_ETSY";
  priceEUR: number | null;
  priceGBP: number | null;
  seoTitle: string | null;
  seoDescription: string | null;
  images: Array<{
    url: string;
    alt: string;
    rightsConfirmed: boolean;
  }>;
};

export function validateProductForPublish(
  product: ProductPublishCandidate,
  options: { allowEtsyMe?: boolean } = {},
): string[] {
  const errors: string[] = [];

  if (!product.title.trim()) {
    errors.push("Title is required.");
  }
  if (!isValidProductSlug(product.slug)) {
    errors.push("Slug must contain lowercase letters, numbers, and hyphens only.");
  }
  if (!product.categoryId) {
    errors.push("A primary category is required before publishing.");
  }
  if (!product.etsyUrl || !isAllowlistedEtsyUrl(product.etsyUrl, { allowShortlinks: options.allowEtsyMe })) {
    errors.push("A valid HTTPS Etsy listing URL is required before publishing.");
  }
  if (product.priceType !== "ON_ETSY" && product.priceEUR === null && product.priceGBP === null) {
    errors.push("Set a EUR or GBP price, or select 'Price on Etsy'.");
  }
  if (!product.seoTitle?.trim()) {
    errors.push("SEO title is required before publishing.");
  }
  if (!product.seoDescription?.trim()) {
    errors.push("SEO description is required before publishing.");
  }

  const validMainImage = product.images.some(
    (img) => img.url.trim().length > 0 && img.alt.trim().length > 0 && img.rightsConfirmed,
  );
  if (!validMainImage) {
    errors.push("At least one image with alt text and rights confirmed is required.");
  }

  return errors;
}
