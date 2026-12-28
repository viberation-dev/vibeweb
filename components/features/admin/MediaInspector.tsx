"use client";

import { useRef, useState, useTransition } from "react";

import {
  deleteMediaAction,
  replaceVariantsAction,
  saveMediaAction,
  type MediaResult,
} from "@/app/(site)/admin/media/actions";
import {
  collectionLabel,
  CopyUrl,
  MediaThumb,
  pillTab,
  UseList,
  type MediaItem,
} from "@/components/features/admin/MediaParts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/integrations/supabase/client";
import {
  FOCAL_POINTS,
  formatBytes,
  MEDIA_COLLECTIONS,
  mediaSlug,
  mediaUrl,
  type FocalPoint,
  type MediaCollection,
} from "@/lib/media";
import { extensionOf, recreateCopies } from "@/lib/media-encode";
import { removeMediaFiles, uploadMediaFile } from "@/lib/queries/media";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "details", label: "Details" },
  { value: "copies", label: "Sizes" },
  { value: "usage", label: "Usage" },
] as const;

const VARIANT_LABELS = { small: "Small", social: "Social card" } as const;

const fieldClass =
  "border-input bg-secondary focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3";

/** Makes the smaller copy and social card again and swaps them in. */
async function rebuildCopies(item: MediaItem, focal: FocalPoint): Promise<MediaResult> {
  const client = createClient();
  const stored: string[] = [];
  const variants = [];
  try {
    // Stamped, because a path is cached for a year and never reused.
    const base = `${item.id}/${mediaSlug(item.filename)}-${Date.now()}`;
    for (const { kind, file } of await recreateCopies(item.url, focal)) {
      const path = `${base}-${kind}.${extensionOf(file.type)}`;
      await uploadMediaFile(client, path, file.blob);
      stored.push(path);
      variants.push({ kind, path, width: file.width!, height: file.height!, bytes: file.blob.size });
    }
  } catch (error) {
    console.error(error);
    await removeMediaFiles(client, stored).catch(console.error);
    return { error: "The sizes could not be recreated." };
  }
  const result = await replaceVariantsAction(item.id, variants);
  // An error means the asset still points at the old copies.
  if (result.error) await removeMediaFiles(client, stored).catch(console.error);
  return result;
}

export function MediaInspector({ item }: { item: MediaItem }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("details");
  const [alt, setAlt] = useState(item.alt);
  const [collection, setCollection] = useState(item.collection);
  const [focal, setFocal] = useState(item.focal);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const confirmDelete = useRef<HTMLDialogElement>(null);

  const isPicture = item.type !== "SVG" && item.type !== "MP4";

  function run(work: () => Promise<MediaResult>, done: string) {
    setNote("");
    setError("");
    startTransition(async () => {
      try {
        const result = await work();
        if (result.error) setError(result.error);
        else setNote(done);
      } catch (cause) {
        console.error(cause);
        setError("Something went wrong. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="bg-card flex flex-col gap-4 rounded-2xl border p-4 sm:p-6">
      <div className="bg-muted aspect-video overflow-hidden rounded-xl border">
        {item.type === "MP4" ? (
          <video src={item.url} controls preload="metadata" className="size-full" />
        ) : (
          <MediaThumb item={{ ...item, focal }} />
        )}
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold break-words">{item.filename}</h2>
          <p className="text-muted-foreground font-mono text-[11px]">
            {[
              item.type,
              item.width ? `${item.width}×${item.height}` : null,
              formatBytes(item.bytes),
              collectionLabel(item.collection),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <CopyUrl url={item.url} label={item.builtIn ? "Copy path" : "Copy URL"} />
      </div>

      {item.builtIn ? (
        <>
          <p className="bg-secondary rounded-xl p-3 text-sm">
            This file ships with the site&rsquo;s code, so it is changed in the repository. Its alt
            text is written on the page that shows it.
          </p>
          <div>
            <h3 className="mb-2 text-xs font-medium">Used on</h3>
            <UseList uses={item.uses} />
          </div>
        </>
      ) : (
        <>
          <div role="group" aria-label="Asset sections" className="flex gap-1 border-b pb-2">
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

          {tab === "details" ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                run(async () => {
                  const result = await saveMediaAction(item.id, {
                    alt,
                    collection,
                    focal_point: focal,
                  });
                  // The social card is cropped around the focal point.
                  if (!result.error && focal !== item.focal && item.variants.length) {
                    return rebuildCopies(item, focal);
                  }
                  return result;
                }, "Saved.");
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="media-alt">Alt text</Label>
                <button
                  type="button"
                  className="text-primary text-xs font-medium hover:underline"
                  onClick={() => {
                    const words = item.filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
                    setAlt(words.charAt(0).toUpperCase() + words.slice(1));
                  }}
                >
                  Start from file name
                </button>
              </div>
              <textarea
                id="media-alt"
                rows={2}
                maxLength={500}
                value={alt}
                onChange={(event) => setAlt(event.target.value)}
                placeholder="Describe what the picture shows"
                className={cn(fieldClass, "py-2")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="media-collection">Collection</Label>
                  <select
                    id="media-collection"
                    value={collection}
                    onChange={(event) => setCollection(event.target.value as MediaCollection)}
                    className={cn(fieldClass, "h-10")}
                  >
                    {MEDIA_COLLECTIONS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                {isPicture ? (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="media-focal">Focal point</Label>
                    <select
                      id="media-focal"
                      value={focal}
                      onChange={(event) => setFocal(event.target.value as FocalPoint)}
                      className={cn(fieldClass, "h-10")}
                    >
                      {FOCAL_POINTS.map(({ value, label }) => (
                        <option key={value} value={value}>
                          {label} ({value})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>
              <Button type="submit" size="lg" disabled={pending} className="rounded-chip">
                {pending ? "Saving…" : "Save details"}
              </Button>
            </form>
          ) : null}

          {tab === "copies" ? (
            <div className="flex flex-col gap-3">
              <ul className="bg-secondary flex flex-col gap-2 rounded-xl border p-3 text-xs">
                <SizeRow
                  label="Full"
                  width={item.width}
                  height={item.height}
                  bytes={item.bytes}
                  original={item.originalBytes}
                  url={item.url}
                />
                {item.variants.map((copy) => (
                  <SizeRow
                    key={copy.path}
                    label={VARIANT_LABELS[copy.kind]}
                    width={copy.width}
                    height={copy.height}
                    bytes={copy.bytes}
                    original={item.originalBytes}
                    url={mediaUrl(copy.path)}
                  />
                ))}
              </ul>
              {isPicture ? (
                <Button
                  variant="outline"
                  size="lg"
                  disabled={pending}
                  className="rounded-chip"
                  onClick={() => run(() => rebuildCopies(item, item.focal), "Sizes recreated.")}
                >
                  {pending ? "Working…" : "Recreate sizes"}
                </Button>
              ) : (
                <p className="text-muted-foreground text-sm">
                  SVG and MP4 files are stored as they were uploaded.
                </p>
              )}
            </div>
          ) : null}

          {tab === "usage" ? (
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-medium">Used on</h3>
              <UseList uses={item.uses} />
              <Button
                variant="destructive"
                size="lg"
                className="rounded-chip"
                disabled={pending || item.uses.length > 0}
                onClick={() => confirmDelete.current?.showModal()}
              >
                {pending ? "Deleting…" : "Delete asset"}
              </Button>
              <dialog
                ref={confirmDelete}
                role="alertdialog"
                aria-labelledby="media-delete-title"
                aria-describedby="media-delete-text"
                onClick={(event) => {
                  // Clicking the backdrop closes; clicking the panel does not.
                  if (event.target === event.currentTarget) event.currentTarget.close();
                }}
                className="bg-card text-foreground m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border p-0 backdrop:bg-black/40"
              >
                <div className="flex flex-col gap-3 p-6">
                  <h2 id="media-delete-title" className="font-heading text-lg font-semibold">
                    Delete this asset?
                  </h2>
                  <p id="media-delete-text" className="text-muted-foreground text-sm">
                    <span className="text-foreground font-medium break-all">{item.filename}</span>{" "}
                    and all its sizes will be deleted for good. This cannot be undone.
                  </p>
                  {/* Cancel comes first, so it is what showModal() focuses. */}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="lg"
                      className="rounded-chip"
                      onClick={() => confirmDelete.current?.close()}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      size="lg"
                      className="rounded-chip"
                      onClick={() => {
                        confirmDelete.current?.close();
                        run(() => deleteMediaAction(item.id), "Deleted.");
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </dialog>
              {item.uses.length ? (
                <p className="text-muted-foreground text-xs">
                  Remove it from the pages above before deleting it.
                </p>
              ) : null}
            </div>
          ) : null}

          <p role="status" className={note ? "text-success text-sm" : "sr-only"}>
            {note}
          </p>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

function SizeRow({
  label,
  width,
  height,
  bytes,
  original,
  url,
}: {
  label: string;
  width: number | null;
  height: number | null;
  bytes: number;
  original: number;
  url: string;
}) {
  const change = Math.round((bytes / original - 1) * 100);
  return (
    <li className="flex items-center justify-between gap-2">
      <span className="min-w-0">
        <span className="font-medium">{label}</span>{" "}
        <span className="text-muted-foreground font-mono">
          {width ? `${width}×${height} · ` : ""}
          {formatBytes(bytes)}
          {change < 0 ? ` (${change}%)` : ""}
        </span>
      </span>
      <CopyUrl url={url} label="Copy" />
    </li>
  );
}
