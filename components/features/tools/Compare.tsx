"use client";

import { IconArrowRight, IconArrowsLeftRight, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";

import { COMPARE_MAX } from "@/lib/compare";
import { useBrowserValue } from "@/lib/use-browser-value";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "viberation_compare";

type Picked = { slug: string; name: string };
type CompareState = {
  picked: Picked[];
  toggle: (tool: Picked) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

function readPicked(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

/** Unreadable storage starts an empty pick, nothing more. */
function parsePicked(raw: string): Picked[] {
  try {
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) return [];
    return stored
      .filter(
        (p): p is Picked =>
          typeof p?.slug === "string" && typeof p?.name === "string",
      )
      .slice(0, COMPARE_MAX);
  } catch {
    return [];
  }
}

const CompareContext = createContext<CompareState | null>(null);

/**
 * The tools picked for comparison on the directory (2026-12 listing
 * redesign): up to four, kept in localStorage so the pick survives paging,
 * filtering and a reload. Nothing is sent anywhere until Compare now.
 */
export function CompareProvider({ children }: { children: React.ReactNode }) {
  const stored = useBrowserValue(readPicked, "[]");
  /** Null until the visitor changes the pick on this page. */
  const [changed, setChanged] = useState<Picked[] | null>(null);
  const picked = changed ?? parsePicked(stored);
  const setPicked = (next: (current: Picked[]) => Picked[]) =>
    setChanged((current) => next(current ?? parsePicked(stored)));

  useEffect(() => {
    if (!changed) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(changed));
    } catch {
      // Private mode or a full quota: the pick just won't survive a reload.
    }
  }, [changed]);

  const value: CompareState = {
    picked,
    toggle: (tool) =>
      setPicked((current) =>
        current.some((p) => p.slug === tool.slug)
          ? current.filter((p) => p.slug !== tool.slug)
          : current.length < COMPARE_MAX
            ? [...current, tool]
            : current,
      ),
    remove: (slug) => setPicked((current) => current.filter((p) => p.slug !== slug)),
    clear: () => setChanged([]),
  };

  return (
    <CompareContext value={value}>
      {children}
      <CompareDock />
    </CompareContext>
  );
}

/**
 * The card's compare button, beside the bookmark. The card reads its
 * `data-compare` + `aria-pressed` to draw the selected border.
 */
export function CompareToggle({ slug, name }: Picked) {
  const compare = useContext(CompareContext);
  if (!compare) return null;
  const on = compare.picked.some((p) => p.slug === slug);
  const full = !on && compare.picked.length >= COMPARE_MAX;

  return (
    <button
      type="button"
      data-compare
      aria-pressed={on}
      disabled={full}
      onClick={() => compare.toggle({ slug, name })}
      title={
        on
          ? "Remove from comparison"
          : full
            ? `Compare up to ${COMPARE_MAX} tools`
            : "Add to comparison"
      }
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-chip transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        on
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
      )}
    >
      <IconArrowsLeftRight aria-hidden className="size-4" />
      <span className="sr-only">Compare {name}</span>
    </button>
  );
}

function CompareDock() {
  const compare = useContext(CompareContext);
  if (!compare || compare.picked.length === 0) return null;
  const { picked, remove, clear } = compare;
  const ready = picked.length >= 2;

  return (
    <div
      role="region"
      aria-label="Selected tools for comparison"
      className="bg-foreground text-background fixed bottom-6 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 items-center justify-between gap-3 rounded-chip px-4 py-2 shadow-lg"
    >
      <div className="flex min-w-0 items-center gap-2 overflow-x-auto [scrollbar-width:none]">
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums">
          <IconArrowsLeftRight aria-hidden className="size-4" />
          {picked.length}/{COMPARE_MAX}
        </span>
        {picked.map((p) => (
          <span
            key={p.slug}
            className="bg-background/15 inline-flex shrink-0 items-center gap-1 rounded-chip px-2.5 py-0.5 text-xs font-medium"
          >
            {p.name}
            <button
              type="button"
              onClick={() => remove(p.slug)}
              aria-label={`Remove ${p.name} from comparison`}
              className="rounded-chip hover:opacity-75"
            >
              <IconX aria-hidden className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={clear}
          className="text-background/80 hover:text-background px-2 py-1 text-xs font-medium"
        >
          Clear
        </button>
        {ready ? (
          <Link
            href={`/compare?tools=${picked.map((p) => p.slug).join(",")}`}
            className="bg-highlight text-highlight-foreground inline-flex items-center gap-1 rounded-chip px-4 py-1.5 text-xs font-semibold hover:opacity-90"
          >
            Compare now
            <IconArrowRight aria-hidden className="size-3.5" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            title="Pick at least two tools"
            className="bg-highlight text-highlight-foreground inline-flex items-center gap-1 rounded-chip px-4 py-1.5 text-xs font-semibold opacity-60"
          >
            Compare now
            <IconArrowRight aria-hidden className="size-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}
