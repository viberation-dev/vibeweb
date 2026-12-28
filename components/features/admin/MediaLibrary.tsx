"use client";

import {
  IconArrowLeft,
  IconCloudCheck,
  IconCloudUpload,
  IconLayoutGrid,
  IconList,
  IconSearch,
  IconUnlink,
  IconUpload,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { createMediaAction } from "@/app/(site)/admin/media/actions";
import { MediaInspector } from "@/components/features/admin/MediaInspector";
import { MediaThumb, pillTab, type MediaItem } from "@/components/features/admin/MediaParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/integrations/supabase/client";
import {
  formatBytes,
  MAX_MEDIA_BYTES,
  MEDIA_COLLECTIONS,
  MEDIA_TYPES,
  mediaSlug,
  savedPercent,
  STORAGE_QUOTA_BYTES,
  type MediaCollection,
} from "@/lib/media";
import { encodeMedia, extensionOf } from "@/lib/media-encode";
import { removeMediaFiles, uploadMediaFile } from "@/lib/queries/media";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "all", label: "All assets" },
  ...MEDIA_COLLECTIONS,
  { value: "unused", label: "Unreferenced" },
] as const;
type Tab = (typeof TABS)[number]["value"];

const FORMATS = [
  { value: "all", label: "All formats" },
  { value: "photo", label: "Pictures" },
  { value: "SVG", label: "SVG" },
  { value: "MP4", label: "Video" },
] as const;
type Format = (typeof FORMATS)[number]["value"];

/** Built-in files get their alt text from the page that shows them. */
const missingAlt = (item: MediaItem) => !item.builtIn && !item.alt;

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="bg-card rounded-2xl border p-4">
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
      <dd className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="font-heading text-xl font-semibold tabular-nums">{value}</span>
        <span className="text-muted-foreground font-mono text-[11px]">{note}</span>
      </dd>
    </div>
  );
}

/** Converts, stores and records one file. Nothing is left behind on failure. */
async function uploadOne(file: File, collection: MediaCollection): Promise<string> {
  if (file.size > MAX_MEDIA_BYTES) throw new Error(`Files can be up to ${formatBytes(MAX_MEDIA_BYTES)}.`);

  const { main, copies } = await encodeMedia(file);
  const id = crypto.randomUUID();
  const base = `${id}/${mediaSlug(file.name)}`;
  const path = `${base}.${extensionOf(main.type)}`;
  const variants = copies.map(({ kind, file: copy }) => ({
    kind,
    path: `${base}-${kind}.${extensionOf(copy.type)}`,
    width: copy.width!,
    height: copy.height!,
    bytes: copy.blob.size,
  }));

  const client = createClient();
  const stored: string[] = [];
  try {
    await uploadMediaFile(client, path, main.blob);
    stored.push(path);
    for (const [index, variant] of variants.entries()) {
      await uploadMediaFile(client, variant.path, copies[index].file.blob);
      stored.push(variant.path);
    }
    const { error } = await createMediaAction({
      id,
      filename: `${mediaSlug(file.name)}.${extensionOf(main.type)}`,
      path,
      mime_type: main.type,
      width: main.width,
      height: main.height,
      bytes: main.blob.size,
      original_bytes: file.size,
      collection,
      variants,
    });
    if (error) throw new Error(error);
  } catch (error) {
    await removeMediaFiles(client, stored).catch(console.error);
    throw error;
  }
  return id;
}

export function MediaLibrary({ items }: { items: MediaItem[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const [format, setFormat] = useState<Format>("all");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState("");
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const inspector = useRef<HTMLElement>(null);
  const browser = useRef<HTMLElement>(null);

  const q = query.trim().toLowerCase();
  const shown = items.filter((item) => {
    if (tab === "unused" ? item.uses.length : tab !== "all" && item.collection !== tab) return false;
    if (format === "photo" ? item.type === "SVG" || item.type === "MP4" : format !== "all" && item.type !== format) {
      return false;
    }
    return (
      !q ||
      [item.filename, item.alt, ...item.uses.map((use) => use.label)].some((text) =>
        text.toLowerCase().includes(q),
      )
    );
  });
  const selected = items.find((item) => item.id === selectedId) ?? shown[0] ?? items[0];

  const uploads = items.filter((item) => !item.builtIn);
  const storage = uploads.reduce(
    (sum, item) => sum + item.bytes + item.variants.reduce((total, copy) => total + copy.bytes, 0),
    0,
  );
  // SVG and video go up unchanged, so they would only dilute the figure.
  const saved = savedPercent(uploads.filter((item) => item.type !== "SVG" && item.type !== "MP4"));
  const undescribed = uploads.filter(missingAlt).length;

  function select(id: string) {
    setSelectedId(id);
    // Stacked below lg, where the inspector is above the grid and off screen.
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      inspector.current?.scrollIntoView({ block: "start" });
    }
  }

  async function upload(files: File[]) {
    if (!files.length || uploading) return;
    setUploading(true);
    setUploadErrors([]);
    const collection = MEDIA_COLLECTIONS.find((item) => item.value === tab)?.value ?? "learn";
    const failed: string[] = [];
    let last: string | null = null;
    for (const [index, file] of files.entries()) {
      setMessage(`Uploading ${index + 1} of ${files.length}: ${file.name}`);
      try {
        last = await uploadOne(file, collection);
      } catch (error) {
        console.error(error);
        failed.push(`${file.name}: ${error instanceof Error ? error.message : "Upload failed."}`);
      }
    }
    const done = files.length - failed.length;
    setMessage(done ? `${done} uploaded. Add alt text next.` : "");
    setUploadErrors(failed);
    setUploading(false);
    if (last) {
      setTab("all");
      setFormat("all");
      setQuery("");
      select(last);
    }
  }

  return (
    <main>
      <div className="bg-secondary/60 border-b">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-[clamp(1.25rem,4vw,2.5rem)] py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/admin"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium"
            >
              <IconArrowLeft aria-hidden className="size-4" />
              Back to dashboard
            </Link>
            <span className="bg-card text-muted-foreground inline-flex items-center gap-1.5 rounded-chip border px-3 py-1 text-xs font-medium">
              <IconCloudCheck aria-hidden className="text-success size-4" />
              {uploads.length} uploaded · {items.length - uploads.length} built in
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-heading text-3xl font-bold tracking-[-0.04em] md:text-[2.5rem] md:leading-tight">
                Media library
              </h1>
              <p className="text-muted-foreground mt-1 max-w-2xl text-pretty">
                Tool logos, guide pictures, social cards and clips in one place. Pictures become
                WebP on upload, and each file shows where it is used.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="lg"
                className="bg-card rounded-chip px-4"
                onClick={() => {
                  setTab("unused");
                  browser.current?.scrollIntoView({ block: "start" });
                }}
              >
                <IconUnlink aria-hidden />
                Review unused
              </Button>
              <Button
                size="lg"
                className="rounded-chip px-6"
                aria-expanded={uploadOpen}
                aria-controls="media-upload"
                onClick={() => setUploadOpen((open) => !open)}
              >
                <IconUpload aria-hidden />
                Upload media
              </Button>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Total assets"
              value={String(items.length)}
              note={`${MEDIA_COLLECTIONS.length} collections`}
            />
            <Stat
              label="Storage used"
              value={formatBytes(storage)}
              note={`of ${formatBytes(STORAGE_QUOTA_BYTES)}`}
            />
            <Stat
              label="WebP savings"
              value={saved === null ? "None yet" : `${saved}%`}
              note="uploads"
            />
            <Stat label="Missing alt text" value={String(undescribed)} note="uploads" />
          </dl>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-[clamp(1.25rem,4vw,2.5rem)] py-8">
        <section
          id="media-upload"
          hidden={!uploadOpen}
          aria-label="Upload media"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void upload([...event.dataTransfer.files]);
          }}
          className={cn(
            "border-primary rounded-2xl border-2 border-dashed p-6",
            dragging ? "bg-primary/10" : "bg-card",
          )}
        >
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <span className="bg-secondary text-primary inline-flex size-12 shrink-0 items-center justify-center rounded-full">
                <IconCloudUpload aria-hidden className="size-6" />
              </span>
              <div>
                <h2 className="font-heading font-semibold">Drop pictures, SVGs or MP4 clips here</h2>
                <p className="text-muted-foreground text-sm">
                  Up to {formatBytes(MAX_MEDIA_BYTES)} each. JPG, PNG and WebP are resized, saved as
                  WebP and stripped of location data.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <input
                ref={picker}
                type="file"
                multiple
                hidden
                accept={Object.keys(MEDIA_TYPES).join(",")}
                onChange={(event) => {
                  const files = [...(event.target.files ?? [])];
                  // So picking the same file again still fires.
                  event.target.value = "";
                  void upload(files);
                }}
              />
              <Button
                className="rounded-chip px-4"
                disabled={uploading}
                onClick={() => picker.current?.click()}
              >
                {uploading ? "Uploading…" : "Choose files"}
              </Button>
              <Button
                variant="outline"
                className="rounded-chip px-4"
                onClick={() => setUploadOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </section>
        <p role="status" className={message ? "text-sm" : "sr-only"}>
          {message}
        </p>
        {uploadErrors.length ? (
          <ul role="alert" className="text-destructive space-y-1 text-sm">
            {uploadErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-12">
          <aside
            ref={inspector}
            aria-label="Asset details"
            className="min-w-0 scroll-mt-16 lg:sticky lg:top-20 lg:order-last lg:col-span-5 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
          >
            {selected ? (
              // Keyed by id so unsaved edits never carry over to another asset.
              <MediaInspector key={selected.id} item={selected} />
            ) : null}
          </aside>

          <section
            ref={browser}
            aria-label="Assets"
            className="bg-card min-w-0 scroll-mt-16 rounded-2xl border p-4 sm:p-6 lg:col-span-7"
          >
            <div
              role="group"
              aria-label="Collection"
              className="flex flex-wrap gap-1 border-b pb-3"
            >
              {TABS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tab === value}
                  onClick={() => setTab(value)}
                  className={pillTab(tab === value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <IconSearch
                  aria-hidden
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search file name, alt text or page"
                  aria-label="Search media"
                  className="bg-secondary h-10 rounded-chip pl-10"
                />
              </div>
              <div className="flex items-center gap-1">
                <select
                  value={format}
                  onChange={(event) => setFormat(event.target.value as Format)}
                  aria-label="Format"
                  className="border-input bg-secondary focus-visible:border-ring focus-visible:ring-ring/50 h-10 rounded-chip border px-3 text-xs font-medium outline-none focus-visible:ring-3"
                >
                  {FORMATS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                {(
                  [
                    ["grid", "Grid view", IconLayoutGrid],
                    ["list", "List view", IconList],
                  ] as const
                ).map(([value, label, Icon]) => (
                  <Button
                    key={value}
                    size="icon"
                    variant={view === value ? "default" : "secondary"}
                    aria-label={label}
                    aria-pressed={view === value}
                    onClick={() => setView(value)}
                    className="size-10 rounded-chip"
                  >
                    <Icon aria-hidden />
                  </Button>
                ))}
              </div>
            </div>

            <p role="status" className="text-muted-foreground my-3 font-mono text-[11px] tabular-nums">
              Showing {shown.length} of {items.length}
            </p>

            {shown.length ? (
              <ul className={view === "grid" ? "grid gap-3 sm:grid-cols-2" : "flex flex-col gap-2"}>
                {shown.map((item) => (
                  <li key={item.id} className="min-w-0">
                    <AssetCard
                      item={item}
                      view={view}
                      active={item.id === selected?.id}
                      onSelect={() => select(item.id)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground py-10 text-center text-sm">
                Nothing matches. Try another collection or clear the search.
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function AssetCard({
  item,
  view,
  active,
  onSelect,
}: {
  item: MediaItem;
  view: "grid" | "list";
  active: boolean;
  onSelect: () => void;
}) {
  const specs = [
    view === "list" ? item.type : null,
    item.width ? `${item.width}×${item.height}` : null,
    formatBytes(item.bytes),
  ]
    .filter(Boolean)
    .join(" · ");
  const badge = item.builtIn ? (
    <Badge variant="secondary">Built in</Badge>
  ) : missingAlt(item) ? (
    <Badge variant="destructive">Missing alt</Badge>
  ) : (
    <Badge variant="outline" className="text-success">
      Alt OK
    </Badge>
  );

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(
        "focus-visible:ring-ring/50 w-full rounded-xl border p-2 text-left transition-colors outline-none focus-visible:ring-3",
        active ? "border-primary bg-primary/5" : "bg-secondary/50 hover:bg-secondary",
        view === "list" && "flex items-center gap-3",
      )}
    >
      <span
        className={cn(
          "bg-muted block shrink-0 overflow-hidden rounded-md",
          view === "grid" ? "aspect-video" : "h-12 w-20",
        )}
      >
        <MediaThumb item={item} className={view === "list" ? "p-1" : undefined} />
      </span>
      <span className={cn("block min-w-0", view === "grid" ? "px-1 pt-2 pb-1" : "flex-1")}>
        <span className="flex items-center justify-between gap-2">
          <span className="font-heading truncate font-semibold">{item.filename}</span>
          {view === "grid" ? (
            <span className="text-muted-foreground shrink-0 font-mono text-[11px]">{item.type}</span>
          ) : null}
        </span>
        <span className="mt-1 flex items-center justify-between gap-2">
          <span className="text-muted-foreground truncate font-mono text-[11px]">{specs}</span>
          {badge}
        </span>
      </span>
    </button>
  );
}
