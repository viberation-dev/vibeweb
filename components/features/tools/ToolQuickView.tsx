"use client";

import {
  IconArrowRight,
  IconArrowUpRight,
  IconStar,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { outboundRel } from "@/lib/outbound";

/** What the drawer shows for one tool; built on the server per card. */
export type QuickViewTool = {
  id: string;
  slug: string;
  name: string;
  icon: ReactNode;
  pricing: ReactNode;
  /** Labels the Visit link and sets its rel. */
  affiliate: boolean;
  description: string | null;
  tags: string[];
  /** The card's live line: "176K stars" for a skill, the model count for a family. */
  traction?: string;
};

/**
 * Quick view for the directory (2026-12 redesign, code.html's drawer).
 *
 * A plain click on a card's title link opens a side panel instead of the
 * tool page; a modified or middle click still opens the page, and the panel
 * links to it, so the page stays one click away and crawlable. A native
 * <dialog>: Escape closes it and focus stays inside. Clicking the backdrop
 * closes it too.
 */
export function ToolQuickView({
  tools,
  returnTo,
  children,
}: {
  tools: QuickViewTool[];
  returnTo: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<QuickViewTool | null>(null);

  function onClick(event: React.MouseEvent) {
    if (
      event.defaultPrevented ||
      // Clicks inside the open drawer are its own.
      dialog.current?.contains(event.target as Node) ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    // Only the title link: the one inside a card's heading.
    const link = (event.target as Element).closest("h3 > a[href^='/tools/']");
    if (!link) return;
    const slug = link.getAttribute("href")!.slice("/tools/".length);
    const tool = tools.find((t) => t.slug === slug);
    if (!tool) return;
    event.preventDefault();
    setOpen(tool);
    dialog.current?.showModal();
  }

  return (
    // Capture, so this runs before next/link's own click handler navigates.
    // A real box, not `contents`: Next measures this element to scroll a new
    // page to the top, and gives up on one with no size.
    <div onClickCapture={onClick}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="quick-view-title"
        onClose={() => setOpen(null)}
        onClick={(event) => {
          // Clicking the backdrop closes; clicking the panel does not.
          if (event.target === dialog.current) dialog.current.close();
        }}
        className="bg-card text-foreground border-border fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md border-l p-0 backdrop:bg-black/40"
      >
        {open ? (
          <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto p-6">
            <div className="flex flex-col gap-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="bg-secondary border-border text-primary flex size-12 shrink-0 items-center justify-center rounded-xl border has-[img]:bg-white [&_svg]:size-6">
                    {open.icon}
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2
                      id="quick-view-title"
                      className="font-heading text-xl font-semibold tracking-tight"
                    >
                      {open.name}
                    </h2>
                    <div className="flex">{open.pricing}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dialog.current?.close()}
                  aria-label="Close tool details"
                  className="text-muted-foreground hover:bg-secondary hover:text-foreground rounded-chip p-1.5"
                >
                  <IconX aria-hidden className="size-5" />
                </button>
              </div>

              {open.description ? (
                <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
                  {open.description}
                </p>
              ) : null}

              {open.tags.length ? (
                <div className="flex flex-col gap-2">
                  <span className="text-muted-foreground text-xs font-bold tracking-widest uppercase">
                    Capabilities &amp; tags
                  </span>
                  <ul className="flex flex-wrap gap-1.5">
                    {open.tags.map((tag) => (
                      <li
                        key={tag}
                        className="bg-secondary text-muted-foreground rounded-md px-2 py-1 text-xs font-medium"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {open.traction ? (
                <div className="bg-secondary border-border flex items-center justify-between gap-3 rounded-xl border p-card-sm">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <IconStar aria-hidden className="text-primary size-4" />
                    Traction
                  </span>
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {open.traction}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2 [&_button]:w-full">
                <BookmarkButton
                  targetType="tool"
                  targetId={open.id}
                  returnTo={returnTo}
                  itemName={open.name}
                />
                <div className="flex flex-col items-center gap-1.5">
                  <a
                    href={`/go/${open.slug}`}
                    rel={outboundRel(open.affiliate)}
                    target="_blank"
                    className={buttonVariants({
                      variant: "outbound",
                      className: "rounded-chip w-full",
                    })}
                  >
                    Visit tool
                    <IconArrowUpRight aria-hidden />
                  </a>
                  {open.affiliate ? (
                    <Badge variant="secondary">Affiliate</Badge>
                  ) : null}
                </div>
              </div>
              <Link
                href={`/tools/${open.slug}`}
                className="text-primary inline-flex items-center justify-center gap-1 py-2 text-sm font-semibold hover:underline"
              >
                Full details
                <IconArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
