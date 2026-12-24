"use client";

import type { ReactNode } from "react";

import {
  DESIGN_CHOICES,
  resolveDesignChoice,
  withDesignChoice,
  type DesignChoiceName,
} from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";

type Props = DesignPanelProps & {
  name: DesignChoiceName;
  /** A small drawing of what an option does, from the CSS it sets or its id. */
  sample: (css: Record<string, string>, id: string) => ReactNode;
};

/** One design choice as a row of buttons, the option in force pressed. */
export function ChoiceButtons({ name, draft, onChange, sample }: Props) {
  const current = resolveDesignChoice(draft.tokens, name).id;
  const { label, options } = DESIGN_CHOICES[name];

  return (
    <div role="group" aria-label={label} className="space-y-2">
      <h3 className="text-sm font-semibold">{label}</h3>
      <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-4">
        {options.map((option, index) => (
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
            {sample(option.css, option.id)}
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
        ))}
      </div>
    </div>
  );
}
