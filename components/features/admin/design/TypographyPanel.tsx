"use client";

import type { CSSProperties } from "react";

import {
  DESIGN_CHOICES,
  resolveDesignChoice,
  withDesignChoice,
} from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

import type { DesignPanelProps } from "./categories";

const FONTS = ["heading-font", "body-font", "mono-font"] as const;

/** The sizes the site is set in, each at its real size. Shown, not edited. */
const SCALE = [
  { use: "Page title", size: "30px", className: "font-heading text-3xl font-bold tracking-tight" },
  { use: "Section heading", size: "20px", className: "font-heading text-xl font-semibold" },
  { use: "Card title", size: "18px", className: "font-heading text-lg font-semibold" },
  { use: "Body", size: "14px", className: "text-sm" },
  { use: "Label", size: "12px", className: "text-xs font-medium" },
  { use: "Code", size: "14px", className: "font-mono text-sm" },
] as const;

export function TypographyPanel({ draft, onChange }: DesignPanelProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 @2xl:grid-cols-3">
        {FONTS.map((name) => {
          const { label, options } = DESIGN_CHOICES[name];
          const current = resolveDesignChoice(draft.tokens, name);

          return (
            <div key={name} className="space-y-1.5">
              <label htmlFor={`design-${name}`} className="text-sm font-semibold">
                {label}
              </label>
              <select
                // Kept out of the form around it: React resets that form after a
                // save, which would put this menu back on its first option. The
                // value is sent by the workspace's hidden fields.
                form=""
                id={`design-${name}`}
                value={current.id}
                aria-describedby={`design-${name}-hint`}
                onChange={(event) =>
                  onChange({
                    ...draft,
                    tokens: withDesignChoice(draft.tokens, name, event.target.value),
                  })
                }
                className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-10 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3"
              >
                {options.map((option, index) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                    {index === 0 ? " (default)" : ""}
                  </option>
                ))}
              </select>
              <p id={`design-${name}-hint`} className="text-muted-foreground text-xs">
                {current.hint}
              </p>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Type scale</h3>
        <dl
          // Fonts only: the colours and radii around the samples stay the page's own.
          style={fontVars(draft.tokens)}
          className="bg-secondary/40 divide-y rounded-xl border px-4 font-sans"
        >
          {SCALE.map(({ use, size, className }) => (
            <div key={use} className="flex items-center justify-between gap-4 py-3">
              <dt className={cn("min-w-0 truncate", className)}>{use}</dt>
              <dd className="text-muted-foreground shrink-0 text-xs tabular-nums">{size}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function fontVars(tokens: DesignPanelProps["draft"]["tokens"]): CSSProperties {
  return Object.assign({}, ...FONTS.map((name) => resolveDesignChoice(tokens, name).css));
}
