"use client";

import {
  IconAdjustmentsHorizontal,
  IconArrowLeft,
  IconArrowsExchange,
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconArrowUpRight,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconCode,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconFileDiff,
  IconFilter,
  IconFold,
  IconLink,
  IconPig,
  IconPin,
  IconPlus,
  IconRestore,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import {
  CompareRowIcon,
  CompareValue,
} from "@/components/features/tools/CompareCells";
import { KeepFilterFocus } from "@/components/features/tools/KeepFilterFocus";
import type { MatrixGroup, MatrixRow } from "@/lib/compare";
import {
  COMPARE_MAX,
  GITHUB_STARS,
  hiddenLabels,
  markdownRow,
  NOT_STATED,
} from "@/lib/compare";
import { keepScroll } from "@/lib/use-keep-scroll";
import { cn } from "@/lib/utils";

export type WorkbenchTool = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  icon: ReactNode;
  /** /go/[slug] with its rel, or null when the tool has no safe outbound link. */
  visit: { href: string; rel: string } | null;
};

type Option = { slug: string; name: string };

/** Everything about the view that Share link carries, besides the tools. */
type View = {
  pin: string;
  hide: Set<string>;
  highlight: boolean;
  diffOnly: boolean;
};

const pill =
  "border-border bg-card text-muted-foreground hover:text-foreground hover:border-muted-foreground/40 inline-flex h-8 items-center gap-1 rounded-chip border px-3 text-xs font-medium whitespace-nowrap transition-colors md:h-9 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";
const smallPill =
  "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary focus-within:border-primary focus-within:text-primary group/act relative inline-flex h-7 items-center rounded-chip border text-xs font-medium transition-colors";
const roundButton =
  "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary inline-flex size-8 shrink-0 items-center justify-center rounded-chip border transition-colors aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";
/** Icon-first: the label slides out on hover or focus, as in the design. */
const slideLabel =
  "max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all group-hover/act:ml-1 group-hover/act:max-w-20 group-hover/act:opacity-100 group-focus-within/act:ml-1 group-focus-within/act:max-w-20 group-focus-within/act:opacity-100 group-focus-visible/act:ml-1 group-focus-visible/act:max-w-20 group-focus-visible/act:opacity-100";
const groupTitle = "text-primary text-xs font-bold tracking-wider uppercase";

const same = (row: MatrixRow) => row.values.every((v) => v === row.values[0]);

function viewQuery(slugs: string[], view: View): string {
  const qs = new URLSearchParams({ tools: slugs.join(",") });
  if (slugs.includes(view.pin) && view.pin !== slugs[0]) qs.set("pin", view.pin);
  for (const label of view.hide) qs.append("hide", label);
  if (view.highlight) qs.set("highlight", "1");
  if (view.diffOnly) qs.set("diff", "1");
  return qs.toString();
}

/** The rewrite in next.config, spelled out: where /compare?tools=a,b is served. */
const WORKBENCH = "/compare/workbench/";
const workbenchHref = (query: string) =>
  `${WORKBENCH}${encodeURIComponent(new URLSearchParams(query).get("tools") ?? "")}?${query}`;

/**
 * Keeps the page and its URL on the same tools.
 *
 * Next has /compare loaded already (the header links to it), so unless the
 * exact pick was loaded ahead too, it takes /compare?tools=… for the same page
 * and never asks the server (16.5.3, deprecated_requestOptimisticRouteCacheEntry).
 * So a pick goes to the address the rewrite points at, which cannot be mistaken,
 * and the /compare URL is put back once it is on screen.
 *
 * Its own component because useSearchParams empties everything up to its
 * Suspense boundary from a cached page's HTML.
 */
function UrlSync({ shown }: { shown: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const landed = pathname.startsWith(WORKBENCH);
  useEffect(() => {
    if (landed) window.history.replaceState(null, "", query ? `/compare?${query}` : "/compare");
  }, [landed, query]);
  useEffect(() => {
    if (landed) return;
    // A link followed before Next had loaded it shows other tools.
    const asked = new URLSearchParams(query).get("tools");
    if (asked && asked !== shown) router.replace(workbenchHref(query), { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per page: a new pick remounts this, and a stale link's missing tool must not loop
  }, []);
  return null;
}

/** A toolbar label with a shorter form for phones. */
function Label({ short, children }: { short: string; children: string }) {
  return (
    <>
      <span className="md:hidden">{short}</span>
      <span className="max-md:hidden">{children}</span>
    </>
  );
}

/**
 * The comparison workbench (2026-12 redesign, refined from Ali's "Tool
 * Comparison" desktop and mobile designs): a wide matrix from `md` up, one
 * card per tool below it. Pin a top pick, hide or filter criteria, show only
 * the rows that differ, and copy or share the result.
 *
 * The tools live in `?tools=`, so adding, swapping or removing one asks the
 * server for the new columns. The rest of the view is in the URL too,
 * written without a reload, so Share link copies what is on screen.
 */
export function CompareWorkbench({
  tools,
  groups,
  options,
}: {
  tools: WorkbenchTool[];
  groups: MatrixGroup[];
  options: Option[];
}) {
  const router = useRouter();

  const slugs = tools.map((t) => t.slug);
  const readView = (params: URLSearchParams): View => {
    const pin = params.get("pin");
    return {
      pin: pin && slugs.includes(pin) ? pin : slugs[0],
      hide: hiddenLabels(
        params.getAll("hide"),
        groups.flatMap((g) => g.rows.map((r) => r.label)),
      ),
      highlight: params.get("highlight") === "1",
      diffOnly: params.get("diff") === "1",
    };
  };
  const [view, setView] = useState<View>(() => readView(new URLSearchParams()));
  /*
   * A shared link's pin, hidden rows and toggles are applied once the page
   * is in the browser. The page is cached and the same for every link, so
   * the server cannot read them, and useSearchParams would stop it being
   * rendered ahead at all.
   */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the URL once, after hydration
    setView(readView(new URLSearchParams(window.location.search)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per pick; the page remounts this on a new pick
  }, []);
  const [query, setQuery] = useState("");
  const [railOpen, setRailOpen] = useState(false);
  /** Closed groups on the phone cards, as `slug:group`. */
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [flash, setFlash] = useState<"copy" | "share" | null>(null);
  const railOpener = useRef<HTMLElement | null>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  /**
   * The last pick asked for, which may still be loading. One place per tool on
   * screen, null once removed, then any added: a second choice made mid-load is
   * about the tool on screen, whatever its place holds by now.
   */
  const places = useRef<(string | null)[]>(slugs);
  const wanted = () => places.current.filter((slug) => slug !== null);
  const wantedQuery = (view: View) =>
    viewQuery(wanted(), {
      ...view,
      // The top pick is a place too, so a swapped-in tool takes it over.
      pin: places.current[slugs.indexOf(view.pin)] ?? "",
    });

  const { pin, hide, highlight, diffOnly } = view;
  const allRows = groups.flatMap((g) => g.rows);
  // A shared link or a swapped tool can hide a row these tools don't have.
  const hiddenRows = allRows.filter((r) => hide.has(r.label));
  const shown = allRows.length - hiddenRows.length;
  const q = query.trim().toLowerCase();
  const matches = (r: MatrixRow) => !q || r.label.toLowerCase().includes(q);
  const filterRows = (keep: (r: MatrixRow) => boolean) =>
    groups
      .map((g) => ({ ...g, rows: g.rows.filter(keep) }))
      .filter((g) => g.rows.length > 0);
  const visibleGroups = filterRows(
    (r) => !hide.has(r.label) && matches(r) && (!diffOnly || !same(r)),
  );

  function update(patch: Partial<View>) {
    const next = { ...view, ...patch };
    setView(next);
    // Rewriting the URL cancels a pick that is still loading, so ask again.
    if (wanted().join() !== slugs.join()) loadTools(next);
    else window.history.replaceState(null, "", `/compare?${viewQuery(slugs, next)}`);
  }

  function loadTools(next: View) {
    keepScroll();
    router.push(workbenchHref(wantedQuery(next)), { scroll: false });
  }

  function setTools(next: (string | null)[]) {
    places.current = next;
    try {
      // Keep the directory's compare dock on the same pick.
      localStorage.setItem(
        "viberation_compare",
        JSON.stringify(
          wanted().map((slug) => ({
            slug,
            name: options.find((o) => o.slug === slug)?.name ?? slug,
          })),
        ),
      );
    } catch {
      // The dock just won't match; the comparison itself is in the URL.
    }
    loadTools(view);
  }
  /** Puts `to` where `slug` is on screen, or empties the place. */
  const setPlace = (slug: string, to: string | null) =>
    setTools(places.current.with(slugs.indexOf(slug), to));

  const toggleRow = (label: string) => {
    const next = new Set(hide);
    if (!next.delete(label)) next.add(label);
    update({ hide: next });
  };
  const focusToolbar = () => toolbar.current?.focus({ preventScroll: true });
  /** For a button that goes once pressed: focus moves to the one beside it. */
  const toggleRowFrom = (button: HTMLElement, label: string) => {
    const all = [
      ...(button
        .closest("table, section")
        ?.querySelectorAll<HTMLElement>("[data-row-toggle]") ?? []),
    ];
    const i = all.indexOf(button);
    const next = all[i + 1] ?? all[i - 1];
    if (next) next.focus({ preventScroll: true });
    else focusToolbar();
    toggleRow(label);
  };
  const reset = () => {
    setQuery("");
    setCollapsed(new Set());
    update({ pin: slugs[0], hide: new Set(), highlight: false, diffOnly: false });
  };

  const openRail = (e: React.MouseEvent<HTMLElement>) => {
    railOpener.current = e.currentTarget;
    setRailOpen(true);
  };
  const closeRail = () => {
    setRailOpen(false);
    railOpener.current?.focus();
  };

  const cardKeys = tools.flatMap((t) =>
    visibleGroups.map((g) => `${t.slug}:${g.id}`),
  );
  const allCollapsed =
    cardKeys.length > 0 && cardKeys.every((k) => collapsed.has(k));
  const toggleGroup = (key: string) => {
    const next = new Set(collapsed);
    if (!next.delete(key)) next.add(key);
    setCollapsed(next);
  };

  async function copy(kind: "copy" | "share") {
    const text =
      kind === "share"
        ? // Not the address bar: the starting pair opens on a bare /compare.
          `${window.location.origin}/compare?${viewQuery(slugs, view)}`
        : [
            markdownRow(["Criteria", ...tools.map((t) => t.name)]),
            markdownRow(["---", ...tools.map(() => "---")]),
            ...visibleGroups.flatMap((g) =>
              g.rows.map((r) => markdownRow([r.label, ...r.values])),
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

  // The three quick verdicts. Each reads a row the matrix already has.
  const valueOf = (label: string, i: number) =>
    allRows.find((r) => r.label === label)?.values[i];
  const firstWhere = (label: string, value: string) =>
    tools.findIndex((_, i) => valueOf(label, i) === value);
  const pinIndex = Math.max(0, slugs.indexOf(pin));
  // Free outright beats a free plan with limits.
  const freeIndex =
    [
      firstWhere("Pricing", "Free"),
      firstWhere("Pricing", "Open source"),
      firstWhere("Free tier", "Yes"),
    ].find((i) => i >= 0) ?? -1;
  const openIndex = firstWhere("Open source", "Yes");
  const openStars = valueOf(GITHUB_STARS, openIndex);
  const verdicts = [
    {
      label: "Pinned top pick",
      icon: IconPin,
      index: pinIndex,
      detail: tools[pinIndex].tagline,
    },
    {
      label: "Best open-source option",
      icon: IconCode,
      index: openIndex,
      detail:
        openStars && openStars !== NOT_STATED
          ? `${openStars} GitHub stars`
          : "Source is open",
    },
    {
      label: "Fastest free entry",
      icon: IconPig,
      index: freeIndex,
      detail: valueOf("Pricing", freeIndex),
    },
  ];

  const full = slugs.length >= COMPARE_MAX;

  const controls = (tool: WorkbenchTool, layout: "card" | "column") => ({
    tool,
    pinned: tool.slug === pin,
    onPin: () => update({ pin: tool.slug }),
    // A comparison needs two sides, so the last two stay.
    onRemove:
      slugs.length > 2
        ? () => {
            if (wanted().length > 2) setPlace(tool.slug, null);
          }
        : undefined,
    swap: (className: string, label: ReactNode) => (
      <span className={cn(smallPill, className)}>
        <IconArrowsExchange aria-hidden className="size-3.5 shrink-0" />
        {label}
        <select
          value={tool.slug}
          onChange={(e) => {
            const to = e.target.value;
            if (!wanted().includes(to)) setPlace(tool.slug, to);
          }}
          aria-label={`Swap ${tool.name} for another tool`}
          // By place, not tool: after a swap, the same spot has a new tool.
          data-keep-focus={`${layout}-swap-${slugs.indexOf(tool.slug)}`}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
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
    ),
    returnTo: `/compare?${viewQuery(slugs, view)}`,
  });

  const empty =
    visibleGroups.length === 0 ? (
      <p className="text-muted-foreground p-6 text-center text-sm">
        {q
          ? "No criteria match your filter."
          : shown === 0
            ? "Every row is hidden."
            : "These tools agree on every visible row."}{" "}
        <button
          type="button"
          onClick={() => {
            focusToolbar();
            reset();
          }}
          className="text-primary hover:underline"
        >
          Reset view
        </button>
      </p>
    ) : null;

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <KeepFilterFocus />
      <Suspense>
        <UrlSync shown={slugs.join(",")} />
      </Suspense>
      {/* Command header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
        <div className="flex max-w-xl flex-col gap-1">
          <Link
            href="/tools"
            className="text-muted-foreground hover:text-primary inline-flex w-fit items-center gap-1 text-xs font-medium"
          >
            <IconArrowLeft aria-hidden className="size-4" />
            Back to directory
          </Link>
          <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
            <span className="max-md:hidden">Tool </span>Comparison Workbench
          </h1>
          <p className="text-muted-foreground text-sm text-pretty md:text-base">
            Customize visible criteria, hide rows you do not need, pin a top
            pick, and inspect side-by-side specs.
          </p>
        </div>
        <div
          ref={toolbar}
          role="group"
          aria-label="Comparison view"
          tabIndex={-1}
          data-keep-focus="filter-bar"
          className="flex flex-wrap items-center gap-1 outline-none md:gap-2 lg:justify-end xl:shrink-0"
        >
          <button
            type="button"
            aria-expanded={railOpen}
            onClick={openRail}
            className={cn(pill, "text-foreground xl:hidden")}
          >
            <IconAdjustmentsHorizontal
              aria-hidden
              className="text-primary size-4"
            />
            Criteria
            <span className="text-muted-foreground tabular-nums">
              {shown}/{allRows.length}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={diffOnly}
            data-keep-focus="diff"
            onClick={() => update({ diffOnly: !diffOnly })}
            className={pill}
          >
            <IconFilter aria-hidden className="size-4" />
            <Label short="Diffs only">Differences only</Label>
          </button>
          <button
            type="button"
            aria-pressed={highlight}
            data-keep-focus="highlight"
            onClick={() => update({ highlight: !highlight })}
            className={pill}
          >
            <IconFileDiff aria-hidden className="size-4" />
            <Label short="Highlight">Highlight diffs</Label>
          </button>
          <button
            type="button"
            onClick={() => copy("copy")}
            className={cn(pill, "text-foreground")}
          >
            {flash === "copy" ? (
              <IconCheck aria-hidden className="size-4" />
            ) : (
              <IconCopy aria-hidden className="size-4" />
            )}
            {flash === "copy" ? (
              "Copied"
            ) : (
              <Label short="Copy MD">Copy Markdown</Label>
            )}
          </button>
          {/* Phones share from the browser; the URL already holds the view. */}
          <button
            type="button"
            onClick={() => copy("share")}
            className={cn(pill, "text-foreground max-md:hidden")}
          >
            {flash === "share" ? (
              <IconCheck aria-hidden className="size-4" />
            ) : (
              <IconLink aria-hidden className="size-4" />
            )}
            {flash === "share" ? "Link copied" : "Share link"}
          </button>
          <button type="button" onClick={reset} className={pill}>
            <IconRestore aria-hidden className="size-4" />
            <Label short="Reset">Reset view</Label>
          </button>
          <span
            className={cn(
              "bg-primary text-primary-foreground focus-within:ring-ring/50 relative inline-flex h-8 items-center gap-1 rounded-chip px-3 text-xs font-medium focus-within:ring-3 md:h-9",
              full && "opacity-50",
            )}
          >
            <IconPlus aria-hidden className="size-4" />
            {full ? `Max ${COMPARE_MAX} tools` : "Add tool"}
            <IconChevronDown aria-hidden className="ml-1 size-3.5" />
            <select
              aria-label="Add a tool to the comparison"
              value=""
              disabled={full}
              // A full comparison disables it, so focus goes to the toolbar.
              data-keep-focus={full ? undefined : "add"}
              onChange={(e) => {
                const added = e.target.value;
                const now = wanted();
                if (added && !now.includes(added) && now.length < COMPARE_MAX)
                  setTools([...places.current, added]);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            >
              <option value="">Add tool</option>
              {options
                .filter((o) => !slugs.includes(o.slug))
                .map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name}
                  </option>
                ))}
            </select>
          </span>
        </div>
      </div>

      {/* Quick verdicts */}
      <ul aria-label="Quick verdicts" className="grid gap-1 md:grid-cols-3 md:gap-3">
        {verdicts.map((v, n) => {
          const tool = v.index >= 0 ? tools[v.index] : null;
          return (
            <li
              key={v.label}
              className={cn(
                "bg-card border-border flex flex-col justify-center gap-x-3 rounded-2xl border px-3 py-2 md:px-4 md:py-3 lg:flex-row lg:items-center lg:justify-between",
                n === 0 && "max-md:border-primary/50 max-md:bg-primary/5",
              )}
            >
              <div className="flex min-w-0 items-center gap-2 md:gap-3">
                <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-xl md:size-9">
                  <v.icon aria-hidden className="size-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-muted-foreground text-[0.6875rem] font-medium md:tracking-wider md:uppercase">
                    {v.label}
                  </p>
                  <p className="font-heading font-semibold wrap-anywhere">
                    {tool ? tool.name : "None of these"}
                  </p>
                </div>
              </div>
              {tool && v.detail ? (
                <p className="text-muted-foreground line-clamp-2 text-[0.8125rem] max-lg:pl-10 md:max-lg:pl-12 lg:max-w-[45%] lg:min-w-22 lg:text-right">
                  {v.detail}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Hidden rows, with a way back */}
      {hiddenRows.length ? (
        <section
          aria-label="Hidden criteria"
          className="bg-primary/5 border-border flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-3 md:px-4"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="text-primary inline-flex items-center gap-1">
              <IconEyeOff aria-hidden className="size-4" />
              {hiddenRows.length} hidden{" "}
              {hiddenRows.length === 1 ? "row" : "rows"}:
            </span>
            {hiddenRows.map((r) => (
              <button
                key={r.label}
                type="button"
                data-row-toggle
                onClick={(e) => toggleRowFrom(e.currentTarget, r.label)}
                className="bg-card border-border hover:border-primary inline-flex items-center gap-1 rounded-chip border px-2.5 py-0.5"
              >
                <span className="sr-only">Show </span>
                {r.label}
                <IconPlus aria-hidden className="text-primary size-3.5" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              focusToolbar();
              update({ hide: new Set() });
            }}
            className="bg-card border-border text-primary hover:border-primary inline-flex items-center gap-1 rounded-chip border px-3 py-1 text-xs font-medium"
          >
            <IconEye aria-hidden className="size-4" />
            Show all rows
          </button>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[3.5rem_minmax(0,1fr)]">
        {/* Criteria: an icon that opens a panel over the matrix on wide
            screens, and a drawer from the toolbar button below that. */}
        <div className="max-xl:contents xl:sticky xl:top-20 xl:z-30 xl:self-start">
          <button
            type="button"
            onClick={openRail}
            aria-expanded={railOpen}
            aria-label="Expand criteria panel"
            className="bg-card border-border text-primary group/expand hover:border-primary relative hidden size-14 items-center justify-center rounded-2xl border transition-colors xl:flex"
          >
            <IconAdjustmentsHorizontal
              aria-hidden
              className="size-5 group-hover/expand:hidden"
            />
            <IconArrowsMaximize
              aria-hidden
              className="hidden size-5 group-hover/expand:block"
            />
            <span
              aria-hidden
              className="bg-foreground text-background pointer-events-none absolute left-full ml-2 hidden rounded-chip px-3 py-1 text-[0.6875rem] font-medium shadow-md group-hover/expand:block"
            >
              Expand
            </span>
          </button>
          {railOpen ? (
            <>
              <div
                aria-hidden
                onClick={closeRail}
                className="fixed inset-0 z-60 bg-black/40 xl:hidden"
              />
              <aside
                aria-label="Criteria"
                onKeyDown={(e) => e.key === "Escape" && closeRail()}
                className="bg-card border-border fixed inset-y-0 left-0 z-60 flex w-72 max-w-[85vw] flex-col gap-3 overflow-y-auto border-r p-3 shadow-xl xl:absolute xl:inset-auto xl:top-0 xl:left-0 xl:max-h-[calc(100dvh-7rem)] xl:rounded-2xl xl:border"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-heading flex items-center gap-1.5 font-bold">
                    <IconAdjustmentsHorizontal
                      aria-hidden
                      className="text-primary size-4.5"
                    />
                    Criteria
                  </h2>
                  <button
                    type="button"
                    autoFocus
                    onClick={closeRail}
                    aria-label="Collapse criteria panel"
                    title="Collapse"
                    className={roundButton}
                  >
                    <IconArrowsMinimize aria-hidden className="size-4 max-xl:hidden" />
                    <IconX aria-hidden className="size-4 xl:hidden" />
                  </button>
                </div>
                <p className="text-muted-foreground text-[0.6875rem] font-medium tabular-nums">
                  {shown} / {allRows.length} shown
                </p>
                <label className="bg-secondary border-border focus-within:border-primary flex items-center gap-2 rounded-chip border px-3 py-1.5">
                  <IconSearch
                    aria-hidden
                    className="text-muted-foreground size-4 shrink-0"
                  />
                  <span className="sr-only">Filter criteria</span>
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter rows..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </label>
                {filterRows(matches).map((g) => (
                  <fieldset key={g.id} className="flex min-w-0 flex-col gap-0.5">
                    <legend
                      className={cn(
                        groupTitle,
                        "bg-primary/5 mb-1 w-full rounded-md px-2 py-1",
                      )}
                    >
                      {g.title}
                    </legend>
                    {g.rows.map((r) => {
                      const on = !hide.has(r.label);
                      return (
                        <label
                          key={r.label}
                          className="hover:bg-secondary flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-[0.8125rem]"
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggleRow(r.label)}
                            className="accent-primary shrink-0"
                          />
                          <CompareRowIcon
                            label={r.label}
                            className={on ? undefined : "text-muted-foreground"}
                          />
                          <span
                            className={cn(
                              "truncate",
                              !on && "text-muted-foreground line-through",
                            )}
                          >
                            {r.label}
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>
                ))}
              </aside>
            </>
          ) : null}
        </div>

        <section aria-label="Tool comparison" className="min-w-0">
          {/* Phones: one card per tool */}
          <div className="flex flex-col gap-3 md:hidden">
            <div className="flex items-center justify-between gap-2">
              <nav
                aria-label="Jump to tool"
                className="flex min-w-0 flex-wrap gap-1"
              >
                {tools.map((t) => (
                  <a
                    key={t.slug}
                    href={`#card-${t.slug}`}
                    className={cn(
                      "border-border bg-card inline-flex h-7 max-w-full items-center gap-1 rounded-chip border px-2 text-[0.6875rem] font-medium",
                      t.slug === pin && "border-primary/40 bg-primary/10 text-primary-ink",
                    )}
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center overflow-hidden rounded-sm *:size-3.5 has-[img]:bg-white">
                      {t.icon}
                    </span>
                    <span className="truncate">{t.name}</span>
                  </a>
                ))}
              </nav>
              <button
                type="button"
                aria-expanded={!allCollapsed}
                onClick={() =>
                  setCollapsed(allCollapsed ? new Set() : new Set(cardKeys))
                }
                className="border-border bg-card text-muted-foreground inline-flex h-7 shrink-0 items-center gap-1 rounded-chip border px-2 text-[0.6875rem] font-medium"
              >
                <IconFold aria-hidden className="size-3.5" />
                {allCollapsed ? "Expand" : "Collapse"}
              </button>
            </div>
            {tools.map((tool, i) => (
              <article
                key={tool.slug}
                id={`card-${tool.slug}`}
                aria-label={tool.name}
                className={cn(
                  "bg-card border-border scroll-mt-20 overflow-hidden rounded-2xl border",
                  tool.slug === pin && "border-primary",
                )}
              >
                <CardHead {...controls(tool, "card")} />
                {visibleGroups.map((g) => {
                  const key = `${tool.slug}:${g.id}`;
                  const open = !collapsed.has(key);
                  return (
                    <div key={g.id}>
                      <h3>
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => toggleGroup(key)}
                          className={cn(
                            groupTitle,
                            "bg-primary/5 border-border flex w-full items-center justify-between border-y px-3 py-1.5 text-left text-[0.6875rem]",
                          )}
                        >
                          {g.title}
                          {open ? (
                            <IconChevronUp aria-hidden className="size-4" />
                          ) : (
                            <IconChevronDown aria-hidden className="size-4" />
                          )}
                        </button>
                      </h3>
                      {open ? (
                        <dl className="divide-border divide-y">
                          {g.rows.map((r) => (
                            <div
                              key={r.label}
                              className={cn(
                                "flex items-center justify-between gap-4 px-3 py-2",
                                highlight &&
                                  (same(r) ? "opacity-45" : "bg-primary/5"),
                              )}
                            >
                              <dt className="text-muted-foreground flex max-w-[45%] shrink-0 items-center gap-1.5 text-[0.6875rem] font-medium">
                                <CompareRowIcon
                                  label={r.label}
                                  className="size-3.5"
                                />
                                <span className="min-w-0 wrap-anywhere">
                                  {r.label}
                                </span>
                              </dt>
                              <dd className="min-w-0 text-right text-[0.8125rem]">
                                <CompareValue label={r.label} value={r.values[i]} />
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                    </div>
                  );
                })}
                {empty}
              </article>
            ))}
          </div>

          {/* Everything wider: the matrix */}
          <div className="bg-card border-border relative overflow-x-auto rounded-2xl border max-md:hidden">
            <table
              className="w-full table-fixed border-separate border-spacing-0 text-left text-sm"
              style={{ minWidth: 240 + tools.length * 185 }}
            >
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="bg-secondary border-border sticky left-0 z-20 w-60 border-r border-b p-4 align-bottom"
                  >
                    <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                      Criteria
                    </span>
                    <span className="text-muted-foreground mt-1 block text-[0.8125rem] font-normal">
                      Hover row to hide
                    </span>
                  </th>
                  {tools.map((tool) => (
                    <th
                      key={tool.slug}
                      scope="col"
                      className={cn(
                        "border-border border-r border-b p-4 align-top font-normal last:border-r-0",
                        tool.slug === pin ? "bg-primary/10" : "bg-secondary",
                      )}
                    >
                      <ColumnHead {...controls(tool, "column")} />
                    </th>
                  ))}
                </tr>
              </thead>
              {visibleGroups.map((g) => (
                <tbody key={g.id} className="last:[&>tr:last-child>*]:border-b-0">
                  <tr>
                    <th
                      colSpan={tools.length + 1}
                      scope="colgroup"
                      className={cn(
                        groupTitle,
                        "bg-primary/5 border-border border-b px-4 py-2",
                      )}
                    >
                      {g.title}
                    </th>
                  </tr>
                  {g.rows.map((r) => (
                    <tr
                      key={r.label}
                      className={cn(
                        "group/row",
                        highlight &&
                          (same(r) ? "opacity-45" : "[&>td]:bg-primary/5"),
                      )}
                    >
                      <th
                        scope="row"
                        className="bg-card border-border text-muted-foreground sticky left-0 z-10 border-r border-b px-4 py-3 text-xs font-medium"
                      >
                        <span className="flex items-center justify-between gap-1">
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <CompareRowIcon label={r.label} />
                            <span className="min-w-0 wrap-anywhere">
                              {r.label}
                            </span>
                          </span>
                          <button
                            type="button"
                            data-row-toggle
                            onClick={(e) =>
                              toggleRowFrom(e.currentTarget, r.label)
                            }
                            aria-label={`Hide ${r.label} row`}
                            title="Hide row"
                            className="hover:bg-secondary hover:text-foreground shrink-0 rounded-chip p-1 opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                          >
                            <IconEyeOff aria-hidden className="size-4" />
                          </button>
                        </span>
                      </th>
                      {r.values.map((value, i) => (
                        <td
                          key={tools[i].slug}
                          className={cn(
                            "border-border border-r border-b px-4 py-3 last:border-r-0",
                            tools[i].slug === pin && "bg-primary/3",
                          )}
                        >
                          <CompareValue label={r.label} value={value} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
            {empty}
          </div>
        </section>
      </div>
    </div>
  );
}

type HeadProps = {
  tool: WorkbenchTool;
  pinned: boolean;
  onPin: () => void;
  onRemove?: () => void;
  swap: (className: string, label: ReactNode) => ReactNode;
  returnTo: string;
};

function ToolTitle({ tool, pinned }: Pick<HeadProps, "tool" | "pinned">) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <span className="bg-card border-border text-primary flex size-9 shrink-0 items-center justify-center rounded-xl border has-[img]:bg-white">
        {tool.icon}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-1.5">
          <Link
            href={`/tools/${tool.slug}`}
            title={tool.name}
            className="font-heading text-base md:line-clamp-2 leading-snug font-semibold wrap-anywhere hover:underline"
          >
            {tool.name}
          </Link>
          {pinned ? (
            <span className="bg-primary/10 text-primary-ink shrink-0 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium">
              Top pick
            </span>
          ) : null}
        </div>
        {tool.tagline ? (
          <p
            title={tool.tagline}
            className="text-muted-foreground truncate text-[0.8125rem]"
          >
            {tool.tagline}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function PinAndRemove({ tool, pinned, onPin, onRemove }: HeadProps) {
  return (
    <>
      <button
        type="button"
        onClick={onPin}
        aria-pressed={pinned}
        aria-label={`Pin ${tool.name} as top pick`}
        title="Marks this tool as your top pick: highlights it and fills the Pinned top pick card."
        className={roundButton}
      >
        <IconPin aria-hidden className="size-4" />
      </button>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          // Gone on the next page, so focus goes to the toolbar.
          data-keep-focus={`remove-${tool.slug}`}
          aria-label={`Remove ${tool.name}`}
          title="Remove tool"
          className={cn(
            roundButton,
            "hover:border-destructive hover:text-destructive",
          )}
        >
          <IconX aria-hidden className="size-4" />
        </button>
      ) : null}
    </>
  );
}

/** A matrix column's head: icon actions, with pin and remove on hover. */
function ColumnHead(props: HeadProps) {
  const { tool, swap, returnTo } = props;
  return (
    <div className="flex flex-col gap-2">
      <div className="group/head relative flex items-center gap-1">
        <ToolTitle {...props} />
        {/* Over the name on hover or focus; always beside it on touch. The
            veil lets clicks through, so the name stays a link. */}
        <div className="bg-secondary/80 pointer-events-none absolute inset-0 flex items-center justify-center gap-2 rounded-lg opacity-0 backdrop-blur-[2px] transition-opacity group-hover/head:opacity-100 focus-within:opacity-100 *:pointer-events-auto pointer-coarse:static pointer-coarse:gap-1 pointer-coarse:bg-transparent pointer-coarse:opacity-100 pointer-coarse:backdrop-blur-none">
          <PinAndRemove {...props} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {swap("px-1.5", <span className={slideLabel}>Swap</span>)}
        <span className="[--card-bookmark:block] [&_button]:border-border [&_button:not([aria-pressed=true])]:bg-card [&_button]:size-7 [&_button]:border">
          <BookmarkButton
            targetType="tool"
            targetId={tool.id}
            returnTo={returnTo}
            iconOnly
            itemName={tool.name}
          />
        </span>
        {tool.visit ? (
          <a
            {...tool.visit}
            target="_blank"
            aria-label={`Visit ${tool.name}`}
            className={cn(
              smallPill,
              "text-foreground hover:bg-highlight hover:text-highlight-foreground hover:border-highlight px-1.5",
            )}
          >
            <IconArrowUpRight aria-hidden className="size-3.5 shrink-0" />
            <span className={slideLabel}>Visit</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** A phone card's head: the same actions, all labelled and in reach. */
function CardHead(props: HeadProps) {
  const { tool, pinned, swap, returnTo } = props;
  return (
    <div
      className={cn(
        "flex flex-col gap-2 p-3",
        pinned ? "bg-primary/5" : "bg-secondary",
      )}
    >
      <div className="flex items-start gap-2">
        <ToolTitle {...props} />
        <div className="flex shrink-0 gap-1">
          <PinAndRemove {...props} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-1">
        {swap("gap-1 px-2", "Swap")}
        <div className="flex items-center gap-1">
          <span className="[&_button]:h-7 [&_button]:gap-1 [&_button]:rounded-chip [&_button]:px-2 [&_button]:text-xs">
            <BookmarkButton
              targetType="tool"
              targetId={tool.id}
              returnTo={returnTo}
            />
          </span>
          {tool.visit ? (
            <a
              {...tool.visit}
              target="_blank"
              aria-label={`Open ${tool.name}`}
              className="bg-highlight text-highlight-foreground hover:bg-highlight-hover inline-flex h-7 items-center gap-1 rounded-chip px-2.5 text-xs font-medium"
            >
              Open
              <IconArrowUpRight aria-hidden className="size-3.5" />
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
