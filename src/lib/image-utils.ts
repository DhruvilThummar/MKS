export function isOptimizedImageSource(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return (
      host === "res.cloudinary.com" ||
      host.endsWith(".supabase.co") ||
      host === "i.etsystatic.com"
    );
  } catch {
    return false;
  }
}

export const BUILT_IN_GALLERY_IMAGES = [
  { label: "Hero Campaign (Model)", url: "/images/preview/hero-campaign.jpg" },
  { label: "Hero Lookbook (Silk)", url: "/images/preview/hero-lookbook.jpg" },
  { label: "Signet Ring", url: "/images/preview/signet-ring.jpg" },
  { label: "Solitaire Necklace", url: "/images/preview/solitaire-necklace.jpg" },
  { label: "Diamond Drop Earrings", url: "/images/preview/diamond-drop-earrings.jpg" },
  { label: "Fine Chain Bracelet", url: "/images/preview/fine-chain-bracelet.jpg" },
  { label: "Polished Gold Band", url: "/images/preview/band-ring.jpg" },
  { label: "Everyday Essentials", url: "/images/preview/collection-everyday.jpg" },
  { label: "The Bridal Edit", url: "/images/preview/collection-bridal.jpg" },
  { label: "Gold Classics", url: "/images/preview/collection-gold.jpg" },
  { label: "Timeless Diamonds", url: "/images/preview/collection-diamonds.jpg" },
  { label: "Atelier Craft", url: "/images/preview/atelier-craft.jpg" },
] as const;
