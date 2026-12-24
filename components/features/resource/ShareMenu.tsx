"use client";

import {
  IconBrandFacebook,
  IconBrandGoogle,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandPinterest,
  IconBrandThreads,
  IconBrandX,
  IconCheck,
  IconLink,
  IconShare2,
} from "@tabler/icons-react";
import { useEffect, useRef, useState, type ComponentType } from "react";

import { pillClass } from "@/components/features/resource/pill";
import { preferredSourceUrl, SHARE_NETWORKS } from "@/lib/share";
import { siteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  x: IconBrandX,
  facebook: IconBrandFacebook,
  linkedin: IconBrandLinkedin,
  threads: IconBrandThreads,
  pinterest: IconBrandPinterest,
};

const itemClass =
  "hover:bg-secondary flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[0.9375rem] text-left transition-colors";

/** The site's bare domain, which is what Google's preferences page expects. */
const domain = new URL(siteUrl).hostname;

/**
 * The share button at the end of an article: every network, copy link, and
 * Google's "preferred source" setting, behind one icon.
 *
 * Click to open, not hover: a menu that only opens on hover is one phone
 * readers never see.
 */
export function ShareMenu({ url, title }: { url: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* Clipboard access can be refused outright; the URL is in the bar. */
    }
  };

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className={cn(pillClass, "text-muted-foreground hover:text-primary size-9 p-0")}
      >
        <IconShare2 aria-hidden className="size-[17px]" />
        <span className="sr-only">Share</span>
      </button>

      {open ? (
        <div
          role="menu"
          className="border-border bg-card absolute right-0 bottom-[calc(100%+0.5rem)] z-20 min-w-56 rounded-2xl border p-2 shadow-xl"
        >
          {SHARE_NETWORKS.map((network) => {
            const Icon = ICONS[network.key];
            return (
              <a
                key={network.key}
                role="menuitem"
                href={network.href(url, title)}
                target="_blank"
                rel="noopener noreferrer"
                className={itemClass}
              >
                <Icon className="size-[1.1875rem]" />
                {network.label}
              </a>
            );
          })}

          {/* Instagram has no web share intent — see lib/share.ts. */}
          <button type="button" role="menuitem" onClick={copy} className={itemClass}>
            <IconBrandInstagram className="size-[1.1875rem]" />
            Instagram
          </button>

          <button type="button" role="menuitem" onClick={copy} className={itemClass}>
            {copied ? (
              <IconCheck className="size-[1.1875rem]" />
            ) : (
              <IconLink className="size-[1.1875rem]" />
            )}
            {copied ? "Copied" : "Copy link"}
          </button>

          {/* A link to Google's own setting, not a claim that we already are one. */}
          <a
            role="menuitem"
            href={preferredSourceUrl(domain)}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(itemClass, "mt-1 border-t pt-3")}
          >
            <IconBrandGoogle className="size-[1.1875rem]" />
            Prefer us on Google
          </a>
        </div>
      ) : null}
    </div>
  );
}
