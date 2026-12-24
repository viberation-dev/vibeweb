"use client";

import {
  IconChevronDown,
  IconHistory,
  IconStarFilled,
} from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import {
  MODEL_TIERS,
  MODEL_USE_CASES,
  type ModelTier,
  type ModelUseCase,
} from "@/lib/model-facts";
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

/**
 * "What are you building right now?", the tier filter and the model cards
 * (2026-12 tool page redesign).
 *
 * Every task and card is a link, so a model keeps its shareable URL and the
 * inspector beside it renders on the server, as before (VIB-107). Only the
 * tier filter and the older-models fold are client state.
 */
export function ModelBrowser({
  familyName,
  models,
  selectedId,
  useCase,
  recommendations,
  basePath,
}: {
  familyName: string;
  models: BrowserModel[];
  selectedId: string;
  useCase: ModelUseCase;
  recommendations: Record<ModelUseCase, string>;
  basePath: string;
}) {
  const [tier, setTier] = useState<ModelTier | "all">("all");
  const recommendedId = recommendations[useCase];
  const selectedIsOlder = models.some((m) => m.id === selectedId && m.older);
  const [olderOpen, setOlderOpen] = useState(selectedIsOlder);

  const href = (modelId: string, task: ModelUseCase) =>
    `${basePath}?model=${encodeURIComponent(modelId)}${task === "fullstack" ? "" : `&for=${task}`}`;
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
          href={href(m.id, useCase)}
          scroll={false}
          aria-current={active ? "true" : undefined}
          className={cn(
            "flex h-full flex-col justify-between gap-2 rounded-xl border p-card-sm transition-colors",
            active
              ? "bg-primary/5 border-primary"
              : "bg-card border-border hover:border-primary",
          )}
        >
          <span className="flex flex-col gap-1">
            <span className="flex items-start justify-between gap-2">
              <span className="font-heading font-semibold">{m.name}</span>
              <span
                className={cn(
                  "shrink-0 rounded-sm px-2 py-0.5 text-[0.6875rem] font-medium",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                {m.tier}
              </span>
            </span>
            {m.id === recommendedId ? (
              <span className="bg-highlight text-highlight-foreground inline-flex w-fit items-center gap-1 rounded-sm px-2 py-0.5 text-[0.6875rem] font-medium">
                <IconStarFilled aria-hidden className="size-3" />
                Recommended
              </span>
            ) : null}
          </span>
          <span className="text-muted-foreground text-sm">{m.best}</span>
          <span className="border-border flex items-center justify-between gap-2 border-t pt-2 text-xs tabular-nums">
            <span>{m.context ?? ""}</span>
            <span>{m.price ?? ""}</span>
          </span>
        </Link>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card border-border flex flex-col gap-gutter rounded-2xl border p-card-md md:p-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold">
              What are you building right now?
            </h2>
            <p className="text-muted-foreground text-sm">
              Pick a task to highlight the best-fit model with a recommendation
              badge.
            </p>
          </div>
          <span className="bg-primary/10 text-primary rounded-chip px-3 py-1 text-xs font-medium tabular-nums">
            {models.length} {models.length === 1 ? "model" : "models"} in family
          </span>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODEL_USE_CASES.map((task) => {
            const on = task.id === useCase;
            return (
              <li key={task.id}>
                <Link
                  href={href(recommendations[task.id], task.id)}
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "block h-full rounded-xl border p-3 text-sm transition-colors",
                    on
                      ? "bg-primary/5 border-primary text-primary"
                      : "bg-secondary border-border hover:border-primary",
                  )}
                >
                  <span className="block font-medium">{task.label}</span>
                  <span
                    className={cn(
                      "block",
                      on ? "text-primary/80" : "text-muted-foreground",
                    )}
                  >
                    {task.hint}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading text-lg font-semibold">
            All {familyName} models
          </h3>
          <div
            role="group"
            aria-label="Filter by tier"
            className="flex flex-wrap gap-1.5"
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
                  className={cn(
                    "rounded-chip border px-3 py-1 text-xs font-medium transition-colors",
                    tier === t
                      ? "bg-primary border-primary text-primary-foreground"
                      : "bg-card border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t === "all" ? `All (${count})` : t}
                </button>
              );
            })}
          </div>
        </div>

        {current.length ? (
          <ul className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
            {current.map(card)}
          </ul>
        ) : null}

        {older.length ? (
          <div className="border-border flex flex-col gap-3 border-t pt-3">
            <button
              type="button"
              aria-expanded={olderOpen}
              onClick={() => setOlderOpen(!olderOpen)}
              className="bg-card border-border hover:border-primary flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium"
            >
              <span className="flex items-center gap-2">
                <IconHistory aria-hidden className="size-4" />
                Older models ({older.length})
              </span>
              <IconChevronDown
                aria-hidden
                className={cn(
                  "size-4 transition-transform",
                  olderOpen && "rotate-180",
                )}
              />
            </button>
            {olderOpen ? (
              <ul className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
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
    </div>
  );
}
