import { cn } from "@/lib/utils";

/**
 * A tool's pricing tier as a small tinted label under its name on a card
 * (2026-12 listing redesign): green when you can use it without paying,
 * blue for freemium, neutral for paid.
 */
export function PricingBadge({ tier }: { tier: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[0.6875rem] font-medium whitespace-nowrap",
        tier === "Free" || tier === "Open source"
          ? "bg-success/15 text-success"
          : tier === "Freemium"
            ? "bg-primary/10 text-primary"
            : "bg-muted text-muted-foreground",
      )}
    >
      {tier}
    </span>
  );
}
