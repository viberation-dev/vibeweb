"use client";

import {
  IconAlertTriangle,
  IconArrowUpRight,
  IconBookmark,
  IconShieldCheck,
  IconSparkles,
} from "@tabler/icons-react";
import { useState, type CSSProperties } from "react";

import { BrandProvider, BrandTagline } from "@/components/features/nav/Brand";
import { Logo } from "@/components/features/nav/Logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DESIGN_MODES,
  DESIGN_MODE_LABELS,
  designContrastProblem,
  designPreviewVars,
  resolveBrand,
  type DesignMode,
  type DesignState,
} from "@/lib/design-tokens";

/**
 * A directory card in the unsaved design, in either mode.
 *
 * The draft's custom properties are set on the canvas, so everything inside
 * uses the same classes as the real site and nothing here names a colour.
 */
export function DesignPreview({ draft }: { draft: DesignState }) {
  const [mode, setMode] = useState<DesignMode>("light");
  const problem = designContrastProblem(draft.tokens);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight">Live preview</h2>
          <p className="text-muted-foreground text-sm">Directory card with your changes</p>
        </div>
        <div role="group" aria-label="Preview mode" className="bg-secondary flex rounded-chip border p-0.5">
          {DESIGN_MODES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className="text-muted-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:ring-ring/50 rounded-chip px-2.5 py-1 text-xs font-medium outline-none focus-visible:ring-3"
            >
              {DESIGN_MODE_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      <div
        data-preview={mode}
        style={
          { ...designPreviewVars(draft.tokens, mode), colorScheme: mode } as CSSProperties
        }
        className="bg-background text-foreground border-border space-y-3 font-sans rounded-2xl border p-3"
      >
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="min-w-0">
            <BrandProvider brand={resolveBrand(draft.tokens)}>
              <Logo size={16} className="text-secondary-foreground" />
              <p className="text-muted-foreground mt-1 truncate text-xs">
                <BrandTagline />
              </p>
            </BrandProvider>
          </div>
          <Badge variant="highlight">New</Badge>
        </div>

        <div className="bg-card text-card-foreground border-border flex flex-col gap-gutter rounded-2xl border p-card">
          <div className="flex items-start gap-3">
            <span className="bg-secondary border-border text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
              <IconSparkles aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-secondary-foreground font-semibold">Claude Code</p>
              <p className="text-muted-foreground text-xs">Coding agent · Paid</p>
            </div>
            <IconBookmark
              aria-hidden
              className="text-muted-foreground size-5 shrink-0 [display:var(--card-bookmark)]"
            />
          </div>
          <p className="text-sm">
            Agentic coding tool that edits files, runs tests and opens PRs from your terminal.
          </p>
          <code className="bg-secondary block truncate rounded-lg px-3 py-2 font-mono text-xs">
            npm i -g @anthropic-ai/claude-code
          </code>
          <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <span className="gap-1.5 [display:var(--card-tags)]">
              <Badge variant="highlight">Staff pick</Badge>
              <Badge variant="secondary">CLI</Badge>
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <span className={buttonVariants({ size: "xs", className: "rounded-chip" })}>
                Details
              </span>
              {/* As on a directory card (ToolsDirectory). */}
              <span
                className={buttonVariants({
                  variant: "outbound-soft",
                  size: "xs",
                  className: "rounded-chip",
                })}
              >
                Visit
                <IconArrowUpRight aria-hidden />
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* The same check the save runs, so a refusal is never a surprise. */}
      <div role="status" className="bg-secondary space-y-1 rounded-2xl border px-3 py-2 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Contrast guard</span>
          {problem ? (
            <span className="text-destructive inline-flex items-center gap-1 font-medium">
              <IconAlertTriangle aria-hidden className="size-3.5" />
              Too low to save
            </span>
          ) : (
            <span className="text-success inline-flex items-center gap-1 font-medium">
              <IconShieldCheck aria-hidden className="size-3.5" />
              WCAG AA pass
            </span>
          )}
        </div>
        {problem ? <p className="break-words">{problem}</p> : null}
      </div>
    </>
  );
}
