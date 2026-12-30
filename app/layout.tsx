import type { Metadata } from "next";
import {
  DM_Sans,
  Geist,
  Geist_Mono,
  Instrument_Sans,
  Inter,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Red_Hat_Text,
  Source_Code_Pro,
  Space_Grotesk,
} from "next/font/google";

import { JS_COOKIE } from "@/lib/crawl-guard";
import { FILTER_LAYOUT_INIT_SCRIPT } from "@/lib/filter-layout";
import { AdSense } from "@/lib/integrations/adsense";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { designTokensCss, resolveBrand, resolveDesignMedia } from "@/lib/design-tokens";
import { UmamiAnalytics } from "@/lib/integrations/umami";
import { getDesignTokens, getSeoSettings } from "@/lib/queries/settings";
import { isIndexed } from "@/lib/seo-settings";
import { siteUrl } from "@/lib/site-url";
import { BrandProvider } from "@/components/features/nav/Brand";
import { siteLd } from "@/lib/structured-data";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

import "./globals.css";

// Blue/Lime pairs Geist for display (headings) with Inter for body text —
// Viberation Design System readme "Type" / Bible §24.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/*
 * The other fonts /admin/settings offers (DESIGN_CHOICES in
 * lib/design-tokens.ts). Not preloaded: a browser downloads one only when it
 * is the font in use, so a visitor pays nothing for the ones that are not.
 */
const redHatText = Red_Hat_Text({
  variable: "--font-red-hat-text",
  subsets: ["latin"],
  preload: false,
});
const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  preload: false,
});
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  preload: false,
});
const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  preload: false,
});
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  preload: false,
});
const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  preload: false,
});
const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  preload: false,
});

const fontVariables = [
  geistSans,
  geistMono,
  inter,
  redHatText,
  plusJakartaSans,
  spaceGrotesk,
  instrumentSans,
  dmSans,
  sourceCodePro,
  jetBrainsMono,
]
  .map((font) => font.variable)
  .join(" ");

const metadata: Metadata = {
  // Absolute base for canonical and social-card URLs (VIB-165).
  metadataBase: new URL(siteUrl),
  /*
   * Every page is its own canonical, minus the query string (VIB-245). "./"
   * resolves against the route being rendered, so this one line covers them
   * all; /tools and /learn override it to keep the params that change what
   * they list.
   */
  alternates: { canonical: "./" },
};

export async function generateMetadata(): Promise<Metadata> {
  const [design, seo] = await Promise.all([getDesignTokens(), getSeoSettings()]);
  const { name } = resolveBrand(design);
  return {
    ...metadata,
    description: seo.description,
    twitter: {
      card: "summary_large_image",
      ...(seo.xHandle ? { site: seo.xHandle } : {}),
    },
    // Absent means "index, follow". A page that sets its own noindex keeps it.
    ...(isIndexed(seo.robots) ? {} : { robots: seo.robots }),
    /*
     * Not an app/opengraph-image file: Next.js puts those above anything set
     * here, so the picture picked in Design & Style would never show.
     */
    openGraph: {
      siteName: name,
      type: "website",
      images: [
        {
          url: resolveDesignMedia(design, "share-image"),
          width: 1200,
          height: 630,
          alt: design.media?.["share-image"] ? name : "Viberation. Ship your first app with AI.",
        },
      ],
    },
    /*
     * Every page sets just its own name; the suffix is applied here (VIB-119).
     * It used to be hand-written on all 41 of them, with an em dash Ali does
     * not want in visitor-facing copy, browser tabs and search results
     * included. The wording is a setting (SEO & Indexing).
     */
    title: { default: name, template: seo.titleTemplate },
  };
}

/**
 * Document shell only — <html>, fonts, the pre-paint theme script.
 *
 * The site chrome (header, sidebar, footer) lives in `(site)/layout.tsx`
 * instead, because the auth screens must not have it: handoff §4 gives
 * /signup, /login and /forgot-password logo-only chrome. Route groups are
 * how Next.js expresses "these routes have different chrome" without
 * changing a single URL.
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const design = await getDesignTokens();
  const designCss = designTokensCss(design);
  const brand = resolveBrand(design);

  return (
    /*
      The font variables go on <html>, not <body>: globals.css applies
      font-sans to <html>, and a custom property declared on <body> is not
      visible to its own parent. Declared on <body> they resolved to nothing
      and every page fell back to the browser default serif.
    */
    <html
      lang="en"
      className={fontVariables}
      /*
        The inline script below sets a class and colorScheme on this element
        before React hydrates, so the server-rendered markup and the DOM
        differ by design. Without this, every dark-mode visitor gets a
        hydration warning about the thing that prevents their white flash.
      */
      suppressHydrationWarning
    >
      <head>
        {/*
          Runs before first paint (VIB-73). An effect would run after, which
          is a white flash on every navigation for anyone in dark mode.
        */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/*
          The page is static and always ships the visitor chrome. A reader
          with an auth cookie is probably a member, so hide that chrome before
          paint; SiteChrome swaps in the member shell, or clears the flag if
          the session turns out to be gone.
        */}
        <script
          dangerouslySetInnerHTML={{
            // The second statement marks a browser that runs JavaScript, so
            // middleware lets it open /tools filter combinations (see
            // lib/crawl-guard).
            __html: `if(/(?:^|; )sb-[^=]+-auth-token/.test(document.cookie))document.documentElement.setAttribute("data-member","");document.cookie="${JS_COOKIE}=1;path=/;max-age=31536000;samesite=lax"`,
          }}
        />
        {/* Reads data-member, so it runs after the script above. */}
        <script
          dangerouslySetInnerHTML={{ __html: FILTER_LAYOUT_INIT_SCRIPT }}
        />
        {/*
          Staff overrides of globals.css tokens (VIB-246). Built only from
          registered token names, hex values and CSS written in
          lib/design-tokens.ts, so there is nothing in it to escape.
        */}
        {designCss ? <style dangerouslySetInnerHTML={{ __html: designCss }} /> : null}
      </head>
      <body
        className="flex min-h-screen flex-col antialiased"
        /*
         * Grammarly, ColorZilla and friends add their own attributes to
         * <body> before React hydrates, so React reports a mismatch that no
         * change to this app can fix. This suppresses that false alarm.
         *
         * It applies to this element only — one level deep, attributes and
         * text — so a real hydration bug anywhere inside still surfaces. Our
         * own body attribute is a static className, so there is nothing here
         * worth warning about anyway.
         */
        suppressHydrationWarning
      >
        <JsonLd
          data={siteLd(brand.name, new URL(resolveDesignMedia(design, "share-image"), siteUrl).href)}
        />
        <BrandProvider brand={brand}>{children}</BrandProvider>
        {/* Cookieless page counts, so no consent banner (VIB-171). */}
        <UmamiAnalytics />
        {/*
          Display ads. Sets cookies, so unlike Umami it needs consent: the
          component renders nothing outside production or on token-bearing
          and account routes (lib/ad-free-paths.ts), and EU/UK/US-state
          consent comes from Google's own message (AdSense, Privacy &
          messaging), which runs before ad cookies are set. See /privacy.
        */}
        <AdSense enabled={process.env.DEPLOY_ENV === "production"} />
      </body>
    </html>
  );
}
