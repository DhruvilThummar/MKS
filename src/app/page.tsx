import Image from "next/image";
import Link from "next/link";
import { GsapHomeEffects } from "@/components/gsap-motion";
import { HomeProductShowcase } from "@/components/home-product-showcase";
import { Arrow, ExternalArrow } from "@/components/icons";
import { ShopTheLook } from "@/components/shop-the-look";
import {
  getPublishedCategories,
  getPublishedCollections,
  getPublishedProducts,
} from "@/lib/catalog-data";
import { isOptimizedImageSource } from "@/lib/image-utils";
import { getSiteSettings } from "@/lib/settings";

export default async function Home() {
  const [{ products }, categories, collections, settings] = await Promise.all([
    getPublishedProducts(),
    getPublishedCategories(),
    getPublishedCollections(),
    getSiteSettings(),
  ]);

  const featuredCollections = collections.filter((c) => c.isFeatured);
  const heroSplitCollections = featuredCollections.slice(0, 2);
  const trioCollections = featuredCollections.slice(2, 5);
  const approvedClaims = settings.claimsRegister.filter((c) => c.approved);
  const curatedInstagram = settings.instagramImages.slice(0, 6);

  const categoryTiles = [
    ...categories.slice(0, 5).map((cat) => ({
      name: cat.name,
      href: `/category/${cat.slug}`,
      imageUrl: cat.imageUrl,
    })),
    {
      name: "Bespoke",
      href: "/bespoke",
      imageUrl: "/images/preview/atelier-craft.jpg",
    },
  ];

  const previewInstagramTiles = [
    { url: "/images/preview/hero-lookbook.jpg", alt: "Editorial gold jewelry lookbook" },
    { url: "/images/preview/signet-ring.jpg", alt: "Sculpted 18k gold signet ring on travertine" },
    { url: "/images/preview/solitaire-necklace.jpg", alt: "Solitaire diamond pendant necklace on cream linen" },
    { url: "/images/preview/diamond-drop-earrings.jpg", alt: "Diamond drop earrings on alabaster marble" },
    { url: "/images/preview/collection-bridal.jpg", alt: "Bridal diamond solitaire and earrings on ivory silk" },
    { url: "/images/preview/atelier-craft.jpg", alt: "MKS Fine Jewelry atelier bench and bespoke sketches" },
  ];

  return (
    <main id="mks-home-main" className="relative">
      <GsapHomeEffects rootId="mks-home-main" showScrollProgress />
      {/* 1. Mejuri-Style Split Desktop / Full-Bleed Mobile Campaign Hero */}
        <section
          data-gsap="hero-section"
          className="relative isolate flex min-h-[84svh] items-end overflow-hidden bg-text sm:min-h-[86svh] lg:min-h-[88svh]"
        >
          <div
            data-gsap="hero-media"
            className="absolute inset-0 grid lg:grid-cols-2"
          >
            <div className="relative h-full w-full overflow-hidden">
              <Image
                src={settings.heroPrimaryImageUrl}
                alt={settings.heroPrimaryImageAlt}
                fill
                priority
                unoptimized={!isOptimizedImageSource(settings.heroPrimaryImageUrl)}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[50%_25%] lg:object-center"
              />
            </div>
            <div className="relative hidden h-full w-full overflow-hidden lg:block">
              <Image
                src={settings.heroSecondaryImageUrl}
                alt={settings.heroSecondaryImageAlt}
                fill
                priority
                unoptimized={!isOptimizedImageSource(settings.heroSecondaryImageUrl)}
                sizes="50vw"
                className="object-cover object-center"
              />
            </div>
          </div>

          <div
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/35 lg:from-black/75 lg:via-black/20"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1380px] px-4 pb-8 pt-24 text-white sm:px-6 sm:pb-14 sm:pt-32 lg:px-10 lg:pb-20">
            <div className="max-w-xl">
              <p
                data-gsap="hero-item"
                className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/85 sm:text-[11px]"
              >
                Fine Jewelry · Everyday Luxury
              </p>

              <h1
                data-gsap="hero-item"
                className="mt-2.5 font-serif text-[2rem] font-normal leading-[1.04] tracking-[-0.02em] text-white sm:mt-4 sm:text-5xl lg:text-[4.5rem] lg:leading-[0.96]"
              >
                {settings.tagline}
              </h1>

              <p
                data-gsap="hero-item"
                className="mt-2.5 max-w-sm text-[13px] leading-5 text-white/90 sm:mt-4 sm:max-w-md sm:text-base sm:leading-6"
              >
                Fine jewelry designed with intention and crafted to be cherished every single day.
              </p>

              <div
                data-gsap="hero-item"
                className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-4"
              >
                <Link
                  href="/shop"
                  className="inline-flex min-h-11 items-center justify-center gap-2 bg-white px-4 text-[11px] font-medium uppercase tracking-[0.15em] text-text transition-colors hover:bg-bg sm:min-h-12 sm:px-7"
                >
                  Shop Now
                  <Arrow />
                </Link>
                <Link
                  href="/bespoke"
                  className="inline-flex min-h-11 items-center justify-center border border-white/70 bg-black/20 px-4 text-[11px] font-medium uppercase tracking-[0.14em] text-white backdrop-blur-sm transition-colors hover:bg-white/15 sm:min-h-12 sm:border-0 sm:border-b sm:border-white/80 sm:bg-transparent sm:px-1 sm:backdrop-blur-none sm:hover:bg-transparent sm:hover:opacity-80"
                >
                  Explore Bespoke
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Subtle Editorial Standards Strip */}
        <section
          aria-label="MKS Maison standards"
          className="border-b border-border bg-surface-alt/85"
        >
          <div className="no-scrollbar mx-auto flex max-w-[1380px] items-center gap-6 overflow-x-auto px-4 py-3.5 text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted sm:px-6 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:text-center lg:px-10">
            <span className="shrink-0 whitespace-nowrap text-text">
              01 · Curated Everyday Luxury
            </span>
            <span className="shrink-0 whitespace-nowrap">
              02 · Verified Material Details
            </span>
            <span className="shrink-0 whitespace-nowrap">
              03 · Official Etsy Checkout
            </span>
            <span className="shrink-0 whitespace-nowrap">
              04 · Direct Bespoke Dialogue
            </span>
          </div>
        </section>

        {/* 2. Shop by Category — Horizontal Swipe Strip on Mobile, 6-Col Row on Desktop */}
        <section className="mx-auto max-w-[1380px] px-4 pt-12 pb-2 sm:px-6 sm:pt-16 sm:pb-4 lg:px-10 lg:pt-20">
          <div
            data-gsap="reveal-up"
            className="flex flex-wrap items-end justify-between gap-4"
          >
            <h2 className="font-serif text-2xl font-normal tracking-[-0.02em] sm:text-4xl">
              Shop by category
            </h2>
            <Link
              href="/shop"
              className="inline-flex min-h-10 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-text underline decoration-border underline-offset-8 transition-colors hover:decoration-text"
            >
              All pieces
              <Arrow className="size-3.5" />
            </Link>
          </div>

          <div
            data-gsap="stagger-group"
            className="no-scrollbar -mx-4 mt-6 grid auto-cols-[42%] grid-flow-col gap-3 overflow-x-auto px-4 pb-2 snap-x snap-mandatory sm:mx-0 sm:mt-8 sm:auto-cols-[30%] sm:gap-4 sm:px-0 lg:grid-flow-row lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:pb-0"
          >
            {categoryTiles.map((tile) => (
              <Link
                key={tile.name}
                href={tile.href}
                data-gsap="stagger-item"
                className="group block snap-start"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-surface-alt lg:aspect-square">
                  {tile.imageUrl ? (
                    <Image
                      src={tile.imageUrl}
                      alt={tile.name}
                      fill
                      sizes="(max-width: 640px) 44vw, (max-width: 1024px) 30vw, 16vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                  ) : (
                    <div className="h-full w-full bg-[linear-gradient(145deg,#f0ede6,#e2d9c9)]" />
                  )}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 sm:mt-3">
                  <span className="text-[13px] font-medium tracking-[-0.01em] text-text sm:text-sm">
                    {tile.name}
                  </span>
                  <Arrow className="size-3.5 text-text-muted opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Interactive Product Carousel with Category Tabs */}
        <HomeProductShowcase products={products} />

        {/* 4. Interactive "Shop the Stack" Hotspot Showcase */}
        {settings.shopTheLook.enabled && (
          <div className="border-t border-border bg-surface-alt/55">
            <ShopTheLook products={products} config={settings.shopTheLook} />
          </div>
        )}

        {/* 5. 2-Up Full-Bleed Iconic Campaign Split */}
        {heroSplitCollections.length > 0 && (
          <section aria-label="Featured editorial campaigns">
            <div className="grid md:grid-cols-2">
              {heroSplitCollections.map((collection) => (
                <Link
                  key={collection.slug}
                  href={`/collections/${collection.slug}`}
                  data-gsap="parallax-wrap"
                  className="group relative flex aspect-[4/4.2] items-end overflow-hidden bg-surface-alt sm:aspect-[5/4] lg:aspect-[1/1]"
                >
                  <div data-gsap="parallax-media" className="absolute inset-0">
                    {collection.bannerUrl ? (
                      <Image
                        src={collection.bannerUrl}
                        alt={collection.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="h-full w-full bg-[linear-gradient(145deg,#ebe6dc,#dcd3c4)]" />
                    )}
                  </div>
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
                    aria-hidden="true"
                  />
                  <div
                    data-gsap="reveal-up"
                    className="relative z-10 w-full p-5 text-white sm:p-12"
                  >
                    <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/80">
                      Iconic Edit
                    </p>
                    <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-[-0.01em] sm:mt-2 sm:text-4xl">
                      {collection.name}
                    </h2>
                    {collection.description && (
                      <p className="mt-1.5 max-w-md text-[13px] leading-5 text-white/85 sm:mt-2 sm:text-sm sm:leading-6">
                        {collection.description}
                      </p>
                    )}
                    <span className="mt-4 inline-flex items-center gap-2 border-b border-white/80 pb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-all group-hover:border-white sm:mt-5">
                      Shop the edit
                      <Arrow className="size-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 6. 3-Column Editorial Collection Trio — Swipeable Story Reel on Mobile */}
        {trioCollections.length > 0 && (
          <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
            <div
              data-gsap="reveal-up"
              className="flex flex-wrap items-end justify-between gap-4"
            >
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
                  Curated Stories
                </p>
                <h2 className="mt-2 font-serif text-2xl font-normal tracking-[-0.02em] sm:text-4xl">
                  Designed to layer, made to last
                </h2>
              </div>
              <Link
                href="/collections"
                className="inline-flex min-h-10 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-text underline decoration-border underline-offset-8 transition-colors hover:decoration-text"
              >
                View all collections
                <Arrow className="size-3.5" />
              </Link>
            </div>

            <div
              data-gsap="stagger-group"
              className="no-scrollbar -mx-4 mt-7 grid auto-cols-[78%] grid-flow-col gap-3.5 overflow-x-auto px-4 pb-2 snap-x snap-mandatory sm:mx-0 sm:mt-10 sm:auto-cols-[54%] sm:px-0 md:grid-flow-row md:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0"
            >
              {trioCollections.map((collection) => (
                <Link
                  key={collection.slug}
                  href={`/collections/${collection.slug}`}
                  data-gsap="stagger-item"
                  className="group block snap-start"
                >
                  <div
                    data-gsap="curtain-reveal"
                    className="relative aspect-[4/5] overflow-hidden bg-surface-alt"
                  >
                    {collection.bannerUrl ? (
                      <Image
                        src={collection.bannerUrl}
                        alt={collection.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="h-full w-full bg-[linear-gradient(145deg,#ebe6dc,#dcd3c4)]" />
                    )}
                  </div>
                  <h3 className="mt-4 font-serif text-2xl text-text">
                    {collection.name}
                  </h3>
                  {collection.description && (
                    <p className="mt-1.5 text-sm leading-6 text-text-muted">
                      {collection.description}
                    </p>
                  )}
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-text underline decoration-border underline-offset-4 transition-colors group-hover:decoration-text">
                    Explore
                    <Arrow className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 7. MKS 101 · Craft, Etsy Checkout & Bespoke Guide */}
        <section className="border-y border-border bg-surface-alt py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10">
            <div data-gsap="reveal-up">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
                MKS 101 · Fine Standards
              </p>
              <h2 className="mt-2 font-serif text-2xl font-normal tracking-[-0.02em] sm:text-4xl">
                How every piece is presented and purchased
              </h2>
            </div>

            {approvedClaims.length > 0 ? (
              <div
                data-gsap="stagger-group"
                className="mt-7 grid gap-6 sm:mt-10 md:grid-cols-3 md:gap-8"
              >
                {approvedClaims.map((claim, index) => (
                  <div
                    key={claim.id}
                    data-gsap="stagger-item"
                    className="border-t border-text/30 pt-5"
                  >
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                      0{index + 1}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-text">{claim.claimText}</p>
                    <p className="mt-3 text-xs text-text-muted">
                      Verified {claim.reviewedAt}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div
                data-gsap="stagger-group"
                className="mt-10 grid gap-8 md:grid-cols-3"
              >
                <Link
                  href="/shipping"
                  data-gsap="stagger-item"
                  className="group border-t border-text/30 pt-5 transition-colors hover:border-text"
                >
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                    01 · Official Etsy Checkout
                  </p>
                  <p className="mt-3 text-sm leading-6 text-text-muted">
                    All payments, shipping options, local taxes, and order tracking are handled securely on our official Etsy store.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-text">
                    Shipping &amp; Buying
                    <Arrow className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>

                <Link
                  href="/about"
                  data-gsap="stagger-item"
                  className="group border-t border-text/30 pt-5 transition-colors hover:border-text"
                >
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                    02 · Clear Material Details
                  </p>
                  <p className="mt-3 text-sm leading-6 text-text-muted">
                    Metal purity, gemstone specifications, and indicative EUR/GBP prices are published only once reviewed by MKS.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-text">
                    Our Approach
                    <Arrow className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>

                <Link
                  href="/bespoke"
                  data-gsap="stagger-item"
                  className="group border-t border-text/30 pt-5 transition-colors hover:border-text"
                >
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-muted">
                    03 · Direct Bespoke Dialogue
                  </p>
                  <p className="mt-3 text-sm leading-6 text-text-muted">
                    Custom jewelry inquiries go straight to the MKS studio without obligation or automatic payment commitment.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-text">
                    Start an Inquiry
                    <Arrow className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* 8. Community / Styled On You */}
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <div
            data-gsap="reveal-up"
            className="flex flex-wrap items-end justify-between gap-4"
          >
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
                Styled On You
              </p>
              <h2 className="mt-2 font-serif text-2xl font-normal tracking-[-0.02em] sm:text-4xl">
                {settings.instagramHandle || "@mksfinejewelry"}
              </h2>
            </div>
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-text underline decoration-border underline-offset-8 hover:decoration-text"
              >
                Follow on Instagram
                <ExternalArrow />
              </a>
            )}
          </div>

          <div
            data-gsap="stagger-group"
            className="mt-6 grid grid-cols-3 gap-1.5 sm:mt-8 sm:gap-2 lg:grid-cols-6"
          >
            {curatedInstagram.length > 0
              ? curatedInstagram.map((item, index) => (
                  <a
                    key={`${item.url}-${index}`}
                    href={item.href || settings.instagramUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-gsap="stagger-item"
                    className="group relative aspect-square overflow-hidden bg-surface-alt"
                  >
                    <Image
                      src={item.url}
                      alt={item.alt}
                      fill
                      unoptimized={!isOptimizedImageSource(item.url)}
                      sizes="(max-width: 768px) 50vw, 16vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  </a>
                ))
              : previewInstagramTiles.map((item) => (
                  <a
                    key={item.url}
                    href={settings.instagramUrl || "/shop"}
                    target={settings.instagramUrl ? "_blank" : undefined}
                    rel={settings.instagramUrl ? "noopener noreferrer" : undefined}
                    data-gsap="stagger-item"
                    className="group relative aspect-square overflow-hidden bg-surface-alt"
                  >
                    <Image
                      src={item.url}
                      alt={item.alt}
                      fill
                      unoptimized={!isOptimizedImageSource(item.url)}
                      sizes="(max-width: 768px) 50vw, 16vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  </a>
                ))}
          </div>
        </section>
      </main>
  );
}
