"use client";

import {
  IconAdjustmentsHorizontal,
  IconArrowUpRight,
  IconArrowsExchange,
  IconCategory,
  IconCheck,
  IconCode,
  IconCopy,
  IconCurrencyDollar,
  IconDevices,
  IconEye,
  IconEyeOff,
  IconGift,
  IconLayoutGrid,
  IconLockOpen,
  IconPig,
  IconPin,
  IconPoint,
  IconRefresh,
  IconSearch,
  IconShare,
  IconTable,
  IconUser,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import type { MatrixGroup, MatrixRow } from "@/lib/compare";
import { COMPARE_MAX } from "@/lib/compare";
import { cn } from "@/lib/utils";

export type WorkbenchTool = {
  slug: string;
  name: string;
  tagline: string | null;
  icon: ReactNode;
  /** The tool's bookmark button, rendered on the server. */
  save: ReactNode;
  /** /go/[slug], or null when the tool has no safe outbound link. */
  visitHref: string | null;
};

const ROW_ICONS: Record<string, typeof IconPoint> = {
  Category: IconCategory,
  Platform: IconDevices,
  "Best for": IconUser,
  Pricing: IconCurrencyDollar,
  "Free tier": IconGift,
  "Open source": IconLockOpen,
};

const pill =
  "border-border bg-card text-muted-foreground hover:text-foreground hover:border-muted-foreground/40 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary";
const iconPill =
  "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary group/act relative inline-flex h-7 items-center rounded-full border px-1.5 text-xs font-medium transition-colors";
/** Icon-first: the label slides out on hover or focus, as in the design. */
const actLabel =
  "max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all group-hover/act:ml-1 group-hover/act:max-w-20 group-hover/act:opacity-100 group-focus-within/act:ml-1 group-focus-within/act:max-w-20 group-focus-within/act:opacity-100";

const same = (row: MatrixRow) => row.values.every((v) => v === row.values[0]);

/**
 * The comparison workbench (2026-12 redesign, after Ali's "Tool Comparison"
 * sample): pick and pin tools, hide or filter criteria, show only the rows
 * that differ, and copy or share the result.
 *
 * The tools live in `?tools=`, so adding, swapping or removing one asks the
 * server for the new columns. The view (pin, hidden rows) lives in `?pin=`
 * and `?hide=` too, written without a reload, so Share link copies exactly
 * what is on screen.
 */
export function CompareWorkbench({
  tools,
  groups,
  options,
}: {
  tools: WorkbenchTool[];
  groups: MatrixGroup[];
  options: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const slugs = tools.map((t) => t.slug);
  const [pinned, setPinned] = useState(() => {
    const pin = params.get("pin");
    return pin && slugs.includes(pin) ? pin : slugs[0];
  });
  const [hidden, setHidden] = useState<Set<string>>(
    () => new Set(params.get("hide")?.split("|").filter(Boolean) ?? []),
  );
  const [diffOnly, setDiffOnly] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const [query, setQuery] = useState("");
  const [railOpen, setRailOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"cards" | "table">("cards");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [flash, setFlash] = useState<"copy" | "share" | null>(null);

  const allRows = groups.flatMap((g) => g.rows);
  const q = query.trim().toLowerCase();
  const visibleGroups = groups
    .map((g) => ({
      ...g,
      rows: g.rows.filter(
        (r) =>
          !hidden.has(r.label) &&
          (!q || r.label.toLowerCase().includes(q)) &&
          (!diffOnly || !same(r)),
      ),
    }))
    .filter((g) => g.rows.length > 0);

  // The view's URL, kept in step without asking the server for anything.
  function writeView(pin: string, hide: Set<string>) {
    const next = new URLSearchParams(params.toString());
    // Named even on the starting pair, so the link keeps these tools.
    next.set("tools", slugs.join(","));
    if (pin !== slugs[0]) next.set("pin", pin);
    else next.delete("pin");
    if (hide.size) next.set("hide", [...hide].join("|"));
    else next.delete("hide");
    window.history.replaceState(null, "", `${pathname}?${next.toString()}`);
  }

  function setTools(next: string[]) {
    try {
      // Keep the directory's compare dock on the same pick.
      localStorage.setItem(
        "viberation_compare",
        JSON.stringify(
          next.map((slug) => ({
            slug,
            name: options.find((o) => o.slug === slug)?.name ?? slug,
          })),
        ),
      );
    } catch {
      // The dock just won't match; the comparison itself is in the URL.
    }
    const qs = new URLSearchParams();
    qs.set("tools", next.join(","));
    if (next.includes(pinned)) qs.set("pin", pinned);
    if (hidden.size) qs.set("hide", [...hidden].join("|"));
    router.push(`${pathname}?${qs.toString()}`, { scroll: false });
  }

  const pin = (slug: string) => {
    setPinned(slug);
    writeView(slug, hidden);
  };
  const hideRow = (label: string, on: boolean) => {
    const next = new Set(hidden);
    if (on) next.add(label);
    else next.delete(label);
    setHidden(next);
    writeView(pinned, next);
  };
  const reset = () => {
    setPinned(slugs[0]);
    setHidden(new Set());
    setDiffOnly(false);
    setHighlight(false);
    setQuery("");
    writeView(slugs[0], new Set());
  };

  async function copy(kind: "copy" | "share") {
    if (kind === "share") writeView(pinned, hidden);
    const text =
      kind === "share"
        ? window.location.href
        : [
            `| Criteria | ${tools.map((t) => t.name).join(" | ")} |`,
            `| --- | ${tools.map(() => "---").join(" | ")} |`,
            ...visibleGroups.flatMap((g) =>
              g.rows.map((r) => `| ${r.label} | ${r.values.join(" | ")} |`),
            ),
          ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setFlash(kind);
      setTimeout(() => setFlash(null), 1800);
    } catch {
      // Clipboard refused (permissions, http): nothing to undo.
    }
  }

  // The three quick verdicts. Each reads a row the matrix already shows.
  const valueOf = (label: string, i: number) =>
    allRows.find((r) => r.label === label)?.values[i];
  const pinIndex = Math.max(0, slugs.indexOf(pinned));
  const ossIndex = tools.findIndex(
    (_, i) => valueOf("Pricing", i) === "Open source",
  );
  const freeIndex = tools.findIndex(
    (_, i) => valueOf("Free tier", i) === "Yes",
  );
  const freeDetail = (i: number) =>
    allRows.find((r) => /free plan/i.test(r.label))?.values[i] ??
    valueOf("Pricing", i);
  const verdicts = [
    {
      label: "Pinned top pick",
      icon: IconPin,
      index: pinIndex,
      detail: tools[pinIndex].tagline ?? valueOf("Best for", pinIndex),
    },
    {
      label: "Best open-source option",
      icon: IconCode,
      index: ossIndex,
      detail: "Open source, free to run",
    },
    {
      label: "Fastest free entry",
      icon: IconPig,
      index: freeIndex,
      detail: freeIndex >= 0 ? freeDetail(freeIndex) : undefined,
    },
  ];

  const addable = options.filter((o) => !slugs.includes(o.slug));

  return (
    <div className="flex flex-col gap-6">
      {/* Command header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex max-w-2xl flex-col gap-2">
          <Link
            href="/tools"
            className="text-muted-foreground hover:text-foreground w-fit text-sm"
          >
            ← Back to directory
          </Link>
          <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight md:text-[2.5rem]">
            Compare tools
          </h1>
          <p className="text-muted-foreground text-pretty">
            Choose which criteria to show, hide the rows you do not need, pin a
            top pick, and share the result.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRailOpen(true)}
            className={cn(pill, "xl:hidden")}
          >
            <IconAdjustmentsHorizontal aria-hidden className="size-4" />
            Criteria
          </button>
          <button
            type="button"
            aria-pressed={diffOnly}
            onClick={() => setDiffOnly(!diffOnly)}
            className={pill}
          >
            Differences only
          </button>
          <button
            type="button"
            aria-pressed={highlight}
            onClick={() => setHighlight(!highlight)}
            className={pill}
          >
            Highlight diffs
          </button>
          <button type="button" onClick={() => copy("copy")} className={pill}>
            {flash === "copy" ? (
              <IconCheck aria-hidden className="size-4" />
            ) : (
              <IconCopy aria-hidden className="size-4" />
            )}
            {flash === "copy" ? "Copied" : "Copy Markdown"}
          </button>
          <button type="button" onClick={() => copy("share")} className={pill}>
            {flash === "share" ? (
              <IconCheck aria-hidden className="size-4" />
            ) : (
              <IconShare aria-hidden className="size-4" />
            )}
            {flash === "share" ? "Link copied" : "Share link"}
          </button>
          <button type="button" onClick={reset} className={pill}>
            <IconRefresh aria-hidden className="size-4" />
            Reset view
          </button>
          <label className="sr-only" htmlFor="add-tool">
            Add a tool to the comparison
          </label>
          <select
            id="add-tool"
            value=""
            disabled={slugs.length >= COMPARE_MAX}
            onChange={(e) =>
              e.target.value && setTools([...slugs, e.target.value])
            }
            className="bg-primary text-primary-foreground w-auto rounded-full border-0 px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            <option value="">
              {slugs.length >= COMPARE_MAX
                ? `${COMPARE_MAX} tools max`
                : "+ Add tool"}
            </option>
            {addable.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick verdicts */}
      <ul className="grid gap-3 md:grid-cols-3">
        {verdicts.map((v) => {
          const tool = v.index >= 0 ? tools[v.index] : null;
          return (
            <li
              key={v.label}
              className="bg-card border-border flex items-start gap-3 rounded-2xl border p-4"
            >
              <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
                <v.icon aria-hidden className="size-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                  {v.label}
                </p>
                <p className="font-heading mt-0.5 font-semibold">
                  {tool ? tool.name : "None of these"}
                </p>
                {tool && v.detail ? (
                  <p className="text-muted-foreground mt-0.5 line-clamp-2 text-sm">
                    {v.detail}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Hidden rows, with a way back */}
      {hidden.size ? (
        <section
          aria-label="Hidden criteria"
          className="bg-secondary border-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground inline-flex items-center gap-1">
              <IconEyeOff aria-hidden className="size-4" />
              {hidden.size} hidden {hidden.size === 1 ? "row" : "rows"}:
            </span>
            {[...hidden].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => hideRow(label, false)}
                className="bg-card border-border hover:border-primary inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium"
              >
                {label}
                <IconEye aria-hidden className="size-3.5" />
                <span className="sr-only">Show again</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setHidden(new Set());
              writeView(pinned, new Set());
            }}
            className="text-primary text-xs font-medium hover:underline"
          >
            Show all rows
          </button>
        </section>
      ) : null}

      <div
        className={cn(
          "grid grid-cols-1 gap-4",
          railOpen
            ? "xl:grid-cols-[16rem_minmax(0,1fr)]"
            : "xl:grid-cols-[3.5rem_minmax(0,1fr)]",
        )}
      >
        {/* Criteria rail: an icon on desktop until opened; a drawer on mobile. */}
        {railOpen ? (
          <button
            type="button"
            aria-label="Close criteria"
            onClick={() => setRailOpen(false)}
            className="bg-foreground/30 fixed inset-0 z-40 xl:hidden"
          />
        ) : null}
        <aside
          aria-label="Criteria"
          className={cn(
            railOpen
              ? "bg-card border-border fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-3 overflow-y-auto border-r p-4 xl:sticky xl:top-20 xl:z-auto xl:w-auto xl:self-start xl:rounded-2xl xl:border"
              : "hidden xl:sticky xl:top-20 xl:flex xl:self-start",
          )}
        >
          {railOpen ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-heading font-semibold">Criteria</h2>
                <button
                  type="button"
                  onClick={() => setRailOpen(false)}
                  aria-label="Collapse criteria"
                  className="text-muted-foreground hover:bg-secondary rounded-full p-1"
                >
                  <IconX aria-hidden className="size-4" />
                </button>
              </div>
              <p className="text-muted-foreground text-xs tabular-nums">
                {allRows.length - hidden.size} / {allRows.length} shown
              </p>
              <label className="bg-secondary border-border flex items-center gap-2 rounded-full border px-3 py-1.5">
                <IconSearch
                  aria-hidden
                  className="text-muted-foreground size-4"
                />
                <span className="sr-only">Filter criteria</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter criteria"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </label>
              {groups.map((g) => (
                <fieldset key={g.id} className="flex flex-col gap-1">
                  <legend className="text-primary mb-1 text-xs font-bold tracking-wider uppercase">
                    {g.title}
                  </legend>
                  {g.rows.map((r) => (
                    <label
                      key={r.label}
                      className="hover:bg-secondary flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={!hidden.has(r.label)}
                        onChange={(e) => hideRow(r.label, !e.target.checked)}
                        className="accent-primary"
                      />
                      {r.label}
                    </label>
                  ))}
                </fieldset>
              ))}
            </>
          ) : (
            <button
              type="button"
              onClick={() => setRailOpen(true)}
              aria-label="Expand criteria panel"
              title="Criteria"
              className="bg-card border-border text-muted-foreground hover:border-primary hover:text-primary flex size-10 items-center justify-center rounded-xl border"
            >
              <IconAdjustmentsHorizontal aria-hidden className="size-5" />
            </button>
          )}
        </aside>

        <section aria-label="Tool comparison" className="min-w-0">
          {/* Mobile: cards or the table */}
          <div className="mb-3 flex items-center justify-between gap-2 md:hidden">
            <button
              type="button"
              onClick={() =>
                setCollapsed(
                  collapsed.size ? new Set() : new Set(groups.map((g) => g.id)),
                )
              }
              className={pill}
            >
              {collapsed.size ? "Expand all" : "Collapse all"}
            </button>
            <div
              role="group"
              aria-label="Layout"
              className="border-border bg-secondary inline-flex rounded-full border p-0.5"
            >
              {(
                [
                  ["cards", "Cards", IconLayoutGrid],
                  ["table", "Table", IconTable],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mobileView === value}
                  onClick={() => setMobileView(value)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium",
                    mobileView === value
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground",
                  )}
                >
                  <Icon aria-hidden className="size-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {mobileView === "cards" ? (
            <div className="flex flex-col gap-4 md:hidden">
              <nav
                aria-label="Jump to tool"
                className="bg-background sticky top-16 z-10 -mx-1 flex gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none]"
              >
                {tools.map((t) => (
                  <a
                    key={t.slug}
                    href={`#card-${t.slug}`}
                    className={cn(pill, "shrink-0")}
                  >
                    {t.name}
                  </a>
                ))}
              </nav>
              {tools.map((tool, i) => (
                <article
                  key={tool.slug}
                  id={`card-${tool.slug}`}
                  className={cn(
                    "bg-card border-border scroll-mt-28 rounded-2xl border p-4",
                    tool.slug === pinned && "border-primary",
                  )}
                >
                  <ToolHead
                    tool={tool}
                    pinned={tool.slug === pinned}
                    onPin={() => pin(tool.slug)}
                    onRemove={
                      slugs.length > 2
                        ? () => setTools(slugs.filter((s) => s !== tool.slug))
                        : undefined
                    }
                    onSwap={(to) =>
                      setTools(slugs.map((s) => (s === tool.slug ? to : s)))
                    }
                    options={options}
                    slugs={slugs}
                  />
                  {visibleGroups.map((g) => (
                    <details
                      key={g.id}
                      open={!collapsed.has(g.id)}
                      onToggle={(e) => {
                        const open = (e.target as HTMLDetailsElement).open;
                        if (open === !collapsed.has(g.id)) return;
                        const next = new Set(collapsed);
                        if (open) next.delete(g.id);
                        else next.add(g.id);
                        setCollapsed(next);
                      }}
                      className="border-border mt-3 border-t pt-3"
                    >
                      <summary className="text-primary cursor-pointer text-xs font-bold tracking-wider uppercase">
                        {g.title}
                      </summary>
                      <dl className="mt-2 flex flex-col gap-2">
                        {g.rows.map((r) => (
                          <div
                            key={r.label}
                            className={cn(
                              "grid grid-cols-[8rem_minmax(0,1fr)] gap-2 text-sm",
                              highlight &&
                                (same(r)
                                  ? "opacity-50"
                                  : "bg-primary/5 rounded-md"),
                            )}
                          >
                            <dt className="text-muted-foreground">{r.label}</dt>
                            <dd>{r.values[i]}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  ))}
                </article>
              ))}
            </div>
          ) : null}

          <div
            className={cn(
              "bg-card border-border overflow-x-auto rounded-2xl border",
              mobileView === "cards" && "max-md:hidden",
            )}
          >
            <table
              className="w-full border-separate border-spacing-0 text-left text-sm"
              style={{ minWidth: `${14 + tools.length * 12}rem` }}
            >
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="bg-secondary border-border sticky left-0 z-20 w-56 border-r border-b p-4 align-bottom"
                  >
                    <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                      Criteria
                    </span>
                    <span className="text-muted-foreground mt-0.5 block text-xs font-normal">
                      Hover a row to hide it
                    </span>
                  </th>
                  {tools.map((tool) => (
                    <th
                      key={tool.slug}
                      scope="col"
                      className={cn(
                        "border-border border-r border-b p-4 align-top font-normal last:border-r-0",
                        tool.slug === pinned ? "bg-primary/10" : "bg-secondary",
                      )}
                    >
                      <ToolHead
                        tool={tool}
                        pinned={tool.slug === pinned}
                        onPin={() => pin(tool.slug)}
                        onRemove={
                          slugs.length > 2
                            ? () =>
                                setTools(slugs.filter((s) => s !== tool.slug))
                            : undefined
                        }
                        onSwap={(to) =>
                          setTools(slugs.map((s) => (s === tool.slug ? to : s)))
                        }
                        options={options}
                        slugs={slugs}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleGroups.map((g) => [
                  <tr key={g.id}>
                    <th
                      colSpan={tools.length + 1}
                      scope="colgroup"
                      className="bg-primary/5 text-primary border-border border-b px-4 py-2 text-xs font-bold tracking-wider uppercase"
                    >
                      {g.title}
                    </th>
                  </tr>,
                  ...g.rows.map((r) => {
                    const Icon = ROW_ICONS[r.label] ?? IconPoint;
                    return (
                      <tr
                        key={r.label}
                        className={cn(
                          "group",
                          highlight &&
                            (same(r) ? "opacity-50" : "[&>td]:bg-primary/5"),
                        )}
                      >
                        <th
                          scope="row"
                          className="bg-card border-border text-muted-foreground sticky left-0 z-10 border-r border-b px-4 py-3 align-top font-medium"
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5">
                              <Icon
                                aria-hidden
                                className="text-primary/80 size-4 shrink-0"
                              />
                              {r.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => hideRow(r.label, true)}
                              aria-label={`Hide ${r.label} row`}
                              title="Hide row"
                              className="hover:bg-secondary hover:text-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 focus:opacity-100"
                            >
                              <IconEyeOff aria-hidden className="size-3.5" />
                            </button>
                          </span>
                        </th>
                        {r.values.map((value, i) => (
                          <td
                            key={tools[i].slug}
                            className={cn(
                              "border-border border-r border-b px-4 py-3 align-top last:border-r-0",
                              tools[i].slug === pinned && "bg-primary/5",
                            )}
                          >
                            {value}
                          </td>
                        ))}
                      </tr>
                    );
                  }),
                ])}
              </tbody>
            </table>
            {visibleGroups.length === 0 ? (
              <p className="text-muted-foreground p-6 text-center text-sm">
                No rows to show.{" "}
                {diffOnly
                  ? "These tools agree on every visible row."
                  : "Every row is hidden."}{" "}
                <button
                  type="button"
                  onClick={reset}
                  className="text-primary hover:underline"
                >
                  Reset view
                </button>
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

function ToolHead({
  tool,
  pinned,
  onPin,
  onRemove,
  onSwap,
  options,
  slugs,
}: {
  tool: WorkbenchTool;
  pinned: boolean;
  onPin: () => void;
  onRemove?: () => void;
  onSwap: (slug: string) => void;
  options: { slug: string; name: string }[];
  slugs: string[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <span className="bg-card border-border text-primary flex size-9 shrink-0 items-center justify-center rounded-lg border has-[img]:bg-white">
          {tool.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <Link
              href={`/tools/${tool.slug}`}
              className="font-heading truncate font-semibold hover:underline"
            >
              {tool.name}
            </Link>
            {pinned ? (
              <span className="bg-primary/10 text-primary rounded-sm px-1.5 py-0.5 text-[0.6875rem] font-medium">
                Top pick
              </span>
            ) : null}
          </div>
          {tool.tagline ? (
            <p className="text-muted-foreground line-clamp-2 text-xs">
              {tool.tagline}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={onPin}
          aria-pressed={pinned}
          title="Marks this tool as your top pick: highlights its column and fills the Pinned top pick card."
          className={cn(
            iconPill,
            pinned &&
              "border-primary bg-primary text-primary-foreground hover:text-primary-foreground",
          )}
        >
          <IconPin aria-hidden className="size-3.5 shrink-0" />
          <span className={actLabel}>{pinned ? "Pinned" : "Pin"}</span>
        </button>
        <span className={iconPill}>
          <IconArrowsExchange aria-hidden className="size-3.5 shrink-0" />
          <span className={actLabel}>Swap</span>
          <select
            value={tool.slug}
            onChange={(e) => onSwap(e.target.value)}
            aria-label={`Swap ${tool.name} for another tool`}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {options.map((o) => (
              <option
                key={o.slug}
                value={o.slug}
                disabled={o.slug !== tool.slug && slugs.includes(o.slug)}
              >
                {o.name}
              </option>
            ))}
          </select>
        </span>
        <span className="[&_button]:size-7">{tool.save}</span>
        {tool.visitHref ? (
          <a
            href={tool.visitHref}
            target="_blank"
            rel="sponsored noopener"
            className={cn(
              iconPill,
              "hover:bg-highlight hover:text-highlight-foreground hover:border-highlight",
            )}
          >
            <IconArrowUpRight aria-hidden className="size-3.5 shrink-0" />
            <span className={actLabel}>Visit</span>
          </a>
        ) : null}
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${tool.name}`}
            title="Remove tool"
            className={cn(
              iconPill,
              "hover:border-destructive hover:text-destructive",
            )}
          >
            <IconX aria-hidden className="size-3.5 shrink-0" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
