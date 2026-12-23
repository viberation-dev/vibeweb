const format = new Intl.RelativeTimeFormat("en-GB", { numeric: "always", style: "narrow" });

const UNITS = [
  ["year", 365 * 86_400],
  ["month", 30 * 86_400],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
] as const;

/** "10 min ago", "2 hr ago", "1 day ago". Counts elapsed time, so never "yesterday". Under a minute, or in the future: "just now". */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const seconds = (now.getTime() - new Date(iso).getTime()) / 1000;
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return format.format(-Math.floor(seconds / size), unit);
  }
  return "just now";
}
