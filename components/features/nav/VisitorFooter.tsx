import Link from "next/link";

import { NewsletterForm } from "@/components/features/marketing/NewsletterForm";
import { BrandName, BrandTagline } from "@/components/features/nav/Brand";
import { FooterWordmark } from "@/components/features/nav/Logo";
import { BackToTopLink } from "@/components/ui/back-to-top";
import { FIRST_WALKTHROUGH } from "@/lib/landing";
import { newsletterFormEnabled } from "@/lib/newsletter";

/**
 * Affiliate disclosure gets its own link rather than hiding inside "Terms"
 * (VIB-57). /go/[slug] sends visitors to monetized destinations, and the FTC
 * expects that relationship to be findable — a reader should not have to
 * guess that it lives under a terms-of-service link.
 */
const COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Directory", href: "/tools" },
      { label: "Agent skills", href: "/skills" },
      { label: "Learn hub", href: "/learn" },
      { label: "Collections", href: "/collections" },
    ],
  },
  {
    heading: "Start here",
    links: [
      { label: "Ship your first project", href: FIRST_WALKTHROUGH },
      { label: "All walkthroughs", href: "/walkthroughs" },
      { label: "Compare tools", href: "/compare" },
      { label: "What's new", href: "/new" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Docs and support", href: "/docs" },
      { label: "Changelog", href: "/changelog" },
      { label: "Contact us", href: "/contact" },
      { label: "Submit a skill", href: "/skills/submit" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Affiliate disclosure", href: "/terms#affiliate-disclosure" },
    ],
  },
] as const;

const HEADING = "text-highlight font-mono text-[0.6875rem] leading-4 uppercase";

/**
 * The visitor footer. It also carries what the old utility bar did: the
 * contact address, and the Blog, Docs and Changelog links.
 *
 * No prefetching here, or on the logo and sign-in links. Next 16 makes two or
 * more requests per prefetched link, and these are on every visitor page but
 * rarely clicked. The main nav still prefetches.
 */
export function VisitorFooter({
  hasAffiliateLinks,
}: {
  hasAffiliateLinks: boolean;
}) {
  const newsletter = newsletterFormEnabled();
  return (
    // The homepage ends on its own padding, so it needs no gap above.
    <footer className="bg-foreground text-background dark:bg-card dark:text-foreground mt-20 dark:border-t [body:has([data-landing])_&]:mt-0">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pt-10 pb-6 sm:px-6 md:pt-14">
        <div className="grid items-end gap-8 border-b border-current/15 pb-8 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-3">
            <p
              className={`${HEADING} inline-flex items-center gap-2 rounded-chip border border-current/20 bg-current/10 px-3 py-1`}
            >
              <span aria-hidden className="size-2 rounded-full bg-current" />
              Free to browse · No account needed
            </p>
            <h2 className="font-heading max-w-xl text-[1.5rem] leading-tight font-bold tracking-tight text-balance md:text-[2rem]">
              <BrandTagline highlight />
            </h2>
            <p className="max-w-md text-sm leading-relaxed opacity-75">
              Independent, solo-run, and honest about affiliate links.
            </p>
          </div>
          <div className="flex w-full max-w-md flex-col gap-3 lg:justify-self-end">
            {newsletter ? <NewsletterForm /> : null}
            {/* One line under the field: the way out at one end, a person at the other. */}
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${newsletter ? "justify-between" : "lg:justify-end"}`}
            >
              {newsletter ? (
                <span className="opacity-75">Unsubscribe any time</span>
              ) : null}
              <span>
                <span className="opacity-75">Questions?</span>{" "}
                <a
                  href="mailto:hello@viberation.dev"
                  className="hover:text-highlight font-semibold underline-offset-4 hover:underline"
                >
                  hello@viberation.dev
                </a>
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4">
          {COLUMNS.map((column) => (
            <div key={column.heading}>
              <h2 className={`${HEADING} mb-2`}>{column.heading}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className="hover:text-highlight block py-1 text-sm opacity-85 transition-colors hover:opacity-100"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <FooterWordmark />

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-current/15 pt-4 text-xs">
          <p className="flex flex-wrap gap-x-4 gap-y-1 opacity-75">
            <span>
              &copy; {new Date().getFullYear()} <BrandName />
            </span>
            {/*
              Only claimed when it is true (VIB-100): the count comes from the
              tools themselves, see countAffiliateTools.
            */}
            {hasAffiliateLinks ? (
              <span>Some links may be affiliate links</span>
            ) : null}
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://x.com/viberation"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-highlight"
            >
              X
            </a>
            <a
              href="https://github.com/viberation-dev"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-highlight"
            >
              GitHub
            </a>
            <BackToTopLink className="hover:bg-highlight hover:text-highlight-foreground focus-visible:outline-highlight bg-current/10" />
          </div>
        </div>
      </div>
    </footer>
  );
}
