"use client";

import { DESIGN_CHOICES, resolveDesignChoice, withDesignChoice } from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";

/** The two radii, each a row of buttons showing the corner it sets. */
const CHOICES = [
  { name: "surface-radius", property: "--radius", scale: 1.8 },
  { name: "control-radius", property: "--control-radius", scale: 1 },
] as const;

export function RadiusPanel({ draft, onChange }: DesignPanelProps) {
  return (
    <div className="space-y-6">
      {CHOICES.map(({ name, property, scale }) => {
        const current = resolveDesignChoice(draft.tokens, name).id;
        const { label, options } = DESIGN_CHOICES[name];

        return (
          <div key={name} role="group" aria-label={label} className="space-y-2">
            <h3 className="text-sm font-semibold">{label}</h3>
            <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-4">
              {options.map((option, index) => {
                const css: Record<string, string> = option.css;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={option.id === current}
                    onClick={() =>
                      onChange({
                        ...draft,
                        tokens: withDesignChoice(draft.tokens, name, option.id),
                      })
                    }
                    className="bg-secondary/40 hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:ring-primary focus-visible:ring-ring/50 flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors outline-none focus-visible:ring-3 aria-pressed:ring-1"
                  >
                    <span
                      aria-hidden
                      className="border-primary bg-card h-10 w-14 border-t-2 border-l-2"
                      style={{ borderTopLeftRadius: `calc(${css[property]} * ${scale})` }}
                    />
                    <span>
                      <span className="block text-sm font-medium">
                        {option.label}
                        {index === 0 ? (
                          <span className="text-muted-foreground font-normal"> (default)</span>
                        ) : null}
                      </span>
                      <span className="text-muted-foreground block text-xs">{option.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
