"use client";

import { IconCheck, IconCopy, IconLink } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { MEDIA_COLLECTIONS, type FocalPoint, type MediaCollection, type MediaUse } from "@/lib/media";
import { cn } from "@/lib/utils";
import type { MediaVariant } from "@/lib/validation/media";

/* Pieces the media library and its inspector share. */

export type MediaItem = {
  /** The row id, or the site path for a built-in file. */
  id: string;
  /** Ships in public/ with the code: viewable here, changed in the repo. */
  builtIn: boolean;
  filename: string;
  url: string;
  /** Extension in capitals: WEBP, SVG, MP4… */
  type: string;
  width: number | null;
  height: number | null;
  bytes: number;
  originalBytes: number;
  collection: MediaCollection;
  focal: FocalPoint;
  alt: string;
  variants: MediaVariant[];
  uses: MediaUse[];
};

export const collectionLabel = (value: MediaCollection) =>
  MEDIA_COLLECTIONS.find((item) => item.value === value)!.label;

export const pillTab = (active: boolean) =>
  cn(
    "focus-visible:ring-ring/50 rounded-chip px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3",
    active
      ? "bg-primary text-primary-foreground"
      : "bg-secondary text-muted-foreground hover:text-foreground",
  );

/** One figure in the strip under a staff page's title. Sits in a <dl>. */
export function Stat({
  label,
  value,
  note,
  noteClassName,
}: {
  label: string;
  value: string;
  note: string;
  noteClassName?: string;
}) {
  return (
    <div className="bg-card rounded-2xl border p-4">
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
      <dd className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="font-heading text-xl font-semibold tabular-nums">{value}</span>
        <span className={cn("text-muted-foreground font-mono text-[11px]", noteClassName)}>{note}</span>
      </dd>
    </div>
  );
}

/** The picture itself. Logos sit whole on white, as they do across the site. */
export function MediaThumb({ item, className }: { item: MediaItem; className?: string }) {
  if (item.type === "MP4") {
    return <video src={item.url} preload="metadata" muted className={cn("size-full object-cover", className)} />;
  }
  const whole = item.type === "SVG" || item.collection === "logos" || item.collection === "brand";
  return (
    // Already compressed; next/image would only re-encode it.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.url}
      alt={item.alt}
      loading="lazy"
      style={{ objectPosition: item.focal }}
      className={cn("size-full", whole ? "bg-white object-contain p-6" : "object-cover", className)}
    />
  );
}

/** Copies an absolute URL, or the site path for a built-in file. */
export function CopyUrl({ url, label = "Copy URL" }: { url: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <Button
      variant="secondary"
      size="sm"
      className="text-primary shrink-0 rounded-chip"
      onClick={async () => {
        setState(await navigator.clipboard.writeText(url).then(() => "copied" as const, () => "failed" as const));
        setTimeout(() => setState("idle"), 1500);
      }}
    >
      {state === "copied" ? <IconCheck aria-hidden /> : <IconCopy aria-hidden />}
      <span aria-live="polite">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
      </span>
    </Button>
  );
}

export function UseList({ uses }: { uses: MediaUse[] }) {
  if (!uses.length) {
    return <p className="text-muted-foreground text-sm">Not used on any page.</p>;
  }
  return (
    <ul className="flex flex-col gap-1">
      {uses.map((use) => (
        <li
          key={`${use.href}${use.label}`}
          className="bg-secondary flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm"
        >
          <IconLink aria-hidden className="text-primary size-4 shrink-0" />
          {use.href ? (
            <Link href={use.href} prefetch={false} className="min-w-0 truncate hover:underline">
              {use.label}
            </Link>
          ) : (
            <span className="min-w-0 truncate">{use.label}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
