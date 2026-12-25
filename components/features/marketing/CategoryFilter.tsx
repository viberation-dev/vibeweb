"use client";

import { useState, type ReactNode } from "react";

import { choiceClass } from "@/components/features/resource/pill";
import type { LandingGroup } from "@/lib/landing";

/**
 * The homepage directory's pills. The tiles and spotlights are drawn on the
 * server and handed in, so this ships only the switching.
 */
export function CategoryFilter({
  groups,
  tiles,
}: {
  groups: { id: LandingGroup; label: string; spotlight: ReactNode }[];
  tiles: { key: string; group: LandingGroup; node: ReactNode }[];
}) {
  const [active, setActive] = useState<LandingGroup | "all">("all");

  return (
    <div className="bg-secondary border-border flex h-full flex-col gap-gutter rounded-2xl border p-card-sm md:p-card">
      <div
        role="group"
        aria-label="Filter categories"
        className="flex flex-wrap gap-1.5"
      >
        {[{ id: "all" as const, label: "All" }, ...groups].map((group) => (
          <button
            key={group.id}
            type="button"
            aria-pressed={active === group.id}
            onClick={() => setActive(group.id)}
            className={choiceClass(active === group.id)}
          >
            {group.label}
          </button>
        ))}
      </div>

      <ul
        className={`grid grid-cols-2 gap-gutter-sm md:grid-cols-3 ${active === "all" ? "flex-1 md:auto-rows-fr" : ""}`}
      >
        {tiles.map((tile) => (
          <li
            key={tile.key}
            hidden={active !== "all" && tile.group !== active}
          >
            {tile.node}
          </li>
        ))}
      </ul>

      {groups.map((group) => (
        <div
          key={group.id}
          hidden={active !== group.id}
          className="border-border flex flex-1 flex-col gap-gutter border-t pt-4"
        >
          {group.spotlight}
        </div>
      ))}
    </div>
  );
}
