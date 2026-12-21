/*
 * Relative imports so this runs under plain `node --test`, like lib/theme.ts.
 */
import { toKeyFacts } from "./key-facts.ts";
import { ROLE_LEVELS } from "./role-level.ts";
import { toolCategoryLabel } from "./tool-categories.ts";
import { hasFreeTier } from "./tool-facts.ts";
import { platformSummary } from "./tool-platforms.ts";
import type { Tool } from "./queries/tools.ts";

export type CompareRow = { label: string; a: string; b: string };

type ToolFacts = Pick<Tool, "category" | "pricing_tier" | "platform" | "best_for" | "key_facts">;

function fixedFacts(tool: ToolFacts): Map<string, string> {
  const level = ROLE_LEVELS.find((l) => l.value === tool.best_for)?.label;
  const rows: [string, string | undefined][] = [
    ["Category", toolCategoryLabel(tool.category)],
    ["Pricing", tool.pricing_tier ?? undefined],
    ["Free tier", tool.pricing_tier ? (hasFreeTier(tool.pricing_tier) ? "Yes" : "No") : undefined],
    ["Platform", platformSummary(tool.platform) || undefined],
    ["Best for", level],
  ];
  return new Map(rows.filter((r): r is [string, string] => Boolean(r[1])));
}

/** The most tools the directory's compare dock puts side by side. */
export const COMPARE_MAX = 4;

export type MatrixRow = { label: string; values: string[] };

const FIXED_LABELS = ["Category", "Pricing", "Free tier", "Platform", "Best for"];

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
      ? [{ label, values: values.map((v) => v ?? "Not stated") }]
      : [];
  };

  return [
    ...FIXED_LABELS.flatMap((label) => row(label, fixed)),
    ...factLabels.flatMap((label) => row(label, facts)),
  ];
}

/** Two tools as `a` and `b`, for the curated comparison page. */
export function compareRows(a: ToolFacts, b: ToolFacts): CompareRow[] {
  return compareMatrix([a, b]).map(({ label, values: [left, right] }) => ({
    label,
    a: left,
    b: right,
  }));
}

export type MatrixGroup = { id: string; title: string; rows: MatrixRow[] };

const OVERVIEW_LABELS = ["Category", "Platform", "Best for"];
const PRICING_LABELS = ["Pricing", "Free tier", "Open source"];
/** An editorial fact about money: "Free plan", "Paid plans from", "Trial". */
const PRICE_WORDS = /pric|plan|free|cost|credit|trial|seat|\$/i;

/**
 * The comparison workbench's row groups (2026-12 redesign): what the tool
 * is, what it costs, then every other editorial fact. A group with no rows
 * is dropped.
 */
export function groupRows(rows: MatrixRow[]): MatrixGroup[] {
  const take = (test: (label: string) => boolean) =>
    rows.filter((r) => test(r.label));
  const overview = take((l) => OVERVIEW_LABELS.includes(l));
  const pricing = take(
    (l) => PRICING_LABELS.includes(l) || (!OVERVIEW_LABELS.includes(l) && PRICE_WORDS.test(l)),
  );
  const details = rows.filter((r) => !overview.includes(r) && !pricing.includes(r));
  return [
    { id: "overview", title: "Overview", rows: overview },
    { id: "pricing", title: "Pricing & licensing", rows: pricing },
    { id: "details", title: "Details", rows: details },
  ].filter((g) => g.rows.length > 0);
}
