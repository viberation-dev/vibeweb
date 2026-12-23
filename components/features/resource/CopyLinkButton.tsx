"use client";

import { IconCheck, IconLink } from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { pillClass } from "@/components/features/resource/pill";
import { cn } from "@/lib/utils";

/** Copies the page's canonical address, not whatever query it was reached with. */
export function CopyLinkButton({
  url,
  iconOnly = false,
  className,
}: {
  url: string;
  iconOnly?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const Icon = copied ? IconCheck : IconLink;
  return (
    <button
      type="button"
      onClick={() => {
        // Refused clipboard: the address is in the bar, so say nothing.
        navigator.clipboard?.writeText(url).then(() => setCopied(true), () => {});
      }}
      className={cn(pillClass, "text-muted-foreground hover:text-foreground", iconOnly && "size-9 p-0", className)}
    >
      <Icon aria-hidden className={iconOnly ? "size-[17px]" : "size-4"} />
      <span aria-live="polite" className={iconOnly ? "sr-only" : undefined}>
        {copied ? "Copied!" : "Copy link"}
      </span>
    </button>
  );
}
