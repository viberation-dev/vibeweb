import { IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Tab, Tabs, TabsList, TabsPanel } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/*
 * What the marketing pages (/ and /about) share: type sizes, surfaces,
 * buttons, section heads and the tab block on the ink band.
 */

/** Content width, matching the site header and footer. */
export const WRAP = "mx-auto w-full max-w-7xl px-4 sm:px-6";
export const SECTION = `reveal ${WRAP} pb-10 md:pb-14`;

export const EYEBROW = "font-mono text-[0.6875rem] leading-4 uppercase";
export const H2 =
  "font-heading text-[1.5rem] leading-tight font-bold tracking-tight text-balance md:text-[2rem]";
export const H3 = "font-heading text-lg leading-snug font-semibold tracking-tight";

/**
 * Lime as text on the primary fill. Light mode only: the dark primary is too
 * pale for it (about 3.5:1), so there it takes the fill's own ink.
 */
export const LIME_ON_PRIMARY = "text-highlight dark:text-primary-foreground";

/** The ink surface: dark in both modes, so lime text clears contrast on it. */
export const INK = "bg-foreground text-background dark:bg-card dark:text-foreground";

export function PrimaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={buttonVariants({
        size: "lg",
        className: "rounded-chip px-6 font-semibold",
      })}
    >
      {children}
      <IconArrowRight aria-hidden className="size-4.5" />
    </Link>
  );
}

export function SoftCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={buttonVariants({
        variant: "outline",
        size: "lg",
        className:
          "bg-card hover:bg-card hover:border-primary rounded-chip px-6 font-semibold",
      })}
    >
      {children}
    </Link>
  );
}

export function ArrowLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex shrink-0 items-center gap-1 text-sm font-semibold hover:underline",
        className,
      )}
    >
      {children}
      <IconArrowRight
        aria-hidden
        className="size-4 transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

/** A section's eyebrow and title, with whatever sits at the far end. */
export function Head({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col justify-between gap-3 md:mb-6 md:flex-row md:items-end">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <p className={`${EYEBROW} text-primary`}>{eyebrow}</p>
        <h2 className={H2}>{title}</h2>
        {lede ? (
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
            {lede}
          </p>
        ) : null}
      </div>
      {children}
    </div>
  );
}

/** One choice in an <InkTabs> block, and the panel it opens. */
export type InkTab = {
  id: string;
  name: string;
  hint: string;
  title: string;
  blurb: string;
  tags: readonly string[];
  cta: string;
  href: string;
};

/** A numbered list of choices beside the panel for the open one. Sits on INK. */
export function InkTabs({
  eyebrow,
  title,
  lede,
  label,
  items,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede: string;
  /** Names the tab list for screen readers. */
  label: string;
  items: readonly InkTab[];
}) {
  return (
    <Tabs
      defaultValue={items[0].id}
      orientation="vertical"
      className="grid items-center gap-8 lg:grid-cols-12"
    >
      <div className="flex flex-col gap-4 lg:col-span-5">
        <div className="flex flex-col gap-2">
          <p className={`${EYEBROW} text-highlight`}>{eyebrow}</p>
          <h2 className={H2}>{title}</h2>
          <p className="text-sm opacity-75">{lede}</p>
        </div>
        <TabsList
          aria-label={label}
          className="flex flex-col divide-y divide-current/15 border-y border-current/15"
        >
          {items.map((item, i) => (
            <Tab
              key={item.id}
              value={item.id}
              className="group focus-visible:outline-highlight flex cursor-pointer items-center gap-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span className="group-data-active:text-highlight font-mono text-[0.6875rem] opacity-60 group-data-active:opacity-100">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-heading group-data-active:text-highlight group-hover:text-highlight block font-semibold transition-colors">
                  {item.name}
                </span>
                <span className="block text-[0.8125rem] leading-[1.125rem] opacity-75">
                  {item.hint}
                </span>
              </span>
              <IconArrowRight
                aria-hidden
                className="group-data-active:text-highlight group-hover:text-highlight size-4.5 shrink-0 opacity-50 transition-colors group-hover:opacity-100 group-data-active:opacity-100"
              />
            </Tab>
          ))}
        </TabsList>
      </div>

      <div className="min-w-0 lg:col-span-7">
        {items.map((item) => (
          <TabsPanel
            key={item.id}
            value={item.id}
            className="bg-primary text-primary-foreground flex flex-col gap-5 rounded-2xl p-card-sm md:gap-6 md:p-card-lg"
          >
            <div className="flex flex-col gap-3">
              <p className={`${EYEBROW} ${LIME_ON_PRIMARY}`}>
                {item.name}
              </p>
              <h3 className="font-heading text-[1.375rem] leading-7 font-semibold tracking-tight text-balance">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-pretty md:text-base">
                {item.blurb}
              </p>
            </div>
            <div className="flex flex-col justify-between gap-4 border-t border-current/20 pt-4 sm:flex-row sm:items-center">
              <ul className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <li
                    key={tag}
                    className="bg-primary-foreground/10 dark:bg-white/15 rounded-chip px-3 py-1 font-mono text-[0.6875rem] leading-4"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
              <Link
                href={item.href}
                className="bg-highlight text-highlight-foreground hover:bg-highlight-hover inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-chip px-6 text-sm font-semibold transition-colors"
              >
                {item.cta}
                <IconArrowRight aria-hidden className="size-4.5" />
              </Link>
            </div>
          </TabsPanel>
        ))}
      </div>
    </Tabs>
  );
}
