import { IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";

import { HamburgerMenu } from "@/components/features/nav/HamburgerMenu";
import { MenuDismiss } from "@/components/features/nav/MenuDismiss";
import { BrandName } from "@/components/features/nav/Brand";
import { BrandLink, Logo } from "@/components/features/nav/Logo";
import { SiteChrome } from "@/components/features/nav/SiteChrome";
import { SocialRail } from "@/components/features/nav/SocialRail";
import { ThemeSwitch } from "@/components/features/nav/ThemeToggle";
import { VisitorFooter } from "@/components/features/nav/VisitorFooter";
import { SearchInput } from "@/components/features/search/SearchInput";
import { BackToTop } from "@/components/ui/back-to-top";
import { TextSize } from "@/components/ui/text-size";
import { buttonVariants } from "@/components/ui/button";
import { FIRST_WALKTHROUGH } from "@/lib/landing";
import { TOP_NAV } from "@/lib/nav";
import { countAffiliateToolsCached } from "@/lib/queries/tools";
import { hasNewWalkthroughCached } from "@/lib/queries/walkthroughs";

/**
 * Two nav structures, not one (VIB-76, handoff §2).
 *
 * Visitors get a flat marketing top nav. Signed-in users get the app shell:
 * the same header minus the marketing links, plus the sidebar. Which one a
 * reader gets is decided in the browser, by SiteChrome.
 *
 * The visitor header and footer live here rather than on the homepage because
 * a site header that changes between / and /tools reads as a bug, so every
 * signed-out route gets the same ones.
 *
 * Every route except the auth screens lives under this group. The group name
 * is in parentheses, so it adds nothing to any URL — /tools is still /tools.
 */
export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  /*
   * No session read here: that made every page render per request. The
   * member shell is chosen in the browser by SiteChrome. Only site-wide,
   * cached values are read on the server.
   *
   * The footer's affiliate line is a claim about the site, so it is read from
   * the site rather than typed into the markup — see countAffiliateTools.
   */
  const [affiliateCount, newWalkthrough] = await Promise.all([
    countAffiliateToolsCached(),
    hasNewWalkthroughCached(),
  ]);

  return (
    <>
      <SiteChrome
        visitorHeader={<VisitorHeader />}
        // The social rail belongs to both shells (VIB-202).
        socialRail={<SocialRail />}
        visitorFooter={
          <VisitorFooter hasAffiliateLinks={affiliateCount > 0} />
        }
        appFooter={<AppFooter />}
        newWalkthrough={newWalkthrough}
      >
        {children}
      </SiteChrome>

      {/*
        Site-wide rather than per-route (VIB-198): the directory and search
        results run as long as any guide does, and a control that appears on
        some long pages and not others is one a reader stops looking for.
      */}
      <BackToTop />
    </>
  );
}

/** The visitor header: logo, nav, search, reader settings and one CTA. */
function VisitorHeader() {
  return (
    <header className="bg-background sticky top-0 z-50 border-b">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6 md:h-16 xl:gap-8">
        {/*
          Closes the header and filter menus on an outside click or Escape —
          the two things native <details> does not do (VIB-233). Mounted once
          here because those menus are server-rendered across several trees.
        */}
        <MenuDismiss />

        {/*
          A long custom brand name gives way before the page widens. Where the
          row is tightest it has room for the stock logo and no more, so that
          logo's width (108px, 140px from sm) is the floor.
        */}
        <BrandLink size={20} className="min-w-27 shrink sm:hidden" />
        <BrandLink size={26} className="min-w-35 shrink max-sm:hidden" />

        <nav aria-label="Primary" className="hidden items-center lg:flex">
          {TOP_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-muted-foreground hover:text-foreground rounded-chip px-2.5 py-1.5 text-sm font-medium transition-colors xl:px-3"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          {/* §31 puts search in the top nav on every page, not just /search. */}
          <SearchInput compact className="hidden md:flex" />
          {/*
            The reader's text size (VIB-200 item 5). Hidden below xl, where the
            nav leaves no room for it.
          */}
          <TextSize className="hidden shrink-0 xl:inline-flex [body:has([data-own-text-size])_&]:hidden" />
          {/* No room beside the CTA on the narrowest phones; the menu has one. */}
          <ThemeSwitch className="max-[379px]:hidden" />
          <Link
            href="/login"
            prefetch={false}
            className="hover:text-primary hidden px-1 text-sm font-medium whitespace-nowrap sm:block"
          >
            Sign in
          </Link>
          <Link
            href={FIRST_WALKTHROUGH}
            className={buttonVariants({
              className: "rounded-chip px-4 font-semibold",
            })}
          >
            Start building
            <IconArrowRight aria-hidden className="max-sm:hidden" />
          </Link>
          <HamburgerMenu />
        </div>
      </div>
    </header>
  );
}

/** The signed-in shell keeps a compact footer. */
function AppFooter() {
  return (
    <footer className="border-t px-6 py-6">
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="flex items-center gap-2">
          <Logo variant="mark" size={16} />
          <span>&copy; {new Date().getFullYear()} <BrandName /></span>
        </span>
        <Link href="/about" className="hover:text-foreground">
          About
        </Link>
        <Link href="/contact" className="hover:text-foreground">
          Contact
        </Link>
        <Link href="/privacy" className="hover:text-foreground">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-foreground">
          Terms
        </Link>
        <Link
          href="/terms#affiliate-disclosure"
          className="hover:text-foreground"
        >
          Affiliate disclosure
        </Link>
      </div>
    </footer>
  );
}
