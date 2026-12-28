"use client";

import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Copy-to-clipboard with a confirmation state (§31 CopyablePromptBlock).
 *
 * One of the few genuinely client-side things in this app — the clipboard
 * has no server-side equivalent. It degrades honestly: without JavaScript
 * the button simply does not appear, and the prompt text is still selectable
 * because it is rendered as plain text beside it, not locked in a widget.
 */
export function CopyButton({
  text,
  label = "Copy",
  variant = "outline",
  className,
}: {
  text: string;
  label?: string;
  variant?: "outline" | "default";
  className?: string;
}) {
  const [result, setResult] = useState<"copied" | "blocked" | null>(null);
  const copied = result === "copied";

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setResult("copied");
        } catch {
          // Clipboard access can be denied (insecure origin, permissions).
          // Say so: not every button has its text on screen beside it.
          setResult("blocked");
        }
      }}
      aria-live="polite"
    >
      {copied ? <IconCheck aria-hidden /> : <IconCopy aria-hidden />}
      {copied ? "Copied" : result === "blocked" ? "Copy blocked" : label}
    </Button>
  );
}
