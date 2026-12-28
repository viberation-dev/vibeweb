"use client";

import {
  IconChevronDown,
  IconHistory,
  IconStar,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { choiceClass } from "@/components/features/resource/pill";
import {
  MODEL_TIERS,
  MODEL_USE_CASES,
  type ModelTier,
  type ModelUseCase,
} from "@/lib/model-facts";
import { toolPagePath } from "@/lib/tools-url";
import { cn } from "@/lib/utils";

export type BrowserModel = {
  id: string;
  name: string;
  tier: ModelTier;
  best: string;
  /** "1M ctx", or null when OpenRouter does not say. */
  context: string | null;
  /** "$2.00 in · $10.00 out", or null. */
  price: string | null;
  older: boolean;
};

type Shared = {
  useCase: ModelUseCase;
  recommendations: Record<ModelUseCase, string>;
  basePath: string;
};

const modelLink = (basePath: string, modelId: string, task: ModelUseCase) =>
  `${basePath}?model=${encodeURIComponent(modelId)}${task === "fullstack" ? "" : `&for=${task}`}`;

/**
 * Props for a link to a model pick.
 *
 * Next has the plain tool page already and takes a pick's ?model= URL for a
 * page of the same shape, which the rewrite makes wrong. It recovers from one
 * wrong guess, but a second pick before the first settles makes two in a row,
 * and then it reloads the whole page (16.5.3, dispatchRetryDueToTreeMismatch).
 * So a click goes to the address the rewrite points at, where there is nothing
 * to guess, and ModelList puts the ?model= URL back. The link itself keeps
 * that URL for copying, new tabs and readers without JavaScript.
 */
function usePickLink(basePath: string) {
  const router = useRouter();
  return (modelId: string, task: ModelUseCase) => {
    const path = toolPagePath(basePath, modelId, task === "fullstack" ? undefined : task);
    return {
      href: modelLink(basePath, modelId, task),
      scroll: false,
      // Loading the ?model= URL ahead would not help a click that goes elsewhere.
      prefetch: false,
      onPointerEnter: () => router.prefetch(path),
      onFocus: () => router.prefetch(path),
      onNavigate: (event: { preventDefault: () => void }) => {
        event.preventDefault();
        router.push(path, { scroll: false });
      },
    };
  };
}

/**
 * "What are you building right now?" (2026-12 tool page redesign). Every
 * task is a link, so a recommendation has a shareable URL and the inspector
 * renders on the server (VIB-107).
 */
export function TaskPicker({
  modelCount,
  maxContext,
  useCase,
  recommendations,
  basePath,
}: Shared & {
  modelCount: number;
  /** The lineup's biggest window, "2M". Null when OpenRouter does not say. */
  maxContext: string | null;
}) {
  const pickLink = usePickLink(basePath);
  return (
    <div className="bg-card border-border flex flex-col gap-gutter-sm rounded-2xl border p-[calc(var(--card-pad)/2)] md:p-card">
      <div className="flex items-start justify-between gap-2 md:items-center">
        <div>
          <h2 className="font-heading text-lg font-semibold md:text-[1.375rem] md:leading-7">
            What are you building<span className="hidden md:inline"> right now</span>?
          </h2>
          <p className="text-muted-foreground text-[0.8125rem] md:text-sm">
            Pick a task to highlight the best-fit model
            <span className="hidden md:inline"> with a recommendation badge</span>.
          </p>
        </div>
        <span className="bg-primary/10 text-primary-ink shrink-0 rounded-chip px-2 py-0.5 text-[0.6875rem] font-medium tabular-nums md:px-3 md:py-1">
          {modelCount} {modelCount === 1 ? "model" : "models"}
          <span className="hidden md:inline"> in family</span>
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4 sm:gap-2">
        {MODEL_USE_CASES.map((task) => {
          const on = task.id === useCase;
          return (
            <li key={task.id}>
              <Link
                {...pickLink(recommendations[task.id], task.id)}
                data-keep-focus={`task-${task.id}`}
                aria-current={on ? "true" : undefined}
                className={cn(
                  "block h-full rounded-xl border p-2 transition-colors md:p-3",
                  on
                    ? "bg-primary/10 border-primary"
                    : "bg-secondary border-border hover:border-primary",
                )}
              >
                <span
                  className={cn(
                    "block text-xs font-medium",
                    on && "text-primary-ink",
                  )}
                >
                  {task.label}
                </span>
                <span className="text-muted-foreground block text-[0.8125rem] leading-[1.125rem]">
                  {task.id === "refactor" && maxContext
                    ? `${maxContext}-token reasoning`
                    : task.hint}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The family's model cards. Each is a link, as above; only the tier filter
 * and the older-models fold are client state.
 */
export function ModelList({
  familyName,
  models,
  selectedId,
  useCase,
  recommendations,
  basePath,
}: Shared & {
  familyName: string;
  models: BrowserModel[];
  selectedId: string;
}) {
  const pickLink = usePickLink(basePath);
  useEffect(() => {
    if (window.location.pathname.startsWith(`${basePath}/directory/`)) {
      window.history.replaceState(null, "", modelLink(basePath, selectedId, useCase));
    }
  }, [basePath, selectedId, useCase]);
  const [tier, setTier] = useState<ModelTier | "all">("all");
  const recommendedId = recommendations[useCase];
  const selectedIsOlder = models.some((m) => m.id === selectedId && m.older);
  const [olderOpen, setOlderOpen] = useState(selectedIsOlder);

  const shown = tier === "all" ? models : models.filter((m) => m.tier === tier);
  const current = shown.filter((m) => !m.older);
  const older = shown.filter((m) => m.older);
  const counts = new Map(
    MODEL_TIERS.map((t) => [t, models.filter((m) => m.tier === t).length]),
  );

  const card = (m: BrowserModel) => {
    const active = m.id === selectedId;
    return (
      <li key={m.id}>
        <Link
          {...pickLink(m.id, useCase)}
          data-keep-focus={`model-${m.id}`}
          aria-current={active ? "true" : undefined}
          className={cn(
            "flex h-full flex-col justify-between gap-1 rounded-2xl border p-[calc(var(--card-pad)/2)] sm:gap-2 sm:p-card-sm transition-colors",
            active
              ? "bg-primary/[0.07] border-primary"
              : "bg-card border-border hover:border-primary",
          )}
        >
          <span className="flex items-start justify-between gap-2">
            {/* The badge sits beside the name on phones, under it from sm. */}
            <span className="flex min-w-0 flex-wrap items-center gap-1 sm:flex-col sm:items-start">
              <span className="font-heading leading-[1.375rem] font-semibold">
                {m.name}
              </span>
              {m.id === recommendedId ? (
                <span className="bg-highlight text-highlight-foreground inline-flex w-fit items-center gap-1 rounded-sm px-1 py-0.5 text-[0.6875rem] leading-4 font-medium sm:px-2">
                  <IconStar aria-hidden className="size-3" />
                  <span className="sm:hidden">Pick</span>
                  <span className="hidden sm:inline">Recommended</span>
                </span>
              ) : null}
            </span>
            <span
              className={cn(
                "shrink-0 rounded-sm px-2 py-0.5 text-[0.6875rem] leading-4 font-medium",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground",
              )}
            >
              {m.tier}
            </span>
          </span>
          <span className="text-muted-foreground text-[0.8125rem] leading-[1.125rem]">{m.best}</span>
          <span className="border-border flex items-center justify-between gap-2 border-t pt-1 text-[0.6875rem] leading-4 font-medium tabular-nums">
            <span>{m.context ?? ""}</span>
            <span>{m.price ?? ""}</span>
          </span>
        </Link>
      </li>
    );
  };

  return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-lg font-semibold">
            All {familyName} models
          </h3>
          <div
            role="group"
            aria-label="Filter by tier"
            className="flex flex-wrap gap-1"
          >
            {(["all", ...MODEL_TIERS] as const).map((t) => {
              const count = t === "all" ? models.length : counts.get(t);
              if (t !== "all" && !count) return null;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tier === t}
                  onClick={() => setTier(t)}
                  className={cn(choiceClass(tier === t), "text-[0.6875rem]")}
                >
                  {t === "all" ? `All (${count})` : t}
                </button>
              );
            })}
          </div>
        </div>

        {current.length ? (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-gutter-sm">
            {current.map(card)}
          </ul>
        ) : null}

        {older.length ? (
          <div className="border-border flex flex-col gap-2 border-t pt-2 sm:gap-3">
            <button
              type="button"
              aria-expanded={olderOpen}
              onClick={() => setOlderOpen(!olderOpen)}
              className="bg-card border-border hover:border-primary flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-xs font-medium transition-colors sm:px-4 sm:py-3"
            >
              <span className="flex items-center gap-2">
                <IconHistory
                  aria-hidden
                  className="text-muted-foreground size-4.5"
                />
                Older models ({older.length})
              </span>
              <IconChevronDown
                aria-hidden
                className={cn(
                  "text-muted-foreground size-4.5 transition-transform",
                  olderOpen && "rotate-180",
                )}
              />
            </button>
            {olderOpen ? (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-gutter-sm">
                {older.map(card)}
              </ul>
            ) : null}
          </div>
        ) : null}

        {shown.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No {tier} models in this family.
          </p>
        ) : null}
      </div>
  );
}
