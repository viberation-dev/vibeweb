"use client";

import Image from "next/image";

import shareImage from "@/app/opengraph-image.png";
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

      <ChoiceToggle name="lime-accent" on="lime" off="tint" {...props} />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Social share image</h3>
        <div className="bg-secondary/40 flex flex-wrap items-center gap-4 rounded-xl border p-3">
          <Image
            src={shareImage}
            alt="The image shown when a page is shared"
            unoptimized
            className="h-auto w-48 rounded-lg border"
          />
          <p className="text-muted-foreground min-w-40 flex-1 text-xs">
            1200 × 630. A fixed picture, so a new name, mark or color does not change it.
          </p>
        </div>
      </div>
    </div>
  );
}
