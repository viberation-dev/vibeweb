"use client";

import { useId, useState } from "react";

import { InlineCode } from "@/components/features/resource/InlineCode";
import { choiceClass } from "@/components/features/resource/pill";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { cn } from "@/lib/utils";
import type { BlockOf } from "@/lib/validation/blocks";

/** One command written two ways, with what each one means for you under it. */
export function CodeChoicesBlock({ label, choices }: BlockOf<"code_choices">) {
  const [active, setActive] = useState(0);
  const id = useId();

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <div className="bg-muted/50 dark:bg-muted flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
        <div role="tablist" aria-label={label} className="flex flex-wrap items-center gap-1">
          {choices.map((choice, i) => (
            <button
              key={choice.title}
              id={`${id}-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-controls={`${id}-panel-${i}`}
              onClick={() => setActive(i)}
              className={cn(choiceClass(i === active), "text-[11px]")}
            >
              {choice.title}
            </button>
          ))}
        </div>
        {/* Keyed, so "Copied" does not carry over to the other command. */}
        <CopyButton key={active} text={choices[active].code} className="h-6 rounded-chip px-3 text-[11px]" />
      </div>
      {choices.map((choice, i) => (
        <div
          key={choice.title}
          id={`${id}-panel-${i}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== active}
        >
          <pre className="article-code p-3 whitespace-pre-wrap">
            <code>{choice.code}</code>
          </pre>
          <p
            className={cn(
              "article-small border-t px-3 py-2",
              choice.tone === "bad" ? "bg-destructive/10 text-destructive-ink" : "bg-success/10 text-success",
            )}
          >
            <InlineCode text={choice.body} />
          </p>
        </div>
      ))}
    </div>
  );
}
