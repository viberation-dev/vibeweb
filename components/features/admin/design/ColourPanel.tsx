"use client";

import { Accordion } from "@base-ui/react/accordion";
import { IconChevronDown } from "@tabler/icons-react";

import {
  DESIGN_MODES,
  DESIGN_TOKENS,
  DESIGN_TOKEN_NAMES,
  resolveDesignToken,
  withDesignToken,
} from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";
import { ColourField } from "./ColourField";

/** One row per colour token, one open at a time, both modes side by side. */
export function ColourPanel({ draft, onChange }: DesignPanelProps) {
  return (
    <Accordion.Root defaultValue={[DESIGN_TOKEN_NAMES[0]]} className="space-y-2">
      {DESIGN_TOKEN_NAMES.map((name) => {
        const colours = DESIGN_MODES.map((mode) =>
          resolveDesignToken(draft.tokens, mode, name),
        );

        return (
          <Accordion.Item
            key={name}
            value={name}
            className="border-border bg-secondary/40 data-open:border-primary overflow-hidden rounded-2xl border"
          >
            <Accordion.Header>
              <Accordion.Trigger
                id={`design-${name}-trigger`}
                aria-controls={`design-${name}-panel`}
                className="group hover:bg-secondary focus-visible:ring-ring/50 flex min-h-11 w-full items-center gap-2 rounded-2xl px-3 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-inset"
              >
                <span aria-hidden className="flex shrink-0 -space-x-1.5">
                  {colours.map((colour, index) => (
                    <span
                      key={DESIGN_MODES[index]}
                      className="border-border size-5 rounded-full border"
                      style={{ backgroundColor: colour }}
                    />
                  ))}
                </span>
                <span className="font-heading min-w-0 flex-1 font-semibold">
                  {DESIGN_TOKENS[name].label}
                </span>
                <span className="text-muted-foreground hidden font-mono text-xs uppercase @xl:inline">
                  {colours.join(" / ")}
                </span>
                <IconChevronDown
                  aria-hidden
                  className="text-muted-foreground size-4 shrink-0 transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none"
                />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel
              id={`design-${name}-panel`}
              aria-labelledby={`design-${name}-trigger`}
              className="border-t p-2 @2xl:p-3"
            >
              <div className="grid gap-3 @2xl:grid-cols-2">
                {DESIGN_MODES.map((mode, index) => (
                  <ColourField
                    key={mode}
                    mode={mode}
                    name={name}
                    colour={colours[index]}
                    fallback={resolveDesignToken(draft.defaults, mode, name)}
                    onChange={(colour) =>
                      onChange({
                        ...draft,
                        tokens: withDesignToken(draft.tokens, mode, name, colour),
                      })
                    }
                    onSetDefault={() =>
                      onChange({
                        ...draft,
                        defaults: withDesignToken(draft.defaults, mode, name, colours[index]),
                      })
                    }
                  />
                ))}
              </div>
            </Accordion.Panel>
          </Accordion.Item>
        );
      })}
    </Accordion.Root>
  );
}
