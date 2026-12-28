import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EditorialCarousel } from "@/components/editorial-carousel";
import { GsapHomeEffects } from "@/components/gsap-motion";
import { HeroCampaignCarousel } from "@/components/hero-campaign-carousel";
import { HomeProductShowcase } from "@/components/home-product-showcase";
import { Arrow, ExternalArrow } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { ShopTheLook } from "@/components/shop-the-look";
import { SocialIcon } from "@/components/social-icons";
import {
  getPublishedCategories,
  getPublishedCollections,
  getPublishedProducts,
} from "@/lib/catalog-data";
import { getEcbEurToGbpRate } from "@/lib/currency-server";
import { isOptimizedImageSource } from "@/lib/image-utils";
import { buildCollectionPageJsonLd, buildPageMetadata } from "@/lib/seo";
import { getActiveSocialLinks, getSiteSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const leadSlide = settings.heroSlides[0];
  return buildPageMetadata({
    description: settings.seoDefaultDescription,
    path: "/",
    imageUrl: leadSlide?.primaryImageUrl || settings.heroPrimaryImageUrl,
    imageAlt: leadSlide?.primaryImageAlt || settings.heroPrimaryImageAlt,
    brandName: settings.brandName,
  });
}

export default async function Home() {
  const [{ products }, categories, collections, settings, fx] = await Promise.all([
    getPublishedProducts(),
    getPublishedCategories(),
    getPublishedCollections(),
    getSiteSettings(),
    getEcbEurToGbpRate(),
  ]);

  const featuredCollections = collections.filter((c) => c.isFeatured);
  const heroSplitCollections = featuredCollections.slice(0, 2);
  const trioCollections = featuredCollections.slice(2, 5);
  const approvedClaims = settings.claimsRegister.filter((c) => c.approved);
  const curatedInstagram = settings.instagramImages.slice(0, 12);
  const activeSocialLinks = getActiveSocialLinks(settings);
  const { homeSections } = settings;

  const categoryTiles = [
    ...categories.map((cat) => ({
      name: cat.name,
      href: `/category/${cat.slug}`,
      imageUrl: cat.imageUrl,
    })),
    {
      name: homeSections.bespokeTileLabel,
      href: "/bespoke",
      imageUrl: homeSections.bespokeTileImageUrl,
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
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: settings.seoDefaultTitle || settings.brandName,
          description: settings.seoDefaultDescription,
          path: "/",
          products: products.slice(0, 12),
          currency: settings.defaultCurrency,
          eurToGbpRate: fx.rate,
          brandName: settings.brandName,
        })}
      />
      <GsapHomeEffects rootId="mks-home-main" showScrollProgress />
      {/* 1. Admin-Managed Full-Screen Campaign Hero Carousel */}
      <HeroCampaignCarousel slides={settings.heroSlides} />

      {/* Subtle Editorial Standards Strip */}
      {settings.standardsBar.length > 0 && (
        <section
          aria-label="MKS Maison standards"
          className="border-b border-border bg-surface-alt/85"
        >
          <div className="no-scrollbar mx-auto flex max-w-[1380px] items-center gap-6 overflow-x-auto px-4 py-3.5 text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted sm:px-6 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:text-center lg:px-10">
            {settings.standardsBar.map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className={`shrink-0 whitespace-nowrap ${idx === 0 ? "text-text" : ""}`}
              >
                {item}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* 2. Shop by Category — Interactive Aligned Carousel */}
      <section className="mx-auto max-w-[1380px] px-4 pt-12 pb-2 sm:px-6 sm:pt-16 sm:pb-4 lg:px-10 lg:pt-20">
        <EditorialCarousel
          heading={homeSections.categoriesHeading}
          actionLabel={homeSections.categoriesLinkLabel}
          actionHref="/shop"
          trackClassName={`mt-6 auto-cols-[46%] gap-3.5 min-[480px]:auto-cols-[38%] sm:mt-8 sm:auto-cols-[30%] sm:gap-4 md:auto-cols-[23%] ${
            categoryTiles.length > 6
              ? "lg:auto-cols-[15.5%] lg:gap-5"
              : "lg:grid-flow-row lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:pb-0"
          }`}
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
                    unoptimized={!isOptimizedImageSource(tile.imageUrl)}
                    sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 16vw"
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
        </EditorialCarousel>
      </section>

      {/* 3. Interactive Product Carousel with Category Tabs */}
      <HomeProductShowcase
        products={products}
        eyebrow={homeSections.showcaseEyebrow}
        heading={homeSections.showcaseHeading}
      />

      {/* 4. Interactive "Shop the Stack" Hotspot Showcase */}
      {settings.shopTheLook.enabled && (
        <div className="border-t border-border bg-surface-alt/55">
          <ShopTheLook products={products} config={settings.shopTheLook} />
        </div>
      )}

      {/* 5. 2-Up Full-Bleed Iconic Campaign Split */}
      {heroSplitCollections.length > 0 && (
        <section aria-label="Featured editorial campaigns">
          <div className="grid sm:grid-cols-2">
            {heroSplitCollections.map((collection) => (
              <Link
                key={collection.slug}
                href={`/collections/${collection.slug}`}
                data-gsap="parallax-wrap"
                className="group relative flex aspect-[4/4.2] items-end overflow-hidden bg-surface-alt sm:aspect-[4/4.4] lg:aspect-[5/4] xl:aspect-[4/3]"
              >
                <div data-gsap="parallax-media" className="absolute inset-0">
                  {collection.bannerUrl ? (
                    <Image
                      src={collection.bannerUrl}
                      alt={collection.name}
                      fill
                      unoptimized={!isOptimizedImageSource(collection.bannerUrl)}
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
                  className="relative z-10 w-full p-5 text-white sm:p-8 lg:p-12"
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

      {/* 6. Editorial Collection Trio — Interactive Carousel */}
      {trioCollections.length > 0 && (
        <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <EditorialCarousel
            eyebrow={homeSections.storiesEyebrow}
            heading={homeSections.storiesHeading}
            actionLabel="View all collections"
            actionHref="/collections"
            trackClassName="mt-7 auto-cols-[84%] gap-4 min-[480px]:auto-cols-[64%] sm:mt-10 sm:auto-cols-[48%] md:grid-flow-row md:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0"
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
                      unoptimized={!isOptimizedImageSource(collection.bannerUrl)}
                      sizes="(max-width: 768px) 82vw, 33vw"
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
          </EditorialCarousel>
        </section>
      )}

      {/* 7. MKS 101 · Craft, Etsy Checkout & Bespoke Guide */}
      <section className="border-y border-border bg-surface-alt py-12 sm:py-16">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10">
          <div data-gsap="reveal-up">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-text-muted">
              {homeSections.standardsEyebrow}
            </p>
            <h2 className="mt-2 font-serif text-2xl font-normal tracking-[-0.02em] sm:text-4xl">
              {homeSections.standardsHeading}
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

          {activeSocialLinks.length > 0 && (
            <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:pt-7">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-text-muted">
                  Follow &amp; Connect
                </p>
                <p className="mt-1 text-sm text-text">
                  Discover daily styling, pinboards, and new pieces across our official channels.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                {activeSocialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex min-h-10 items-center gap-2 border border-border bg-bg px-3.5 py-2 text-xs font-medium text-text transition-colors hover:border-text hover:bg-surface-alt"
                  >
                    <SocialIcon
                      platform={social.platform}
                      className="size-4 shrink-0 text-text-muted transition-colors group-hover:text-text"
                    />
                    <span>{social.label}</span>
                    {social.handle && (
                      <span className="hidden text-[11px] font-normal text-text-muted sm:inline">
                        {social.handle}
                      </span>
                    )}
                    <ExternalArrow className="size-3 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-text" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 8. Community / Styled On You — Interactive Carousel */}
      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
        <EditorialCarousel
          eyebrow={homeSections.instagramEyebrow}
          heading={settings.instagramHandle || "@mksfinejewelry"}
          actionLabel={settings.instagramUrl ? "Follow on Instagram" : undefined}
          actionHref={settings.instagramUrl || undefined}
          actionExternal={Boolean(settings.instagramUrl)}
          trackClassName={`mt-7 auto-cols-[46%] gap-2.5 sm:mt-8 sm:auto-cols-[31%] sm:gap-3 md:auto-cols-[24%] ${
            curatedInstagram.length > 6
              ? "lg:auto-cols-[15.5%]"
              : "lg:grid-flow-row lg:grid-cols-6 lg:overflow-visible lg:pb-0"
          }`}
        >
          {(curatedInstagram.length > 0
            ? curatedInstagram
            : previewInstagramTiles
          ).map((item, index) => (
            <a
              key={`${item.url}-${index}`}
              href={
                "href" in item && typeof item.href === "string" && item.href
                  ? item.href
                  : settings.instagramUrl || "/shop"
              }
              target={settings.instagramUrl ? "_blank" : undefined}
              rel={settings.instagramUrl ? "noopener noreferrer" : undefined}
              data-gsap="stagger-item"
              className="group relative aspect-square overflow-hidden bg-surface-alt snap-start"
            >
              <Image
                src={item.url}
                alt={item.alt}
                fill
                unoptimized={!isOptimizedImageSource(item.url)}
                sizes="(max-width: 640px) 46vw, (max-width: 1024px) 24vw, 16vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            </a>
          ))}
        </EditorialCarousel>
      </section>
    </main>
  );
}
