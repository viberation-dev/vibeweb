"use client";

import { IconExternalLink, IconShield } from "@tabler/icons-react";
import { useId, useState } from "react";

import { choiceClass, pillClass } from "@/components/features/resource/pill";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { AI_CHATS, launcherHref } from "@/lib/ai-launchers";
import { auditPrompt } from "@/lib/article-layout";
import { cn } from "@/lib/utils";
import type { BlockOf } from "@/lib/validation/blocks";

function exposure(risks: number) {
  if (risks >= 2) return { text: `High exposure (${risks} risks)`, tone: "bg-destructive/10 text-destructive-ink" };
  if (risks === 1) return { text: "Elevated exposure (1 risk)", tone: "bg-primary/10 text-primary-ink" };
  return { text: "Low exposure (isolated)", tone: "bg-success/10 text-success" };
}

/**
 * Tick what your setup exposes, read the risk, take a prompt written for it.
 *
 * Nothing is saved: it is a calculator, and the answer is the prompt you
 * leave with.
 */
export function AuditBlock({ toggles, prompts }: BlockOf<"audit">) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(
    () => new Set(toggles.filter((toggle) => toggle.checked).map((toggle) => toggle.key)),
  );
  const [active, setActive] = useState(0);
  const [openedIn, setOpenedIn] = useState<string | null>(null);
  const id = useId();

  const risk = exposure(ticked.size);
  const text = auditPrompt(prompts[active], ticked);

  return (
    <div className="bg-card flex flex-col gap-gutter rounded-xl border p-3 sm:p-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div role="group" aria-label="What your setup exposes" className="flex flex-wrap items-center gap-2">
          {toggles.map((toggle) => (
            <label
              key={toggle.key}
              className="bg-muted/50 dark:bg-muted hover:border-primary inline-flex cursor-pointer items-center gap-1.5 rounded-chip border px-3 py-1.5 text-xs leading-4 font-medium"
            >
              <input
                type="checkbox"
                checked={ticked.has(toggle.key)}
                onChange={(event) => {
                  const next = new Set(ticked);
                  if (event.target.checked) next.add(toggle.key);
                  else next.delete(toggle.key);
                  setTicked(next);
                }}
                className="accent-primary size-4"
              />
              {toggle.title}
            </label>
          ))}
        </div>
        <span
          aria-live="polite"
          className={cn(
            "inline-flex items-center gap-1 rounded-chip px-3 py-1 text-[11px] leading-4 font-medium",
            risk.tone,
          )}
        >
          <IconShield aria-hidden className="size-3.5" />
          {risk.text}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Prompts" className="flex flex-wrap items-center gap-1">
          {prompts.map((prompt, i) => (
            <button
              key={prompt.title}
              id={`${id}-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-controls={`${id}-prompt`}
              onClick={() => setActive(i)}
              className={choiceClass(i === active)}
            >
              {prompt.title}
            </button>
          ))}
        </div>
        <CopyButton key={text} text={text} label="Copy prompt" className="rounded-chip px-3 text-xs" />
      </div>

      <p
        id={`${id}-prompt`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${active}`}
        className="article-code bg-muted/50 dark:bg-muted rounded-lg border p-3 text-pretty"
      >
        {text}
      </p>

      <div className="flex flex-wrap items-center gap-1">
        <span className="text-muted-foreground mr-1 text-[13px]">Open in:</span>
        {AI_CHATS.slice(0, 4).map((tool) => (
          <a
            key={tool.name}
            href={launcherHref(tool, text)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              // Fire and forget: waiting would make the new tab a popup.
              navigator.clipboard?.writeText(text).then(() => setOpenedIn(tool.name), () => {});
            }}
            className={cn(pillClass, "bg-muted/50 dark:bg-muted py-1 text-[11px]")}
          >
            {tool.name}
            <IconExternalLink aria-hidden className="size-3" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ))}
        <span aria-live="polite" className="text-success ml-auto font-mono text-[11px]">
          {openedIn ? `Copied. Paste it into ${openedIn} if it opens empty.` : ""}
        </span>
      </div>
    </div>
  );
}
