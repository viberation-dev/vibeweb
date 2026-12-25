import Link from "next/link";

import { MODULE_ICONS } from "@/components/features/admin/module-icons";
import type { AdminModuleId } from "@/lib/admin-modules";
import { formatCount } from "@/lib/plural";

export type StatTile = {
  label: string;
  /** Null is a failed read, shown as a dash rather than a wrong zero. */
  value: number | null;
  hint?: string;
  icon: AdminModuleId;
  href: string;
};

/** The numbers across the top of the dashboard. */
export function StatTiles({ tiles }: { tiles: StatTile[] }) {
  return (
    <ul className="grid grid-cols-2 gap-gutter-sm @4xl:grid-cols-4">
      {tiles.map(({ label, value, hint, icon, href }) => {
        const Icon = MODULE_ICONS[icon];
        return (
          <li key={label}>
            <Link
              href={href}
              className="bg-card hover:border-primary focus-visible:ring-ring/50 flex h-full flex-col gap-1 rounded-2xl border p-card-sm transition-colors outline-none focus-visible:ring-3"
            >
              <span className="text-muted-foreground flex items-center justify-between gap-2 text-xs font-medium">
                {label}
                <Icon aria-hidden className="text-primary size-4.5" />
              </span>
              <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-heading text-2xl font-semibold tabular-nums">
                  {value === null ? "–" : formatCount(value)}
                </span>
                {hint ? (
                  <span className="text-muted-foreground font-mono text-[0.6875rem]">{hint}</span>
                ) : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
