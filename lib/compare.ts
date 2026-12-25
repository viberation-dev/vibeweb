/*
 * Relative imports so this runs under plain `node --test`, like lib/theme.ts.
 */
import { toKeyFacts } from "./key-facts.ts";
import { ROLE_LEVELS } from "./role-level.ts";
import { toolCategoryLabel } from "./tool-categories.ts";
import { hasFreeTier, isOpenSource } from "./tool-facts.ts";
import { platformSummary } from "./tool-platforms.ts";
import type { Tool } from "./queries/tools.ts";

type ToolFacts = Pick<
  Tool,
  "category" | "pricing_tier" | "platform" | "best_for" | "key_facts"
> & {
  /** Needed for the "Open source" row; leave it out and the row is too. */
  tag_slugs?: string[];
  /** Live and already formatted ("105.6K"); null when there is no count. */
  stars?: string | null;
};

function fixedFacts(tool: ToolFacts): Map<string, string> {
  const level = ROLE_LEVELS.find((l) => l.value === tool.best_for)?.label;
  const rows: [string, string | undefined][] = [
    ["Category", toolCategoryLabel(tool.category)],
    ["Pricing", tool.pricing_tier ?? undefined],
    ["Free tier", tool.pricing_tier ? (hasFreeTier(tool.pricing_tier) ? "Yes" : "No") : undefined],
    ["Platform", platformSummary(tool.platform) || undefined],
    ["Best for", level],
    [
      "Open source",
      tool.tag_slugs && (isOpenSource(tool.pricing_tier, tool.tag_slugs) ? "Yes" : "No"),
    ],
    [GITHUB_STARS, tool.stars ?? undefined],
  ];
  return new Map(rows.filter((r): r is [string, string] => Boolean(r[1])));
}

/** The most tools the directory's compare dock puts side by side. */
export const COMPARE_MAX = 4;

/** What a tool with no value for a row says, rather than a guess. */
export const NOT_STATED = "Not stated";

export const GITHUB_STARS = "GitHub stars";

export type MatrixRow = { label: string; values: string[] };

const FIXED_LABELS = [
  "Category", "Pricing", "Free tier", "Platform", "Best for", "Open source", GITHUB_STARS,
];

/**
 * The side-by-side table for any number of tools: a curated "A vs B" page
 * (VIB-184) and the directory's compare dock, up to four.
 *
 * Fixed rows first, then every editorial key fact any tool has, in the
 * order it first appears. A tool with no value says "Not stated" rather
 * than guessing, the same rule as the tool page. A fact that repeats a fixed
 * row's label is dropped (VIB-143), and a row no tool states is not shown.
 */
export function compareMatrix(tools: ToolFacts[]): MatrixRow[] {
  const fixed = tools.map(fixedFacts);
  const facts = tools.map(
    (t) => new Map(toKeyFacts(t.key_facts).map((f) => [f.label, f.value])),
  );
  const factLabels = [...new Set(facts.flatMap((m) => [...m.keys()]))].filter(
    (label) => !FIXED_LABELS.includes(label),
  );

  const row = (label: string, maps: Map<string, string>[]): MatrixRow[] => {
    const values = maps.map((m) => m.get(label));
    return values.some(Boolean)
      ? [{ label, values: values.map((v) => v ?? NOT_STATED) }]
      : [];
  };

  return [
    ...FIXED_LABELS.flatMap((label) => row(label, fixed)),
    ...factLabels.flatMap((label) => row(label, facts)),
  ];
}

/** One Markdown table row. A `|` or line break in a value would add columns or rows. */
export function markdownRow(cells: string[]): string {
  const safe = cells.map((c) => c.replace(/\s+/g, " ").replace(/[\\|]/g, "\\$&"));
  return `| ${safe.join(" | ")} |`;
}

/**
 * The hidden rows in a comparison link, one `hide` each. Links shared before
 * 2026-12-24 hold them all in one, split by `|`, which a label may contain.
 */
export function hiddenLabels(params: string[], labels: string[]): Set<string> {
  return new Set(
    params
      .flatMap((p) => (labels.includes(p) ? [p] : p.split("|")))
      .filter(Boolean),
  );
}

export type MatrixGroup = { id: string; title: string; rows: MatrixRow[] };

/**
 * The comparison's row groups and the order rows take inside them (2026-12
 * refined design). Key facts are free-form labels, so these are the common
 * ones; anything unlisted lands in Capabilities, or in Pricing when it reads
 * like money.
 */
const GROUPS = [
  {
    id: "pricing",
    title: "Pricing & licensing",
    labels: [
      "Pricing", "Free tier", "Free plan", "Free trial", "Trial", "Paid plans from",
      "Paid plans", "Price", "Cost", "Costs", "Your own API key",
    ],
  },
  {
    id: "capabilities",
    title: "Capabilities & output",
    labels: [
      "Category", "What it is", "What it does", "Builds", "Makes", "Models",
      "Code it writes", "Own your code", "Exports", "Backend", "Databases",
      "Hosting", "Hosts", "Custom domains",
    ],
  },
  {
    id: "dx",
    title: "Developer experience",
    labels: [
      "Platform", "Runs on", "Install", "Needs", "Setup", "Do you need to code?",
      "Works in", "Works with", "Built on", "Local models", "Add it with",
      "Sign-in", "Deploy from", "Frameworks",
    ],
  },
  {
    id: "fit",
    title: "Background & fit",
    labels: [
      "Open source", GITHUB_STARS, "Weights", "Made by", "Best for", "Good for", "Use it when",
      "Where your data goes", "Status", "Watch out", "Worth knowing",
    ],
  },
];
/** An unlisted fact about money, such as "Seat price". */
const PRICE_WORDS = /pric|plan|free|cost|credit|trial|seat|\$/i;

function groupOf(label: string): string {
  const listed = GROUPS.find((g) => g.labels.includes(label));
  return listed?.id ?? (PRICE_WORDS.test(label) ? "pricing" : "capabilities");
}

/** Rows sorted into the groups above. A group with no rows is dropped. */
export function groupRows(rows: MatrixRow[]): MatrixGroup[] {
  return GROUPS.map(({ id, title, labels }) => {
    // Unlisted rows follow the listed ones, in the order they came.
    const rank = (r: MatrixRow) =>
      labels.includes(r.label) ? labels.indexOf(r.label) : labels.length;
    return {
      id,
      title,
      rows: rows
        .filter((r) => groupOf(r.label) === id)
        .sort((a, b) => rank(a) - rank(b)),
    };
  }).filter((g) => g.rows.length > 0);
}
