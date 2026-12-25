"use client";

import { IconArrowRight, IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { MODULE_ICONS } from "@/components/features/admin/module-icons";
import { Badge } from "@/components/ui/badge";
import { IconTile } from "@/components/ui/icon-tile";
import { Input } from "@/components/ui/input";
import {
  ADMIN_CATEGORIES,
  filterAdminModules,
  type AdminCategory,
  type AdminModule,
} from "@/lib/admin-modules";
import { cn } from "@/lib/utils";

/** A module plus its count chip's text, if it has one. */
export type ModuleCard = AdminModule & { countLabel?: string };

/** The dashboard's searchable, filterable cards. Rendered from the registry. */
export function ModuleGrid({ modules }: { modules: ModuleCard[] }) {
  const [category, setCategory] = useState<AdminCategory | "all">("all");
  const [query, setQuery] = useState("");
  const shown = filterAdminModules(modules, category, query);

  const chips = [
    { id: "all" as const, label: `All (${modules.length})` },
    // A category with nothing in it for this role gets no chip.
    ...ADMIN_CATEGORIES.filter(({ id }) => modules.some((m) => m.category === id)),
  ];

  return (
    <section aria-label="Sections" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full @2xl:w-72">
          <IconSearch
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
          />
          <Input
            type="search"
            aria-label="Filter sections"
            placeholder="Search sections..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 rounded-chip pl-10"
          />
        </div>
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-1.5">
          {chips.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
              className={cn(
                "focus-visible:ring-ring/50 h-8 rounded-chip border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-3",
                category === id
                  ? "bg-primary border-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <ul className="grid gap-gutter-sm @2xl:grid-cols-2">
          {shown.map((module) => (
            <li key={module.id}>
              <ModuleCardView module={module} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground rounded-2xl border border-dashed p-6 text-sm">
          No section matches that. Try another word or category.
        </p>
      )}
    </section>
  );
}

function ModuleCardView({ module }: { module: ModuleCard }) {
  const Icon = MODULE_ICONS[module.id];
  const category = ADMIN_CATEGORIES.find(({ id }) => id === module.category)?.label;
  const frame = "bg-card flex h-full flex-col justify-between gap-gutter-sm rounded-2xl border p-card";

  const body = (
    <>
      <div>
        <div className="flex items-center justify-between gap-2">
          <IconTile className={module.href ? undefined : "bg-secondary text-muted-foreground"}>
            <Icon aria-hidden className="size-5" />
          </IconTile>
          {module.countLabel ? (
            <Badge variant="outline" className="text-muted-foreground font-mono tabular-nums">
              {module.countLabel}
            </Badge>
          ) : null}
        </div>
        <h2 className="font-heading mt-3 text-lg font-semibold tracking-tight">{module.title}</h2>
        <p className="text-muted-foreground mt-1 text-sm leading-relaxed text-pretty">
          {module.blurb}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs font-medium">
        <span className="text-muted-foreground">{category}</span>
        {module.href ? (
          <span className="text-primary inline-flex items-center gap-1">
            {module.action}
            <IconArrowRight aria-hidden className="size-3.5" />
          </span>
        ) : (
          <span className="text-muted-foreground">Planned</span>
        )}
      </div>
    </>
  );

  return module.href ? (
    <Link
      href={module.href}
      className={cn(
        frame,
        "hover:border-primary focus-visible:ring-ring/50 transition-colors outline-none focus-visible:ring-3",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cn(frame, "border-dashed")}>{body}</div>
  );
}
