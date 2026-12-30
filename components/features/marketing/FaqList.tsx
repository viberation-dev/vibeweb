"use client";

import { IconChevronDown } from "@tabler/icons-react";
import type { ReactNode } from "react";

/**
 * The homepage FAQ. Native <details> with a shared name, so opening one
 * closes the last. The click guard is the part the platform lacks: the open
 * question stays open, so there is always one answer showing.
 */
export function FaqList({
  items,
}: {
  items: readonly { q: string; a: ReactNode }[];
}) {
  return (
    <div className="bg-card border-border divide-border divide-y overflow-hidden rounded-2xl border">
      {items.map((faq, i) => (
        <details
          key={faq.q}
          name="faq"
          open={i === 0}
          className="group open:bg-primary/8 transition-colors"
        >
          <summary
            // Enter and Space arrive here as clicks too.
            onClick={(event) => {
              if (event.currentTarget.closest("details")?.open) {
                event.preventDefault();
              }
            }}
            className="font-heading group-open:text-primary-ink hover:text-primary-ink focus-visible:outline-ring flex cursor-pointer list-none items-center justify-between gap-3 px-card-sm py-4 font-semibold transition-colors group-open:cursor-default focus-visible:outline-2 focus-visible:-outline-offset-2 md:px-card [&::-webkit-details-marker]:hidden"
          >
            {faq.q}
            <IconChevronDown
              aria-hidden
              className="text-muted-foreground group-open:text-primary-ink size-5 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <p className="text-muted-foreground px-card-sm pb-4 text-sm leading-relaxed md:px-card">
            {faq.a}
          </p>
        </details>
      ))}
    </div>
  );
}
