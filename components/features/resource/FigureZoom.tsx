"use client";

import { IconX, IconZoomIn } from "@tabler/icons-react";
import { useId, useRef } from "react";

import { pillClass } from "@/components/features/resource/pill";
import { cn } from "@/lib/utils";

/** "Inspect diagram": the picture at full size in a native dialog. */
export function FigureZoom({ src, alt, title }: { src: string; alt: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={cn(pillClass, "text-primary")}
      >
        <IconZoomIn aria-hidden className="size-4" />
        Inspect diagram
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        // A click on the backdrop lands on the dialog element itself.
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
        className="bg-card text-card-foreground m-auto w-[min(94vw,56rem)] max-w-none overflow-hidden rounded-xl border p-0 backdrop:bg-black/80"
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <span id={id} className="font-heading font-semibold">
            {title}
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
            className="bg-muted text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex size-9 items-center justify-center rounded-chip focus-visible:ring-3 focus-visible:outline-none"
          >
            <IconX aria-hidden className="size-[18px]" />
          </button>
        </div>
        {/* On a phone the picture keeps a readable size and scrolls sideways. */}
        <div className="bg-background overflow-x-auto p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} loading="lazy" className="w-full min-w-[40rem] rounded-lg border" />
        </div>
      </dialog>
    </>
  );
}
