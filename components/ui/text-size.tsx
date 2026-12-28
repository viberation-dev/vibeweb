"use client";

import { useEffect, useState } from "react";

import { useBrowserValue } from "@/lib/use-browser-value";
import { cn } from "@/lib/utils";

/**
 * Three-step text size for long-form reading.
 *
 * The choice sets `data-reading` on <html>, which globals.css turns into the
 * `--reading-size` / `--reading-leading` pair. Nothing downstream re-renders:
 * a preference that only changes two CSS variables should not push a prop
 * through every block component.
 *
 * Stored in localStorage rather than a cookie, so it stays a per-device
 * reading comfort setting and never reaches the server or a cache key. The
 * cost is a flash of the default size on first paint for someone who picked
 * L — one frame, on a preference the reader set themselves, against a cookie
 * on every request for the rest of the site. A theme is worth that trade;
 * this is not.
 */
const SIZES = [
  { key: "s", label: "Small text", type: "text-xs" },
  { key: "m", label: "Medium text", type: "text-sm" },
  { key: "l", label: "Large text", type: "text-base" },
] as const;

type SizeKey = (typeof SIZES)[number]["key"];

const STORAGE_KEY = "viberation:reading-size";

function isSize(value: string | null): value is SizeKey {
  return value === "s" || value === "m" || value === "l";
}

/*
 * localStorage throws outright in some privacy modes rather than returning
 * null, which would take the whole article down over a font size. The default
 * is a perfectly good reading experience.
 */
function readSize(): SizeKey {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isSize(stored) ? stored : "m";
  } catch {
    return "m";
  }
}

export function TextSize({
  className,
  labelled = false,
}: {
  className?: string;
  /** Compact "A- A A+" form, all one size. */
  labelled?: boolean;
}) {
  const stored = useBrowserValue<SizeKey>(readSize, "m");
  const [chosen, setChosen] = useState<SizeKey | null>(null);
  const size = chosen ?? stored;

  useEffect(() => {
    document.documentElement.dataset.reading = size;
  }, [size]);

  const choose = (next: SizeKey) => {
    setChosen(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* the size still applies for this visit */
    }
  };

  return (
    <div
      role="group"
      aria-label="Text size"
      className={cn(
        labelled
          ? "border-border bg-card inline-flex items-center gap-0.5 rounded-chip border p-0.5"
          : "border-border bg-card inline-flex items-center gap-0.5 rounded-chip border p-1",
        className,
      )}
    >
      {SIZES.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={size === option.key}
          onClick={() => choose(option.key)}
          className={cn(
            "font-heading focus-visible:ring-ring rounded-chip px-2.5 py-0.5 leading-snug focus-visible:ring-2 focus-visible:outline-none",
            labelled ? "px-2 text-[11px]" : option.type,
            size === option.key
              ? "bg-primary text-primary-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span aria-hidden>{labelled ? { s: "A-", m: "A", l: "A+" }[option.key] : "A"}</span>
          <span className="sr-only">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
