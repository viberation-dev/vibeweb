"use client";

import {
  IconBolt,
  IconSparkles,
  IconTerminal2,
  IconTopologyStar3,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { useBrand } from "./Brand";

/*
 * Aspect ratios read from each file's own viewBox: "0 0 350 65",
 * "6 6 82 54" and "99 8 245 40". Kept here so a caller sets height alone and
 * the width follows. The mark is 82x54, not square, so assuming 1/1 squashes
 * it.
 */
const ART = {
  horizontal: { src: "/brand/logo-horizontal.svg", ratio: "350 / 65" },
  mark: { src: "/brand/logo-mark.svg", ratio: "82 / 54" },
  wordmark: { src: "/brand/logo-wordmark.svg", ratio: "245 / 40" },
} as const;

/** The other marks Design & Style offers, by option id. */
const ICONS: Record<string, Icon> = {
  bolt: IconBolt,
  spark: IconSparkles,
  hub: IconTopologyStar3,
  terminal: IconTerminal2,
};

/**
 * One brand SVG, painted as a CSS mask over `currentColor` rather than an
 * <img>: an <img> renders in its own document and inherits nothing from this
 * one, so it would come out black, invisible on the dark ground (VIB-75).
 */
function Art({ art, height }: { art: keyof typeof ART; height: number }) {
  const { src, ratio } = ART[art];
  const mask = `url(${src}) center / contain no-repeat`;
  return (
    <span
      className="block shrink-0 bg-current"
      style={{ height, aspectRatio: ratio, mask, WebkitMask: mask }}
    />
  );
}

/** The mark alone: ours, or a chosen icon on a primary tile. */
export function BrandMark({ mark, size }: { mark: string; size: number }) {
  const MarkIcon = ICONS[mark];
  if (!MarkIcon) return <Art art="mark" height={size} />;
  return (
    <span
      className="bg-primary text-primary-foreground flex shrink-0 items-center justify-center rounded-[22%]"
      style={{ width: size, height: size }}
    >
      <MarkIcon size={size * 0.7} />
    </span>
  );
}

type Props = {
  /** `horizontal` is mark + name; `mark` is the glyph alone. */
  variant?: "horizontal" | "mark";
  /** Height in pixels. */
  size: number;
  className?: string;
};

/**
 * The brand mark and name (VIB-75), as set in Design & Style.
 *
 * The drawn wordmark spells the stock name, so a changed name is set in the
 * headline font instead.
 *
 * Decorative here: every call site carries the accessible name itself, so
 * announcing it twice would be noise.
 */
export function Logo({ variant = "horizontal", size, className }: Props) {
  const { name, mark, isStockName } = useBrand();

  return (
    <span
      aria-hidden
      className={cn("flex items-center", className)}
      style={{ height: size, gap: size * 0.35 }}
    >
      {variant === "mark" ? (
        <BrandMark mark={mark} size={size} />
      ) : isStockName && !ICONS[mark] ? (
        <Art art="horizontal" height={size} />
      ) : (
        <>
          <BrandMark mark={mark} size={size} />
          {isStockName ? (
            <Art art="wordmark" height={size * 0.6} />
          ) : (
            <span
              className="font-heading max-w-32 truncate font-bold tracking-tight sm:max-w-64"
              style={{ fontSize: size * 0.8, lineHeight: 1.25 }}
            >
              {name}
            </span>
          )}
        </>
      )}
    </span>
  );
}

/** The logo as the way home, named for screen readers. */
export function BrandLink({
  size,
  className,
  markOnPhones = false,
}: {
  size: number;
  className?: string;
  /** Drops the name below 640px, for headers with no room for it. */
  markOnPhones?: boolean;
}) {
  const { name } = useBrand();
  return (
    <Link
      href="/"
      prefetch={false}
      aria-label={`${name} home`}
      className={cn("shrink-0", className)}
    >
      {markOnPhones && <Logo variant="mark" size={size} className="sm:hidden" />}
      <Logo size={size} className={markOnPhones ? "max-sm:hidden" : undefined} />
    </Link>
  );
}

/** The brand set as wide as the visitor footer, as its closing ornament. */
export function FooterWordmark() {
  const { name, mark } = useBrand();
  return (
    // A long custom name is clipped rather than widening the page.
    <div
      aria-hidden
      className="flex items-center gap-[0.18em] overflow-hidden border-t border-current/15 pt-8 text-[clamp(2.25rem,10.5vw,8.25rem)] leading-none select-none"
    >
      <span className="bg-highlight text-highlight-foreground flex size-[0.8em] shrink-0 items-center justify-center rounded-full">
        <span className="flex size-10 scale-[0.5] items-center justify-center sm:scale-75 md:scale-100">
          <BrandMark mark={mark} size={36} />
        </span>
      </span>
      <span className="font-heading font-bold tracking-tighter whitespace-nowrap uppercase">
        {name}
      </span>
    </div>
  );
}
