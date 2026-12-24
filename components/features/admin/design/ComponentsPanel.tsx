"use client";

import { IconArrowUpRight, IconSearch } from "@tabler/icons-react";
import type { CSSProperties } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { designPreviewVars } from "@/lib/design-tokens";

import type { DesignPanelProps } from "./categories";
import { ChoiceToggle } from "./ChoiceToggle";

/** Two-option choices, each a switch between its options. */
const TOGGLES = [
  { name: "card-bookmark", on: "shown", off: "hidden" },
  { name: "card-tags", on: "shown", off: "hidden" },
  { name: "visit-button", on: "lime", off: "quiet" },
] as const;

/** The site's own parts, in the unsaved design. Shown, not edited. */
const KIT = [
  {
    use: "Buttons",
    sample: (
      <>
        <Button size="sm">Primary</Button>
        <Button size="sm" variant="secondary">
          Secondary
        </Button>
        <Button size="sm" variant="outline">
          Outline
        </Button>
        <Button size="sm" variant="outbound-soft" className="rounded-chip px-3">
          Visit
          <IconArrowUpRight aria-hidden />
        </Button>
      </>
    ),
  },
  {
    use: "Chips",
    sample: (
      <>
        <Badge>Selected</Badge>
        <Badge variant="secondary">Tag</Badge>
        <Badge variant="outline">Outline</Badge>
        <Badge variant="highlight">Staff pick</Badge>
      </>
    ),
  },
  {
    use: "Search",
    sample: (
      <span className="relative block w-56 max-w-full">
        <IconSearch
          aria-hidden
          className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <Input form="" aria-label="Sample search" placeholder="Search tools" className="pl-9" />
      </span>
    ),
  },
] as const;

export function ComponentsPanel({ draft, onChange }: DesignPanelProps) {
  return (
    <div className="space-y-6">
      <div role="group" aria-label="Directory cards" className="space-y-2">
        <h3 className="text-sm font-semibold">Directory cards</h3>
        <div className="grid gap-2 @2xl:grid-cols-3">
          {TOGGLES.map((toggle) => (
            <ChoiceToggle key={toggle.name} {...toggle} draft={draft} onChange={onChange} />
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Component kit</h3>
        <dl
          style={
            { ...designPreviewVars(draft.tokens, "light"), colorScheme: "light" } as CSSProperties
          }
          className="bg-background text-foreground border-border divide-border divide-y rounded-xl border px-4 font-sans"
        >
          {KIT.map(({ use, sample }) => (
            <div key={use} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <dt className="text-muted-foreground w-20 text-xs">{use}</dt>
              {/* Samples, so nothing in here takes a click or the keyboard. */}
              <dd inert className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                {sample}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
