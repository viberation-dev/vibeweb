"use client";

import type { DesignPanelProps } from "./categories";
import { ChoiceButtons } from "./ChoiceButtons";

/** The two radii, each option showing the corner it sets. */
const CHOICES = [
  { name: "surface-radius", property: "--radius", scale: 1.8 },
  { name: "control-radius", property: "--control-radius", scale: 1 },
] as const;

export function RadiusPanel(props: DesignPanelProps) {
  return (
    <div className="space-y-6">
      {CHOICES.map(({ name, property, scale }) => (
        <ChoiceButtons
          key={name}
          name={name}
          {...props}
          sample={(css) => (
            <span
              aria-hidden
              className="border-primary bg-card h-10 w-14 border-t-2 border-l-2"
              style={{ borderTopLeftRadius: `calc(${css[property]} * ${scale})` }}
            />
          )}
        />
      ))}
    </div>
  );
}
