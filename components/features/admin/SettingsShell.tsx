"use client";

import {
  IconAdjustments,
  IconArrowLeft,
  IconPalette,
  IconWorldSearch,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import {
  settingsChipActiveClass,
  settingsChipClass,
  settingsChipSoonClass,
} from "./settings-styles";

/**
 * The areas of site settings. Each live one is a real route, so it has its
 * own URL, its own queries and its own save. To add an area, add its page
 * and give it an `href` here; without one it shows as "Soon".
 */
const SETTINGS_AREAS = [
  { id: "design", label: "Design & Style", icon: IconPalette, href: "/admin/settings" },
  {
    id: "badges",
    label: "Badges & Ad Slots",
    icon: IconAdjustments,
    href: "/admin/settings/badges",
  },
  { id: "seo", label: "SEO & Indexing", icon: IconWorldSearch },
] as const satisfies readonly { id: string; label: string; icon: Icon; href?: string }[];

export type SettingsAreaId = (typeof SETTINGS_AREAS)[number]["id"];

export function SoonLabel() {
  return <span className="text-[0.6875rem] opacity-80">Soon</span>;
}

type Props = {
  area: SettingsAreaId;
  description: string;
  /** Top right: the save status. */
  status?: ReactNode;
  /** Beside the title: this area's own buttons. */
  actions?: ReactNode;
  /** Asks before an area link drops edits that are not saved. */
  unsaved?: boolean;
  children: ReactNode;
};

/** The frame every settings area sits in: title band, area links, content. */
export function SettingsShell({
  area,
  description,
  status,
  actions,
  unsaved = false,
  children,
}: Props) {
  return (
    <main>
      <header className="bg-secondary border-b">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-[clamp(1rem,3vw,1.5rem)] py-6">
          <div className="flex min-h-7 flex-wrap items-center justify-between gap-3">
            <Link
              href="/admin"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium"
            >
              <IconArrowLeft aria-hidden className="size-4" />
              Back to staff area
            </Link>
            {status}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h1 className="font-heading text-3xl font-bold tracking-[-0.03em] sm:text-[2.5rem] sm:leading-[1.15]">
                Site settings
              </h1>
              <p className="text-muted-foreground max-w-2xl">{description}</p>
            </div>
            {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
          </div>

          <nav aria-label="Settings areas" className="flex flex-wrap gap-2">
            {SETTINGS_AREAS.map((item) => {
              const AreaIcon = item.icon;
              if (!("href" in item)) {
                return (
                  <span key={item.id} className={cn(settingsChipClass, settingsChipSoonClass)}>
                    <AreaIcon aria-hidden />
                    {item.label}
                    <SoonLabel />
                  </span>
                );
              }
              const active = item.id === area;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={(event) => {
                    if (
                      unsaved &&
                      !active &&
                      !window.confirm("Leave without saving your changes?")
                    ) {
                      event.preventDefault();
                    }
                  }}
                  className={cn(
                    settingsChipClass,
                    active ? settingsChipActiveClass : "hover:text-foreground hover:bg-muted",
                  )}
                >
                  <AreaIcon aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="@container mx-auto w-full max-w-7xl px-[clamp(1rem,3vw,1.5rem)] py-6">
        {children}
      </div>
    </main>
  );
}
