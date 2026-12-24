import { IconCircleCheck } from "@tabler/icons-react";

import { InlineCode } from "@/components/features/resource/InlineCode";
import { cn } from "@/lib/utils";
import type { BlockOf } from "@/lib/validation/blocks";

/** Short points side by side; one of them can be tinted as the one that matters. */
export function CardsBlock({ cards }: BlockOf<"cards">) {
  return (
    <ul
      className={cn(
        "grid grid-cols-1 items-stretch gap-gutter-sm",
        cards.length % 3 === 0 ? "md:grid-cols-3" : "md:grid-cols-2",
      )}
    >
      {cards.map((card) => (
        <li
          key={card.title}
          className={cn(
            "flex h-full flex-col gap-2 rounded-xl border p-card-sm",
            card.highlight ? "border-primary/30 bg-primary/5 dark:bg-primary/10" : "bg-card",
          )}
        >
          {card.eyebrow ? (
            <span className="text-primary font-mono text-[11px] leading-4">{card.eyebrow}</span>
          ) : null}
          <h3 className="font-heading text-base leading-[22px] font-semibold">
            <InlineCode text={card.title} plain />
          </h3>
          <p className={cn("article-small text-pretty", !card.highlight && "text-muted-foreground")}>
            <InlineCode text={card.body} />
          </p>
        </li>
      ))}
    </ul>
  );
}

export function ListBlock({ items }: BlockOf<"list">) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.body} className="reading-type flex items-start gap-2">
          <IconCircleCheck aria-hidden className="text-primary mt-0.5 size-[18px] shrink-0" />
          <span>
            <InlineCode text={item.body} />
          </span>
        </li>
      ))}
    </ul>
  );
}
