/** The article page's small round control: save, copy, share, chapters. */
export const pillClass =
  "border-border bg-card hover:border-primary focus-visible:ring-ring inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border px-3 py-1.5 text-xs leading-4 font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:outline-none";

/** The same, as one of a set you pick from. */
export function choiceClass(active: boolean): string {
  return `focus-visible:ring-ring cursor-pointer rounded-full border px-3 py-1 text-xs leading-4 font-medium transition-colors focus-visible:ring-3 focus-visible:outline-none ${
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground"
  }`;
}
