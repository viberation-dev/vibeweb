"use client";

import Link from "next/link";
import { useState } from "react";

import { choiceClass } from "@/components/features/resource/pill";
import { CategoryIcon } from "@/components/features/tools/CategoryIcon";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { CATEGORY_BLURBS, type ToolCategory } from "@/lib/tool-categories";
import type { ToolLink } from "@/lib/tool-links";
import { cn } from "@/lib/utils";

/** "Pairs well with", one card per category, with the design's filter pills. */
export function EcosystemGrid({
  groups,
}: {
  groups: { category: ToolCategory; label: string; links: ToolLink[] }[];
}) {
  const [active, setActive] = useState<ToolCategory | "all">("all");
  const shown =
    active === "all" ? groups : groups.filter((g) => g.category === active);
  const pill = (on: boolean) =>
    cn(choiceClass(on), "text-[0.6875rem]");

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-lg font-semibold">
            Ecosystem: pairs well with
          </h3>
          <p className="text-muted-foreground text-[0.8125rem]">
            Filter by category or browse every pairing across the stack.
          </p>
        </div>
        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap gap-1"
        >
          <button
            type="button"
            aria-pressed={active === "all"}
            onClick={() => setActive("all")}
            className={pill(active === "all")}
          >
            All ({groups.length})
          </button>
          {groups.map((g) => (
            <button
              key={g.category}
              type="button"
              aria-pressed={active === g.category}
              onClick={() => setActive(g.category)}
              className={pill(active === g.category)}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-gutter-sm md:gap-gutter md:grid-cols-2 lg:grid-cols-3">
        {shown.map((g) => (
          <li
            key={g.category}
            className="bg-card border-border flex flex-col gap-2 rounded-2xl border p-card-sm md:gap-gutter-sm md:p-card"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                  <CategoryIcon category={g.category} className="size-5" />
                </span>
                <h4 className="font-heading font-semibold">{g.label}</h4>
              </div>
              <span className="bg-secondary text-muted-foreground rounded-sm px-2 py-0.5 text-[0.6875rem] leading-4 font-medium tabular-nums">
                {g.links.length} {g.links.length === 1 ? "pairing" : "pairings"}
              </span>
            </div>
            <p className="text-muted-foreground text-[0.8125rem] leading-[1.125rem]">
              {CATEGORY_BLURBS[g.category]}
            </p>
            <ul className="flex flex-wrap gap-1">
              {g.links.map((link) => (
                <li key={link.tool.slug} className="max-w-full">
                  <Link
                    href={`/tools/${link.tool.slug}`}
                    title={link.note ?? undefined}
                    className="bg-secondary border-border hover:border-primary inline-flex max-w-full items-center gap-1.5 rounded-chip border px-2 py-0.5 text-[0.6875rem] leading-4 font-medium transition-colors md:px-3 md:py-1"
                  >
                    <span className="text-primary flex size-4 shrink-0 items-center justify-center rounded-sm has-[img]:bg-white">
                      <ToolIcon tool={link.tool} className="size-3.5" />
                    </span>
                    <span className="truncate">{link.tool.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
