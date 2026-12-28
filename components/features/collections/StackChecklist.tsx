"use client";

import { useState } from "react";

import type { CollectionGuide } from "@/lib/collection-guides";
import { useBrowserValue } from "@/lib/use-browser-value";

function readTicks(storageKey: string): string {
  try {
    return localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
}

/** Unreadable storage starts an empty checklist, nothing more. */
function parseTicks(raw: string, count: number): number[] {
  try {
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) return [];
    return Array.from({ length: count }, (_, i) => i).filter((i) => stored.includes(i));
  } catch {
    return [];
  }
}

/**
 * The first-run checklist on a collection page. Ticks are kept in this
 * browser only, so it works signed out and nothing is sent anywhere.
 */
export function StackChecklist({
  slug,
  title,
  items,
}: { slug: string } & CollectionGuide["checklist"]) {
  const storageKey = `viberation:checklist:${slug}`;
  const stored = useBrowserValue(() => readTicks(storageKey), "[]");
  const [ticked, setTicked] = useState<number[] | null>(null);
  const done = ticked ?? parseTicks(stored, items.length);

  const toggle = (index: number) => {
    const next = done.includes(index)
      ? done.filter((i) => i !== index)
      : [...done, index];
    setTicked(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Private mode or a full quota: the ticks just won't survive a reload.
    }
  };

  return (
    <section
      aria-labelledby="checklist"
      className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-card-sm md:p-card"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-primary font-mono text-xs tracking-wider uppercase">
            First-run checklist
          </p>
          <h2 id="checklist" className="font-heading text-lg leading-snug font-semibold tracking-tight">
            {title}
          </h2>
        </div>
        <p
          aria-live="polite"
          className="bg-primary/10 text-primary-ink shrink-0 rounded-chip px-3 py-1 font-mono text-xs tabular-nums"
        >
          {done.length} of {items.length} done
        </p>
      </div>

      {/* The count above says the same thing in words. */}
      <div aria-hidden className="bg-secondary h-1.5 overflow-hidden rounded-full">
        <div
          className="bg-primary h-full rounded-full transition-[width] motion-reduce:transition-none"
          style={{ width: `${(done.length / items.length) * 100}%` }}
        />
      </div>

      <ol className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={item.label}>
            <label className="bg-secondary border-border hover:border-primary has-focus-visible:ring-ring flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-focus-visible:ring-2">
              <input
                type="checkbox"
                checked={done.includes(i)}
                onChange={() => toggle(i)}
                className="accent-primary mt-0.5 size-4 shrink-0 outline-none"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-[0.8125rem] leading-snug font-medium">
                  {i + 1}. {item.label}
                </span>
                <span className="text-muted-foreground text-[0.8125rem] leading-snug text-pretty">
                  {item.note}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ol>
    </section>
  );
}
