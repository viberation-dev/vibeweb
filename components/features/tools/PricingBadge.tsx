import { cn } from "@/lib/utils";

/**
 * A tool's pricing tier as a small tinted label under its name on a card
 * (2026-12 listing redesign): green when you can use it without paying,
 * blue for freemium, neutral for paid.
 *
 * Text is mixed 15% towards the foreground: the plain colour on its own tint
 * falls under 4.5:1 in dark mode.
 */
export function PricingBadge({ tier }: { tier: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[0.6875rem] font-medium whitespace-nowrap",
        tier === "Free" || tier === "Open source"
          ? "bg-success/15 text-[color-mix(in_oklab,var(--success)_85%,var(--foreground))]"
          : tier === "Freemium"
            ? "bg-primary/10 text-[color-mix(in_oklab,var(--primary)_85%,var(--foreground))]"
            : "bg-muted text-muted-foreground",
      )}
    >
      {tier}
    </span>
  );
}
