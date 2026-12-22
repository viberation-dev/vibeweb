"use client";

import {
  IconBrandGithub,
  IconBulb,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClipboardText,
  IconCode,
  IconDatabase,
  IconFileText,
  IconForms,
  IconLayoutGrid,
  IconListCheck,
  IconPalette,
  IconPlug,
  IconPointer,
  IconRocket,
  IconSearch,
  IconSettings,
  IconSitemap,
  IconStack2,
  IconTable,
  IconWorld,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { walkthroughHref, type WalkthroughProgressSummary } from "@/lib/walkthroughs";

export type StepperStep = {
  key: string;
  title: string;
  intro?: string;
  /** Ticked / total for this step's checklist. */
  done: number;
  total: number;
};

type Props = {
  slug: string;
  steps: StepperStep[];
  currentIndex: number;
  progress: WalkthroughProgressSummary;
};

/*
 * Steps carry no icon field, so the card picks one from the title's first
 * matching word. ponytail: keyword map; add an `icon` to the step schema if
 * authors need to choose.
 */
const STEP_ICONS: [RegExp, Icon][] = [
  [/research/i, IconSearch],
  [/review/i, IconListCheck],
  [/idea|plan/i, IconBulb],
  [/brief/i, IconClipboardText],
  [/blueprint|sitemap/i, IconSitemap],
  [/copy|content/i, IconFileText],
  [/design/i, IconPalette],
  [/behaviou?r/i, IconPointer],
  [/form/i, IconForms],
  [/setup|project/i, IconSettings],
  [/stack/i, IconStack2],
  [/github/i, IconBrandGithub],
  [/table/i, IconTable],
  [/database/i, IconDatabase],
  [/connect/i, IconPlug],
  [/build|code/i, IconCode],
  [/deploy|launch|go live/i, IconRocket],
  [/live|domain/i, IconWorld],
];
const stepIcon = (title: string): Icon =>
  STEP_ICONS.find(([re]) => re.test(title))?.[1] ?? IconLayoutGrid;

/** Up to this many steps share the width; past it the row scrolls sideways. */
const FIT = 5;

/**
 * Node track + step cards (walkthrough redesign).
 *
 * Every step is a link, not a gate: this is a guide, not an exam. The track
 * above the cards is step position; the "N of M tasks done" text is work
 * actually ticked. Past five steps the cards keep a fixed width and the rail
 * scrolls, with arrow buttons that only show when there is overflow.
 */
export function WalkthroughStepper({ slug, steps, currentIndex, progress }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<{ overflow: boolean; start: boolean; end: boolean }>({
    overflow: false,
    start: true,
    end: true,
  });

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    setEdges({
      overflow: el.scrollWidth > el.clientWidth + 4,
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    el.querySelector<HTMLElement>('[aria-current="step"]')?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [measure, currentIndex]);

  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * 240, behavior: "smooth" });

  const wide = steps.length > FIT;
  const inset = `${100 / (steps.length * 2)}%`;
  const fill = steps.length > 1 ? (currentIndex / (steps.length - 1)) * 100 : 0;
  const columns = {
    gridTemplateColumns: `repeat(${steps.length}, minmax(${wide ? "216px" : "0"}, 1fr))`,
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
        <span className="tabular-nums">
          Step {currentIndex + 1} of {steps.length} · {steps[currentIndex]?.title}
        </span>
        <div className="flex items-center gap-2">
          {progress.total > 0 ? (
            <span className="tabular-nums">
              {progress.done} of {progress.total} tasks done
            </span>
          ) : null}
          {edges.overflow ? (
            <div className="hidden items-center gap-1 md:inline-flex">
              {([-1, 1] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => scroll(dir)}
                  disabled={dir === -1 ? edges.start : edges.end}
                  aria-label={dir === -1 ? "Scroll steps left" : "Scroll steps right"}
                  className="bg-card text-foreground hover:border-primary flex size-7 items-center justify-center rounded-full border transition-colors disabled:opacity-40"
                >
                  {dir === -1 ? (
                    <IconChevronLeft aria-hidden className="size-4" />
                  ) : (
                    <IconChevronRight aria-hidden className="size-4" />
                  )}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div ref={rail} onScroll={measure} className="pb-1 [scrollbar-width:none] md:overflow-x-auto md:scroll-smooth [&::-webkit-scrollbar]:hidden">
        <div
          className={cn("flex flex-col gap-2", wide && "md:w-(--rail-w)")}
          // Fixed card width once the steps outgrow the row; w-max would size to the longest intro.
          style={{ "--rail-w": `max(100%, ${steps.length * 216 + (steps.length - 1) * 8}px)` } as React.CSSProperties}
        >
          {/* Node track (desktop) */}
          <div className="relative hidden md:block">
            <div
              aria-hidden
              className="bg-border absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full"
              style={{ left: inset, right: inset }}
            >
              <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${fill}%` }} />
            </div>
            <div className="relative z-10 grid gap-2" style={columns}>
              {steps.map((step, index) => {
                const current = index === currentIndex;
                const filled = current || index < currentIndex || (step.total > 0 && step.done === step.total);
                return (
                  <div key={step.key} className="flex justify-center">
                    <Link
                      href={walkthroughHref(slug, index)}
                      tabIndex={-1}
                      aria-hidden
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full font-mono text-xs tabular-nums transition-colors",
                        filled
                          ? "bg-primary text-primary-foreground"
                          : "bg-card text-muted-foreground hover:border-primary border",
                        current && "ring-primary/15 ring-4",
                      )}
                    >
                      {step.total > 0 && step.done === step.total ? (
                        <IconCheck className="size-4" />
                      ) : (
                        String(index + 1).padStart(2, "0")
                      )}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step cards */}
          <nav aria-label="Walkthrough steps">
            <ol className="grid grid-cols-1 items-stretch gap-2 md:[grid-template-columns:var(--cols)]" style={{ "--cols": columns.gridTemplateColumns } as React.CSSProperties}>
              {steps.map((step, index) => {
                const current = index === currentIndex;
                const complete = step.total > 0 && step.done === step.total;
                return (
                  <li key={step.key} className="md:h-full">
                    <Link
                      href={walkthroughHref(slug, index)}
                      aria-current={current ? "step" : undefined}
                      className={cn(
                        "bg-card focus-visible:outline-ring flex h-full gap-2 rounded-xl border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 md:flex-col md:p-4",
                        current
                          ? "border-primary ring-primary/25 flex-col ring-1"
                          : "hover:border-primary flex-row items-center md:items-stretch",
                      )}
                    >
                      <div className={cn("flex items-center justify-between gap-2 md:w-full", current ? "w-full" : "shrink-0")}>
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center text-xs font-semibold tabular-nums",
                            "rounded-full md:rounded-lg",
                            current
                              ? "bg-primary text-primary-foreground"
                              : complete
                                ? "bg-success/15 text-success"
                                : "bg-muted text-muted-foreground",
                          )}
                        >
                          {(() => {
                            const StepIcon = complete && !current ? IconCheck : stepIcon(step.title);
                            return <StepIcon aria-hidden className="size-[18px]" />;
                          })()}
                        </span>
                        {step.total > 0 ? (
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                              current ? "inline-flex" : "hidden md:inline-flex",
                              complete
                                ? "bg-success/15 text-success"
                                : current
                                  ? "bg-secondary text-secondary-foreground"
                                  : "bg-muted text-muted-foreground",
                            )}
                          >
                            {step.done}/{step.total}
                          </span>
                        ) : null}
                      </div>
                      <div
                        className={cn(
                          "flex min-w-0 md:w-full md:flex-col md:items-stretch md:gap-0.5",
                          current ? "flex-col gap-0.5" : "flex-1 flex-row items-center gap-1.5",
                        )}
                      >
                        <span className="text-muted-foreground shrink-0 text-[11px] font-medium tracking-wider uppercase">
                          Step {index + 1}
                          {/* Mobile rows read "Step 2 · Blueprint" on one line. */}
                          {current ? null : (
                            <span aria-hidden className="ml-1.5 md:hidden">
                              ·
                            </span>
                          )}
                        </span>
                        <span className="font-heading truncate font-semibold">{step.title}</span>
                        {step.intro ? (
                          <span
                            className={cn(
                              "text-muted-foreground line-clamp-2 text-[13px] leading-snug",
                              !current && "hidden md:block",
                            )}
                          >
                            {step.intro}
                          </span>
                        ) : null}
                      </div>
                      {current ? null : (
                        <span className="flex shrink-0 items-center gap-2 md:hidden">
                          {step.total > 0 ? (
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                                complete ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
                              )}
                            >
                              {step.done}/{step.total}
                            </span>
                          ) : null}
                          <IconChevronDown aria-hidden className="text-muted-foreground size-4" />
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </div>
    </div>
  );
}
