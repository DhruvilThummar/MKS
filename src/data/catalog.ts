export type ProductImageDTO = {
  id: string;
  url: string;
  alt: string;
  focalX: number;
  focalY: number;
  sortOrder: number;
};

export type ProductCollectionRef = {
  slug: string;
  name: string;
};

export type Product = {
  id?: string;
  slug: string;
  title: string;
  category: string;
  categorySlug?: string;
  metal: string | null;
  materialDetails?: string | null;
  gemstones?: string | null;
  customizationNotes?: string | null;
  priceEUR: number | null;
  priceGBP: number | null;
  priceType: "FIXED" | "FROM" | "ON_ETSY";
  priceVerifiedAt?: string | null;
  etsyUrl: string | null;
  linkStatus?: string | null;
  description: string;
  featured?: boolean;
  sortOrder?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalSlug?: string | null;
  images?: ProductImageDTO[];
  collections?: ProductCollectionRef[];
};

export type CategoryDTO = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type CollectionDTO = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  bannerUrl: string | null;
  isFeatured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type FaqCategoryDTO = {
  id: string;
  name: string;
  sortOrder: number;
  items: Array<{
    id: string;
    question: string;
    answer: string;
    sortOrder: number;
    lastReviewedAt: string | null;
  }>;
};

export const catalog: Product[] = [];

export const featuredProducts: Product[] = [];

export const previewCategories: CategoryDTO[] = [
  { id: "cat-rings", slug: "rings", name: "Rings", description: "Considered bands, signets, and solitaire settings.", imageUrl: "/images/preview/signet-ring.jpg", sortOrder: 1, seoTitle: null, seoDescription: null },
  { id: "cat-necklaces", slug: "necklaces", name: "Necklaces", description: "Fine chains and heirloom pendants made to layer.", imageUrl: "/images/preview/solitaire-necklace.jpg", sortOrder: 2, seoTitle: null, seoDescription: null },
  { id: "cat-earrings", slug: "earrings", name: "Earrings", description: "Quietly luminous studs, hoops, and drops.", imageUrl: "/images/preview/diamond-drop-earrings.jpg", sortOrder: 3, seoTitle: null, seoDescription: null },
  { id: "cat-bracelets", slug: "bracelets", name: "Bracelets", description: "Delicate links and everyday wrist silhouettes.", imageUrl: "/images/preview/fine-chain-bracelet.jpg", sortOrder: 4, seoTitle: null, seoDescription: null },
  { id: "cat-bridal", slug: "bridal", name: "Bridal", description: "Engagement rings and wedding bands crafted for lasting milestones.", imageUrl: "/images/preview/band-ring.jpg", sortOrder: 5, seoTitle: null, seoDescription: null },
];

export const previewCollections: CollectionDTO[] = [
  { id: "col-everyday", slug: "everyday-essentials", name: "Everyday Essentials", description: "Understated fine jewelry designed for daily wear.", bannerUrl: "/images/preview/collection-everyday.jpg", isFeatured: true, sortOrder: 1, seoTitle: null, seoDescription: null },
  { id: "col-bridal", slug: "bridal-edit", name: "The Bridal Edit", description: "Considered rings and earrings for vows and celebrations.", bannerUrl: "/images/preview/collection-bridal.jpg", isFeatured: true, sortOrder: 2, seoTitle: null, seoDescription: null },
  { id: "col-gold", slug: "gold-classics", name: "Gold Classics", description: "Enduring silhouettes shaped with clean proportion.", bannerUrl: "/images/preview/collection-gold.jpg", isFeatured: true, sortOrder: 3, seoTitle: null, seoDescription: null },
  { id: "col-diamonds", slug: "timeless-diamonds", name: "Timeless Diamonds", description: "Luminous stone-set pieces with quiet presence.", bannerUrl: "/images/preview/collection-diamonds.jpg", isFeatured: true, sortOrder: 4, seoTitle: null, seoDescription: null },
];

export const previewFaqCategories: FaqCategoryDTO[] = [
  {
    id: "faq-orders",
    name: "Orders & Payments",
    sortOrder: 1,
    items: [
      {
        id: "faq-orders-1",
        question: "How do I purchase a piece from MKS Fine Jewelry?",
        answer:
          "Clicking View & Buy on Etsy redirects you directly to the matching listing on our official Etsy store, where checkout, payment methods, and order confirmation are handled securely by Etsy.",
        sortOrder: 1,
        lastReviewedAt: null,
      },
      {
        id: "faq-orders-2",
        question: "Are prices shown on this website final?",
        answer:
          "Prices displayed in EUR or GBP are indicative. Final pricing, local VAT or sales taxes, and shipping options are confirmed at Etsy checkout before you place an order.",
        sortOrder: 2,
        lastReviewedAt: null,
      },
    ],
  },
  {
    id: "faq-shipping",
    name: "Shipping & Delivery",
    sortOrder: 2,
    items: [
      {
        id: "faq-shipping-1",
        question: "Where do you ship and how are duties handled?",
        answer:
          "Shipping destinations, carrier options, dispatch timeframes, and applicable customs or VAT calculations are displayed on each Etsy listing and confirmed in Etsy checkout.",
        sortOrder: 1,
        lastReviewedAt: null,
      },
    ],
  },
  {
    id: "faq-materials",
    name: "Materials & Quality",
    sortOrder: 3,
    items: [
      {
        id: "faq-materials-1",
        question: "Where can I check metal purity and gemstone details?",
        answer:
          "Each product page lists verified metal, material, and gemstone details entered by MKS Fine Jewelry, alongside the complete specification on the linked Etsy listing.",
        sortOrder: 1,
        lastReviewedAt: null,
      },
    ],
  },
  {
    id: "faq-returns",
    name: "Returns & Support",
    sortOrder: 4,
    items: [
      {
        id: "faq-returns-1",
        question: "What is your return and exchange policy?",
        answer:
          "Return eligibility, cancellation windows, and Etsy Purchase Protection terms are governed by the official MKS Fine Jewelry Etsy shop policies and shown on each Etsy listing prior to checkout.",
        sortOrder: 1,
        lastReviewedAt: null,
      },
    ],
  },
];
