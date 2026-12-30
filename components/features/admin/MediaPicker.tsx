"use client";

import { IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { MediaThumb, type MediaItem } from "@/components/features/admin/MediaParts";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * The media library as a drawer, for picking one file. Mount it to open it.
 * A native modal dialog, so Escape, focus and the backdrop come for free.
 * Rendered into <body>, so Enter in its search box cannot submit the form
 * that opened it.
 */
export function MediaPicker({
  items,
  hint,
  onPick,
  onClose,
}: {
  items: MediaItem[];
  hint: string;
  onPick: (item: MediaItem) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => dialog.current?.showModal(), []);

  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (item) => !q || `${item.filename} ${item.alt}`.toLowerCase().includes(q),
  );

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby="picker-title"
      onClose={onClose}
      onClick={(event) => {
        // Only the backdrop is the dialog itself; everything inside is a child.
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="bg-card text-foreground fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md border-l p-0 backdrop:bg-black/40"
    >
      <div className="flex min-h-full flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-3 border-b pb-3">
          <div>
            <h2 id="picker-title" className="font-heading text-xl font-semibold">
              Media library
            </h2>
            <p className="text-muted-foreground text-sm">{hint}</p>
          </div>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Close media library"
            className="rounded-chip"
            onClick={() => dialog.current?.close()}
          >
            <IconX aria-hidden />
          </Button>
        </div>

        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search file name or alt text..."
          aria-label="Search media"
          className="h-10 rounded-chip"
        />

        {shown.length ? (
          <ul className="grid grid-cols-2 gap-2">
            {shown.map((item) => (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    onPick(item);
                    dialog.current?.close();
                  }}
                  className="bg-secondary/50 hover:border-primary focus-visible:ring-ring/50 w-full rounded-xl border p-1.5 text-left outline-none focus-visible:ring-3"
                >
                  <span className="bg-muted block aspect-video overflow-hidden rounded-md">
                    <MediaThumb item={item} />
                  </span>
                  <span className="block truncate px-1 pt-1.5 text-xs font-medium">{item.filename}</span>
                  <span className="text-muted-foreground block truncate px-1 pb-0.5 font-mono text-[11px]">
                    {item.type}
                    {item.width ? ` · ${item.width}×${item.height}` : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground py-8 text-center text-sm">
            {q ? "No file matches that search." : "Nothing of this kind has been uploaded yet."}
          </p>
        )}

        <Link
          href="/admin/media"
          target="_blank"
          className={buttonVariants({ variant: "link", className: "mt-auto self-start px-0" })}
        >
          Open full media library
        </Link>
      </div>
    </dialog>,
    document.body,
  );
}
