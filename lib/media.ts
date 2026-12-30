/*
 * The media library's rules, with no imports: the browser, the server, the
 * block validator and `node --test` all load this file.
 */

export const MEDIA_COLLECTIONS = [
  { value: "hero", label: "Hero visuals" },
  { value: "logos", label: "Tool logos" },
  { value: "learn", label: "Learn & guides" },
  { value: "brand", label: "Brand" },
] as const;
export type MediaCollection = (typeof MEDIA_COLLECTIONS)[number]["value"];

/** Values are CSS object-positions. */
export const FOCAL_POINTS = [
  { value: "50% 50%", label: "Center" },
  { value: "50% 15%", label: "Top" },
  { value: "20% 50%", label: "Left" },
  { value: "80% 50%", label: "Right" },
] as const;
export type FocalPoint = (typeof FOCAL_POINTS)[number]["value"];

/** What the `media` bucket accepts, and the extension each one is stored with. */
export const MEDIA_TYPES = {
  "image/webp": "webp",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
  "video/mp4": "mp4",
} as const;
export type MediaType = keyof typeof MEDIA_TYPES;

export function isMediaType(type: string): type is MediaType {
  return Object.hasOwn(MEDIA_TYPES, type);
}

/** Matches the bucket's file_size_limit. */
export const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
/** Supabase's free plan. Raise it when the plan changes. */
export const STORAGE_QUOTA_BYTES = 1024 ** 3;

const PUBLIC_PREFIX = "/storage/v1/object/public/media/";

export function mediaUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}${PUBLIC_PREFIX}${path}`;
}

/** `<asset id>/<file>`, the shape the media_assets table holds every path to. */
export const MEDIA_PATH = /^[0-9a-f-]{36}\/[a-z0-9._-]+$/;

/** True for a file in this project's own media bucket and nowhere else. */
export function isMediaUrl(url: string): boolean {
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!origin || !url.startsWith(origin + PUBLIC_PREFIX)) return false;
  return MEDIA_PATH.test(url.slice((origin + PUBLIC_PREFIX).length));
}

/** "Hero Shot (1).PNG" → "hero-shot-1". Safe as a Storage key and a URL. */
export function mediaSlug(filename: string): string {
  const slug = filename
    .replace(/\.[^.]+$/, "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "file";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value < 10 ? Math.round(value * 10) / 10 : Math.round(value)} ${units[unit]}`;
}

/** Percent saved by conversion, over uploads that got smaller or larger alike. */
export function savedPercent(items: readonly { bytes: number; originalBytes: number }[]): number | null {
  const before = items.reduce((sum, item) => sum + item.originalBytes, 0);
  if (!before) return null;
  const after = items.reduce((sum, item) => sum + item.bytes, 0);
  return Math.round((1 - after / before) * 100);
}

/**
 * The part of a picture to keep when filling a frame of another shape. The
 * same arithmetic as CSS `object-fit: cover` with this `object-position`.
 */
export function coverCrop(
  source: { width: number; height: number },
  target: { width: number; height: number },
  focal: FocalPoint,
) {
  const scale = Math.max(target.width / source.width, target.height / source.height);
  const width = target.width / scale;
  const height = target.height / scale;
  const [x, y] = focal.split(" ").map((part) => Number.parseFloat(part) / 100);
  return { x: (source.width - width) * x, y: (source.height - height) * y, width, height };
}

export type MediaUse = { label: string; href?: string };
/** One place a file could be used, as the text to look for it in. */
export type MediaSource = MediaUse & { text: string };

/** Everywhere `needle` (a site path, or an upload's folder) appears. */
export function findUses(needle: string, sources: readonly MediaSource[]): MediaUse[] {
  // The next character must not continue the path: /logos/x.svg is not in /logos/x.svg2.
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(needle.endsWith("/") ? escaped : `${escaped}(?![\\w.-])`);
  return sources
    .filter(({ text }) => pattern.test(text))
    .map(({ label, href }) => ({ label, href }));
}

/** Which collection a file in public/ belongs to, from its folder. */
export function publicCollection(path: string): MediaCollection {
  if (path.startsWith("/logos/")) return "logos";
  if (path.startsWith("/brand/")) return "brand";
  if (path.startsWith("/images/learn/")) return "learn";
  return "hero";
}

/** Files the site's own code points at, which no database row mentions. */
export const CODE_USES: Record<string, string> = {
  "/images/tool-hero.webp": "Every tool page",
  "/brand/logo-horizontal.svg": "Site header and footer",
  "/brand/logo-mark.svg": "Site header, small",
  "/brand/logo-wordmark.svg": "Site header, wordmark",
  "/brand/logo-email.png": "Emails",
  "/images/learn/mcp-trust-sandbox.webp": "Learn hub cards",
};
