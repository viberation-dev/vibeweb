import { IconArrowLeft, IconCircleCheck, type Icon } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Tab = {
  label: string;
  /** Empty for the row being edited: that tab is this page. */
  href: string;
  icon: Icon;
  active: boolean;
};

/**
 * The frame around a staff list and its editor: title, figures and tabs. The
 * tabs are real routes, so an open row has its own address.
 */
export function EditorShell({
  title,
  blurb,
  synced,
  status = `${synced} synced`,
  actions,
  stats,
  tabs,
  children,
}: {
  title: string;
  blurb: string;
  actions: ReactNode;
  /** `Stat`s, four across. */
  stats: ReactNode;
  tabs: Tab[];
  children: ReactNode;
} & (
  | {
      /** "13 collections", for the chip at the top. */
      synced: string;
      status?: undefined;
    }
  | {
      synced?: undefined;
      /** The whole chip, when "synced" is not what it should say. */
      status: string;
    }
)) {
  return (
    <main>
      <div className="bg-secondary/60 border-b">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-[clamp(1.25rem,4vw,2.5rem)] py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/admin"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium"
            >
              <IconArrowLeft aria-hidden className="size-4" />
              Back to dashboard
            </Link>
            <span className="bg-card text-muted-foreground inline-flex items-center gap-1.5 rounded-chip border px-3 py-1 text-xs font-medium">
              <IconCircleCheck aria-hidden className="text-success size-4" />
              {status}
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-heading text-3xl font-bold tracking-[-0.04em] md:text-[2.5rem] md:leading-tight">
                {title}
              </h1>
              <p className="text-muted-foreground mt-1 max-w-2xl text-pretty">{blurb}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{stats}</dl>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-[clamp(1.25rem,4vw,2.5rem)] pt-6 pb-24">
        <nav
          aria-label={`${title} sections`}
          className="bg-secondary inline-flex w-fit gap-1 rounded-chip border p-1"
        >
          {tabs.map(({ label, href, icon: TabIcon, active }) => {
            const className = cn(
              "inline-flex items-center gap-1.5 rounded-chip px-4 py-1.5 text-sm font-medium transition-colors [&_svg]:size-[17px]",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            );
            // The row being edited is this page, so its tab links nowhere.
            return href ? (
              <Link key={label} href={href} aria-current={active ? "page" : undefined} className={className}>
                <TabIcon aria-hidden />
                {label}
              </Link>
            ) : (
              <span key={label} aria-current="page" className={className}>
                <TabIcon aria-hidden />
                {label}
              </span>
            );
          })}
        </nav>
        {children}
      </div>
    </main>
  );
}
