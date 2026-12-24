"use client";

import { resolveDesignChoice } from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";
import { ChoiceButtons } from "./ChoiceButtons";

/** The spacing cards are built from, as globals.css derives it. Shown, not edited. */
const SCALE = [
  { use: "Small gap", property: "--card-gap", ratio: 3 / 4 },
  { use: "Gap", property: "--card-gap", ratio: 1 },
  { use: "Large gap", property: "--card-gap", ratio: 5 / 4 },
  { use: "Small card padding", property: "--card-pad", ratio: 2 / 3 },
  { use: "Card padding", property: "--card-pad", ratio: 1 },
  { use: "Panel padding", property: "--card-pad", ratio: 4 / 3 },
] as const;

export function SpacingPanel(props: DesignPanelProps) {
  const css: Record<string, string> = resolveDesignChoice(props.draft.tokens, "density").css;

  return (
    <div className="space-y-6">
      <ChoiceButtons
        name="density"
        {...props}
        sample={(option) => (
          <span
            aria-hidden
            className="border-primary bg-card flex h-14 w-20 flex-col rounded-md border-2"
            // Scaled down, so the roomiest option still fits the drawing.
            style={{
              padding: `calc(${option["--card-pad"]} / 2.5)`,
              gap: `calc(${option["--card-gap"]} / 2.5)`,
            }}
          >
            <span className="bg-primary/30 min-h-1 flex-1 rounded-xs" />
            <span className="bg-primary/30 min-h-1 flex-1 rounded-xs" />
          </span>
        )}
      />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Spacing scale</h3>
        <dl className="bg-secondary/40 divide-y rounded-xl border px-4">
          {SCALE.map(({ use, property, ratio }) => {
            const px = parseFloat(css[property]) * 16 * ratio;
            return (
              <div key={use} className="flex items-center gap-4 py-2.5 text-sm">
                <dt className="min-w-0 flex-1 truncate">{use}</dt>
                <dd className="flex w-24 shrink-0 items-center justify-end gap-3">
                  <span aria-hidden className="bg-primary h-2 rounded-xs" style={{ width: px }} />
                  <span className="text-muted-foreground w-10 text-right text-xs tabular-nums">
                    {+px.toFixed(1)}px
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </div>
  );
}
