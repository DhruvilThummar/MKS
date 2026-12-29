import type { Metadata, Viewport } from "next";
import { cacheLife } from "next/cache";
import { Allura, EB_Garamond, Jost } from "next/font/google";
import { Suspense } from "react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { CookieBanner } from "@/components/cookie-banner";
import { CurrencyProvider } from "@/components/currency-context";
import { JsonLd } from "@/components/json-ld";
import { PageViewTracker } from "@/components/pageview-tracker";
import { ProductQuickViewProvider } from "@/components/product-quick-view";
import { ScrollRestorer } from "@/components/scroll-restorer";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getPublishedProducts } from "@/lib/catalog-data";
import { getEcbEurToGbpRate } from "@/lib/currency-server";
import { getSiteUrl } from "@/lib/env";
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  DEFAULT_SEO_KEYWORDS,
  toAbsoluteUrl,
} from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";
import "./globals.css";

const jost = Jost({
  variable: "--font-body",
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
  preload: false,
});

const ebGaramond = EB_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

const allura = Allura({
  variable: "--font-signature",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteUrl = getSiteUrl();
  const defaultTitle = settings.seoDefaultTitle || settings.brandName;
  const heroImage = toAbsoluteUrl(
    settings.heroSlides[0]?.primaryImageUrl || settings.heroPrimaryImageUrl,
  );
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: defaultTitle,
      template: `%s | ${settings.brandName}`,
    },
    description: settings.seoDefaultDescription,
    keywords: DEFAULT_SEO_KEYWORDS,
    authors: [{ name: settings.brandName }],
    creator: settings.brandName,
    publisher: settings.brandName,
    category: "Jewelry",
    alternates: {
      canonical: "/",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: siteUrl,
      siteName: settings.brandName,
      title: defaultTitle,
      description: settings.seoDefaultDescription,
      images: [
        {
          url: heroImage,
          alt: settings.heroSlides[0]?.primaryImageAlt || defaultTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: settings.seoDefaultDescription,
      images: [heroImage],
    },
  };
}

async function getCurrentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [settings, fx, currentYear, catalog] = await Promise.all([
    getSiteSettings(),
    getEcbEurToGbpRate(),
    getCurrentYear(),
    getPublishedProducts(),
  ]);

  return (
    <html
      lang="en"
      className={`${jost.variable} ${ebGaramond.variable} ${allura.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col overflow-x-clip font-sans">
        {process.env.NODE_ENV === "development" && (
          <script
            async
            src="https://unpkg.com/react-scan/dist/auto.global.js"
            crossOrigin="anonymous"
          />
        )}
        <JsonLd data={buildOrganizationJsonLd(settings)} />
        <JsonLd data={buildWebSiteJsonLd(settings)} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:bg-text focus:px-4 focus:py-3 focus:text-white"
        >
          Skip to content
        </a>
        <CurrencyProvider
          defaultCurrency={settings.defaultCurrency}
          eurToGbpRate={fx.rate}
        >
          <ProductQuickViewProvider products={catalog.products}>
            <AnnouncementBar
              enabled={settings.announcement.enabled}
              text={settings.announcement.text}
              linkText={settings.announcement.linkText}
              linkHref={settings.announcement.linkHref}
            />
            <Suspense
              fallback={
                <div
                  className="h-16 border-b border-border/80 bg-bg sm:h-20"
                  aria-hidden="true"
                />
              }
            >
              <SiteHeader brandName={settings.brandName} />
            </Suspense>
            <div id="main-content" className="flex-1">
              {children}
            </div>
            <Suspense
              fallback={
                <footer className="border-t border-border bg-bg py-12" aria-hidden="true" />
              }
            >
              <SiteFooter settings={settings} currentYear={currentYear} />
            </Suspense>
            <Suspense fallback={null}>
              <CookieBanner
                plausibleDomain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN}
                gaMeasurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}
              />
              <PageViewTracker analyticsMode={settings.analyticsMode} />
              <ScrollRestorer />
            </Suspense>
          </ProductQuickViewProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}
