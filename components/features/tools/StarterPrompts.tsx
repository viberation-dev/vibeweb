"use client";

import {
  IconArrowLeft,
  IconArrowRight,
  IconExternalLink,
  IconX,
} from "@tabler/icons-react";
import { useRef, useState } from "react";

import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { Button } from "@/components/ui/button";
import type { Prompt } from "@/lib/queries/prompts";

/**
 * Starter prompts on a tool page (VIB-111; 2026-12 redesign layout): a card
 * grid, each with copy and "View full prompt", which opens the prompt in a
 * native <dialog> with copy and previous / next. The full text is in the
 * dialog's markup from the start, so it is still on the page without
 * JavaScript. Renders nothing when the tool has none.
 */
export function StarterPrompts({ prompts }: { prompts: readonly Prompt[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);

  if (prompts.length === 0) return null;

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const step = (by: number) =>
    setIndex((i) => (i + by + prompts.length) % prompts.length);
  const current = prompts[index];

  return (
    <section className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">
        Copy one, fill in the brackets, and paste it into your tool.
      </p>
      <ul className="grid grid-cols-1 items-stretch gap-gutter md:grid-cols-2">
        {prompts.map((prompt, i) => (
          <li
            key={prompt.id}
            className="bg-card border-border flex h-full flex-col justify-between gap-gutter-sm rounded-2xl border p-card-md"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                {prompt.use_case_category ? (
                  <span className="bg-primary/10 text-primary rounded-sm px-2 py-0.5 text-xs font-medium capitalize">
                    {prompt.use_case_category}
                  </span>
                ) : (
                  <span />
                )}
                <CopyButton text={prompt.prompt_text} label="Copy" />
              </div>
              <h3 className="font-heading font-semibold">{prompt.title}</h3>
              <p className="text-muted-foreground line-clamp-2 text-sm">
                {prompt.prompt_text}
              </p>
            </div>
            <div className="border-border flex justify-end border-t pt-3">
              <button
                type="button"
                onClick={() => open(i)}
                className="bg-secondary border-border text-primary hover:border-primary inline-flex items-center gap-1.5 rounded-chip border px-3 py-1.5 text-xs font-medium transition-colors"
              >
                <IconExternalLink aria-hidden className="size-4" />
                View full prompt
              </button>
            </div>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-labelledby="prompt-inspector-title"
        onClick={(event) => {
          // Clicking the backdrop closes; clicking the panel does not.
          if (event.target === dialog.current) dialog.current.close();
        }}
        className="bg-card text-foreground border-border m-auto w-[min(48rem,calc(100%-2rem))] max-w-none rounded-2xl border p-0 backdrop:bg-black/50"
      >
        <div className="flex max-h-[85vh] flex-col">
          <div className="border-border flex items-start justify-between gap-3 border-b p-5">
            <div className="min-w-0">
              <h3
                id="prompt-inspector-title"
                className="font-heading text-lg font-semibold"
              >
                {current.title}
              </h3>
              {current.use_case_category ? (
                <span className="text-muted-foreground text-sm capitalize">
                  {current.use_case_category}
                </span>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <CopyButton text={current.prompt_text} label="Copy prompt" />
              <button
                type="button"
                aria-label="Close prompt"
                onClick={() => dialog.current?.close()}
                className="hover:bg-secondary flex size-9 items-center justify-center rounded-chip"
              >
                <IconX aria-hidden className="size-5" />
              </button>
            </div>
          </div>
          {/* pre-wrap keeps the prompt's own line breaks and indentation. */}
          <p className="flex-1 overflow-y-auto p-5 font-mono text-sm break-words whitespace-pre-wrap">
            {current.prompt_text}
          </p>
          <div className="border-border flex items-center justify-between gap-3 border-t p-4">
            <span className="text-muted-foreground text-sm tabular-nums">
              {index + 1} of {prompts.length}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-chip"
                onClick={() => step(-1)}
                disabled={prompts.length < 2}
              >
                <IconArrowLeft aria-hidden />
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                className="rounded-chip"
                onClick={() => step(1)}
                disabled={prompts.length < 2}
              >
                Next
                <IconArrowRight aria-hidden />
              </Button>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}
