"use client";

import { BrandMark } from "@/components/features/nav/Logo";
import { Input } from "@/components/ui/input";
import {
  DESIGN_TEXTS,
  DESIGN_TEXT_NAMES,
  resolveDesignText,
  withDesignText,
  type DesignTextName,
} from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";
import { ChoiceButtons } from "./ChoiceButtons";
import { ChoiceToggle } from "./ChoiceToggle";
import { PictureSlots } from "./PictureSlots";

/** Where each text shows up, so nobody expects it to rewrite the articles. */
const USED_IN: Record<DesignTextName, string> = {
  "brand-name": "Logo, footer, page titles and search results",
  tagline: "Footer, under the logo",
};

export function IdentityPanel(props: DesignPanelProps) {
  const { draft, onChange } = props;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 @2xl:grid-cols-2">
        {DESIGN_TEXT_NAMES.map((name) => {
          const value = resolveDesignText(draft.tokens, name);
          const empty = !value.trim();

          return (
            <div key={name} className="space-y-1.5">
              <label htmlFor={`design-${name}`} className="text-sm font-semibold">
                {DESIGN_TEXTS[name].label}
              </label>
              <Input
                // Outside the form, as the font menus are.
                form=""
                id={`design-${name}`}
                value={value}
                maxLength={DESIGN_TEXTS[name].max}
                aria-invalid={empty}
                aria-describedby={`design-${name}-hint`}
                autoComplete="off"
                onChange={(event) =>
                  onChange({
                    ...draft,
                    tokens: withDesignText(draft.tokens, name, event.target.value),
                  })
                }
              />
              <p id={`design-${name}-hint`} className="text-muted-foreground text-xs">
                {empty ? "This cannot be empty." : USED_IN[name]}
              </p>
            </div>
          );
        })}
      </div>

      <ChoiceButtons
        name="brand-mark"
        {...props}
        sample={(_, id) => (
          <span aria-hidden className="text-foreground flex h-8 items-center">
            <BrandMark mark={id} size={id === "original" ? 24 : 32} />
          </span>
        )}
      />

      <PictureSlots {...props} />

      <ChoiceToggle name="lime-accent" on="lime" off="tint" {...props} />
    </div>
  );
}
