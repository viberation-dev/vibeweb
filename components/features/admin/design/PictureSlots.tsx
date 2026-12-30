"use client";

import { Dialog } from "@base-ui/react/dialog";
import { IconSearch, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DESIGN_MEDIA,
  DESIGN_MEDIA_NAMES,
  resolveDesignMedia,
  withDesignMedia,
  type DesignMediaName,
} from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";

/** The pictures the site shows in fixed places, each swappable from the library. */
export function PictureSlots({ draft, onChange, pictures }: DesignPanelProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Site pictures</h3>
        <Link
          href="/admin/media"
          target="_blank"
          className="text-primary text-xs font-medium hover:underline"
        >
          Manage in Media library
        </Link>
      </div>
      <div className="grid gap-3 @2xl:grid-cols-2">
        {DESIGN_MEDIA_NAMES.map((name) => {
          const { label, size, usedIn } = DESIGN_MEDIA[name];
          const path = draft.tokens.media?.[name];
          const pick = (next: string | null) =>
            onChange({ ...draft, tokens: withDesignMedia(draft.tokens, name, next) });

          return (
            <div key={name} className="bg-secondary/40 min-w-0 space-y-2 rounded-xl border p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-medium">{label}</h4>
                <span className="text-muted-foreground shrink-0 font-mono text-xs">{size}</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveDesignMedia(draft.tokens, name)}
                alt={`Current ${label.toLowerCase()}`}
                className="bg-secondary aspect-video w-full rounded-lg border object-cover"
              />
              <p className="text-muted-foreground text-xs">{usedIn}</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground min-w-0 truncate font-mono text-xs">
                  {path ? path.split("/")[1] : "Original"}
                </span>
                <span className="flex shrink-0 gap-1.5">
                  {path ? (
                    <Button type="button" variant="ghost" size="xs" onClick={() => pick(null)}>
                      Use original
                    </Button>
                  ) : null}
                  <PicturePicker name={name} current={path} pictures={pictures} onPick={pick} />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PicturePicker({
  name,
  current,
  pictures,
  onPick,
}: {
  name: DesignMediaName;
  current: string | undefined;
  pictures: DesignPanelProps["pictures"];
  onPick: (path: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { label } = DESIGN_MEDIA[name];

  const fitting = pictures.filter(({ paths }) => paths[name]);
  const needle = query.trim().toLowerCase();
  const shown = fitting.filter(({ filename, alt }) =>
    `${filename} ${alt}`.toLowerCase().includes(needle),
  );

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        render={
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="rounded-chip px-2.5"
            aria-label={`Change ${label.toLowerCase()}`}
          />
        }
      >
        Change
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Popup className="bg-card text-card-foreground fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-4 overflow-y-auto border-l p-5 outline-none">
          <div className="flex items-start justify-between gap-3 border-b pb-4">
            <div>
              <Dialog.Title className="font-heading text-xl font-semibold tracking-tight">
                Media library
              </Dialog.Title>
              <Dialog.Description className="text-muted-foreground text-sm">
                Pick a file for the {label.toLowerCase()}. It goes live when you save.
              </Dialog.Description>
            </div>
            <Dialog.Close
              render={<Button type="button" variant="ghost" size="icon" aria-label="Close" />}
            >
              <IconX aria-hidden />
            </Dialog.Close>
          </div>

          <span className="relative block">
            <IconSearch
              aria-hidden
              className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search pictures"
              placeholder="Search file names"
              className="pl-9"
            />
          </span>

          {shown.length ? (
            <ul className="grid grid-cols-2 gap-2">
              {shown.map((picture) => (
                <li key={picture.id} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={picture.paths[name] === current}
                    onClick={() => {
                      onPick(picture.paths[name]!);
                      setOpen(false);
                    }}
                    className="bg-secondary/40 hover:border-primary aria-pressed:border-primary focus-visible:ring-ring/50 w-full space-y-1 rounded-xl border p-1.5 text-left outline-none focus-visible:ring-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={picture.thumb}
                      alt={picture.alt}
                      loading="lazy"
                      className="aspect-video w-full rounded-lg object-cover"
                    />
                    <span className="block truncate text-xs font-medium">{picture.filename}</span>
                    <span className="text-muted-foreground block font-mono text-[11px]">
                      {picture.width}×{picture.height}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
              {fitting.length
                ? "No file matches that search."
                : name === "share-image"
                  ? "Nothing fits yet. Upload a picture of at least 1200 × 630 to the media library first."
                  : "The media library has no pictures yet. Upload one first."}
            </p>
          )}

          <Link
            href="/admin/media"
            target="_blank"
            className="text-primary mt-auto border-t pt-4 text-sm font-medium hover:underline"
          >
            Open Media library
          </Link>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
