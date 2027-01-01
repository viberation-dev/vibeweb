"use client";

import { IconPhoto, IconWorldSearch } from "@tabler/icons-react";
import { useEffect, useState, type ReactNode } from "react";

import { chipButtonClass, contentFieldClass } from "@/components/features/admin/content-styles";
import type { MediaItem } from "@/components/features/admin/MediaParts";
import { MediaPicker } from "@/components/features/admin/MediaPicker";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/* What the article and collection editors share. */

export type Option = { value: string; label: string };

export const CONTENT_STATUSES: Option[] = [
  { value: "draft", label: "Draft — staff only" },
  { value: "published", label: "Published" },
];

export type Cover = { url: string; alt: string };

export const coverOf = (row: { cover_image: string | null; cover_alt: string } | null): Cover | null =>
  row?.cover_image ? { url: row.cover_image, alt: row.cover_alt } : null;

export const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Asks before a closed tab or a clicked link throws away typing. */
export function useLeaveWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || event.ctrlKey || event.metaKey) return;
      // A link being written in the body goes nowhere when clicked.
      if (link.closest("[contenteditable]")) return;
      if (!window.confirm("Leave without saving your changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    // Capture, so it runs before the router's own click handler.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);
}

export function SelectField({
  name,
  label,
  defaultValue,
  options,
  onChange,
}: {
  name: string;
  label: string;
  defaultValue: string;
  options: readonly Option[];
  onChange?: (value: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {/* Native selects: keyboard and screen-reader behaviour for free. */}
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        onChange={(event) => onChange?.(event.target.value)}
        className={cn(contentFieldClass, "h-10")}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** The cover, picked from the media library. Saves as `cover_image` and `cover_alt`. */
export function CoverField({
  cover,
  onChange,
  media,
  hint,
}: {
  cover: Cover | null;
  onChange: (cover: Cover | null) => void;
  media: MediaItem[];
  /** Under the picker's title. */
  hint: string;
}) {
  const [picking, setPicking] = useState(false);

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">Cover image</span>
      <input type="hidden" name="cover_image" value={cover?.url ?? ""} />
      <input type="hidden" name="cover_alt" value={cover?.alt ?? ""} />
      <div className="bg-secondary/60 space-y-2 rounded-xl border p-2">
        {cover ? (
          // Already compressed; next/image would only re-encode it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.url} alt={cover.alt} className="aspect-video w-full rounded-lg object-cover" />
        ) : null}
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            <IconPhoto aria-hidden className="text-primary size-5 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium">
                {cover ? cover.url.split("/").pop() : "No cover attached"}
              </span>
              <span className="text-muted-foreground block truncate font-mono text-[11px]">
                {cover ? cover.alt || "No alt text" : "From the media library"}
              </span>
            </span>
          </span>
          <span className="flex shrink-0 gap-1">
            {cover ? (
              <button
                type="button"
                onClick={() => onChange(null)}
                className={cn(chipButtonClass, "text-muted-foreground")}
              >
                Remove
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setPicking(true)}
              className={cn(chipButtonClass, "text-primary")}
            >
              {cover ? "Change" : "Choose"}
            </button>
          </span>
        </div>
      </div>
      {picking ? (
        <MediaPicker
          items={media.filter((item) => item.type !== "MP4")}
          hint={hint}
          onPick={(item) => onChange({ url: item.url, alt: item.alt })}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </div>
  );
}

/** How the page looks in search. Saves as `seo_title`, `seo_description` and `noindex`. */
export function SeoFields({
  row,
  path,
  title,
  summary,
  titleHint,
}: {
  row: { seo_title: string | null; seo_description: string | null; noindex: boolean } | null;
  path: string;
  /** What search shows when the fields are empty. */
  title: string;
  summary: string | undefined;
  titleHint: string;
}) {
  const [metaTitle, setMetaTitle] = useState(row?.seo_title ?? "");
  const [description, setDescription] = useState(row?.seo_description ?? "");
  const [noindex, setNoindex] = useState(row?.noindex ?? false);

  return (
    <details open className="bg-secondary/60 rounded-xl border p-3">
      <summary className="cursor-pointer text-sm font-medium">
        <IconWorldSearch aria-hidden className="text-primary mr-1.5 inline size-4 align-text-bottom" />
        SEO &amp; Open Graph
      </summary>
      <div className="mt-3 space-y-3 border-t pt-3">
        <SeoField id="seo_title" label="Meta title" length={metaTitle.length} ideal={60}>
          <input
            id="seo_title"
            name="seo_title"
            maxLength={200}
            value={metaTitle}
            onChange={(event) => setMetaTitle(event.target.value)}
            placeholder={titleHint}
            className={cn(contentFieldClass, "bg-card h-9")}
          />
        </SeoField>
        <SeoField id="seo_description" label="Meta description" length={description.length} ideal={160}>
          <textarea
            id="seo_description"
            name="seo_description"
            rows={3}
            maxLength={400}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Taken from the first paragraph"
            className={cn(contentFieldClass, "bg-card py-1.5")}
          />
        </SeoField>
        <label className="text-muted-foreground flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="noindex"
            checked={noindex}
            onChange={(event) => setNoindex(event.target.checked)}
            className="size-4 shrink-0"
          />
          Exclude from search (noindex)
        </label>
        <div className="space-y-1.5 border-t pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium">Search preview</span>
            <span
              className={cn("font-mono text-[11px]", noindex ? "text-muted-foreground" : "text-success")}
            >
              {noindex ? "noindex" : "index, follow"}
            </span>
          </div>
          <div className="bg-card rounded-lg border p-3">
            <p className="text-muted-foreground truncate font-mono text-[11px]">
              viberation.dev{path.replaceAll("/", " › ")}
            </p>
            <p className="font-heading text-primary truncate font-semibold">
              {metaTitle.trim() || title}
            </p>
            <p className="text-muted-foreground line-clamp-2 text-sm">
              {description.trim() || summary || "The first paragraph shows here."}
            </p>
          </div>
        </div>
      </div>
    </details>
  );
}

/** A search field with how long it is against what search results usually show. */
function SeoField({
  id,
  label,
  length,
  ideal,
  children,
}: {
  id: string;
  label: string;
  length: number;
  ideal: number;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label htmlFor={id} className="text-xs">
          {label}
        </Label>
        <span
          className={cn(
            "font-mono text-[11px] tabular-nums",
            length > ideal ? "text-destructive-ink" : "text-muted-foreground",
          )}
        >
          {length}/{ideal}
        </span>
      </div>
      {children}
    </div>
  );
}
