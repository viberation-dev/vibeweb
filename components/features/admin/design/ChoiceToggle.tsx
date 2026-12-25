"use client";

import {
  DESIGN_CHOICES,
  resolveDesignChoice,
  withDesignChoice,
  type DesignChoiceName,
} from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";

type Props = DesignPanelProps & {
  name: DesignChoiceName;
  /** The option ids the two states stand for. */
  on: string;
  off: string;
};

/** A two-option design choice as a switch. */
export function ChoiceToggle({ name, on, off, draft, onChange }: Props) {
  const current = resolveDesignChoice(draft.tokens, name);

  return (
    <label className="bg-secondary/40 hover:border-primary flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-colors">
      <span>
        <span className="block text-sm font-medium">{DESIGN_CHOICES[name].label}</span>
        <span className="text-muted-foreground block text-xs">{current.hint}</span>
      </span>
      <input
        // Outside the form, as the font menus are: React's reset after a
        // save would put it back to its first state.
        form=""
        type="checkbox"
        checked={current.id === on}
        onChange={(event) =>
          onChange({
            ...draft,
            tokens: withDesignChoice(draft.tokens, name, event.target.checked ? on : off),
          })
        }
        className="accent-primary size-4 shrink-0"
      />
    </label>
  );
}
