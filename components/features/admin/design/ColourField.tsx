"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DESIGN_MODE_LABELS,
  DESIGN_PRESETS,
  DESIGN_TOKENS,
  HEX_COLOUR,
  STOCK,
  colourAlpha,
  normaliseColour,
  withAlpha,
  type DesignMode,
  type DesignTokenName,
} from "@/lib/design-tokens";

/**
 * The hex box. Keeps what is being typed until it is a whole colour, so a
 * half-entered value never reaches the draft.
 */
function HexInput({
  id,
  label,
  colour,
  onChange,
}: {
  id: string;
  label: string;
  colour: string;
  onChange: (colour: string) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);

  return (
    <Input
      id={id}
      aria-label={label}
      value={typed ?? colour}
      spellCheck={false}
      autoComplete="off"
      maxLength={9}
      aria-invalid={typed !== null && !HEX_COLOUR.test(typed)}
      className="bg-secondary h-9 flex-1 font-mono uppercase"
      onChange={(event) => {
        const text = event.target.value.trim();
        const value = text.startsWith("#") ? text : `#${text}`;
        setTyped(value);
        if (HEX_COLOUR.test(value)) onChange(normaliseColour(value));
      }}
      onBlur={() => setTyped(null)}
    />
  );
}

type Props = {
  mode: DesignMode;
  name: DesignTokenName;
  colour: string;
  /** What Restore default returns to: the staff default, or stock without one. */
  fallback: string;
  onChange: (colour: string) => void;
  onSetDefault: () => void;
};

/**
 * One token in one mode (VIB-247): a hex box, the native picker, an opacity
 * slider and the brand swatches, all editing one value.
 */
export function ColourField({ mode, name, colour, fallback, onChange, onSetDefault }: Props) {
  const stock = STOCK[mode][name];
  const alpha = colourAlpha(colour);
  const percent = Math.round(alpha * 100);
  const title = `${DESIGN_MODE_LABELS[mode]} ${DESIGN_TOKENS[name].label}`;

  return (
    <div role="group" aria-label={title} className="bg-card min-w-0 space-y-3 rounded-xl border p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium">{DESIGN_MODE_LABELS[mode]} mode</span>
        <span className="text-muted-foreground font-mono uppercase">
          <span className="font-sans normal-case">Default</span> {fallback}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="border-border size-9 shrink-0 rounded-xl border"
          style={{ backgroundColor: colour }}
        />
        <HexInput
          id={`design-${mode}-${name}-hex`}
          label={`${title}, hex`}
          colour={colour}
          onChange={onChange}
        />
        <input
          type="color"
          aria-label={`${title}, colour picker`}
          value={colour.slice(0, 7)}
          onChange={(event) => onChange(withAlpha(event.target.value, alpha))}
          className="border-input bg-card focus-visible:ring-ring/50 size-9 shrink-0 cursor-pointer rounded-xl border p-1 outline-none focus-visible:ring-3"
        />
      </div>

      <label className="flex items-center gap-2 text-xs">
        <span className="text-muted-foreground">Opacity</span>
        <input
          type="range"
          min={0}
          max={100}
          value={percent}
          onChange={(event) => onChange(withAlpha(colour, Number(event.target.value) / 100))}
          className="accent-primary min-w-0 flex-1"
        />
        <span className="w-9 text-right font-mono">{percent}%</span>
      </label>

      <div className="flex flex-wrap gap-1.5">
        {DESIGN_PRESETS.map((preset) => (
          <button
            key={preset.colour}
            type="button"
            title={`${preset.label} ${preset.colour}`}
            aria-label={`${title}: use ${preset.label} ${preset.colour}`}
            aria-pressed={colour === preset.colour}
            onClick={() => onChange(preset.colour)}
            className="border-border ring-offset-card focus-visible:ring-ring/50 aria-pressed:ring-primary size-6 rounded-full border outline-none focus-visible:ring-3 aria-pressed:ring-2 aria-pressed:ring-offset-2"
            style={{ backgroundColor: preset.colour }}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t pt-2">
        <Button
          type="button"
          variant="link"
          size="xs"
          className="px-0"
          disabled={colour === fallback}
          onClick={() => onChange(fallback)}
        >
          Restore default
        </Button>
        {/* Only when staff have moved the default away from what the site ships. */}
        {fallback === stock ? null : (
          <Button
            type="button"
            variant="link"
            size="xs"
            className="px-0"
            disabled={colour === stock}
            title={`Original ${stock}`}
            onClick={() => onChange(stock)}
          >
            Restore original
          </Button>
        )}
        <Button
          type="button"
          variant="link"
          size="xs"
          className="text-muted-foreground px-0"
          disabled={colour === fallback}
          onClick={onSetDefault}
        >
          Set as default
        </Button>
      </div>
    </div>
  );
}
