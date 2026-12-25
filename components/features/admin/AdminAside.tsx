import { IconArrowUpRight } from "@tabler/icons-react";
import Link from "next/link";

import type { ActivityItem } from "@/lib/queries/admin-overview";
import { timeAgo } from "@/lib/time-ago";

/** Public pages staff check after an edit. The files open as plain documents. */
const DESTINATIONS = [
  { href: "/tools", label: "Directory" },
  { href: "/learn", label: "Learn hub" },
  { href: "/compare", label: "Comparisons" },
  { href: "/walkthroughs", label: "Walkthroughs" },
  { href: "/sitemap.xml", label: "Sitemap", file: true },
  { href: "/llms.txt", label: "llms.txt", file: true },
] as const;

const linkClass =
  "bg-secondary hover:border-primary focus-visible:ring-ring/50 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors outline-none focus-visible:ring-3";

/** Who is signed in, what changed last, and links to the live pages. */
export function AdminAside({
  name,
  roleLabel,
  activity,
}: {
  name: string;
  roleLabel: string;
  activity: ActivityItem[] | null;
}) {
  return (
    <aside className="bg-card flex flex-col gap-gutter rounded-2xl border p-card @5xl:sticky @5xl:top-24">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="bg-primary text-primary-foreground font-heading flex size-10 shrink-0 items-center justify-center rounded-full font-semibold uppercase"
        >
          {name.slice(0, 2)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold" title={name}>
            {name}
          </p>
          <p className="text-primary font-mono text-[0.6875rem]">{roleLabel}</p>
        </div>
      </div>

      <div className="border-t pt-4">
        <h2 className="mb-2 text-xs font-medium">Recent edits</h2>
        {activity === null ? (
          <p className="text-muted-foreground text-sm">Could not be loaded.</p>
        ) : activity.length === 0 ? (
          <p className="text-muted-foreground text-sm">No edits yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 text-sm">
            {activity.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className={linkClass}>
                  <span className="truncate">{item.title}</span>
                  <time
                    dateTime={item.at}
                    className="text-muted-foreground shrink-0 font-mono text-[0.6875rem]"
                  >
                    {timeAgo(item.at)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t pt-4">
        <h2 className="mb-2 text-xs font-medium">On the live site</h2>
        <ul className="grid gap-1.5 text-xs @min-[22rem]:grid-cols-2">
          {DESTINATIONS.map((item) => {
            const content = (
              <>
                {item.label}
                <IconArrowUpRight aria-hidden className="size-3.5 shrink-0" />
              </>
            );
            return (
              <li key={item.href}>
                {"file" in item ? (
                  <a href={item.href} className={linkClass}>
                    {content}
                  </a>
                ) : (
                  <Link href={item.href} className={linkClass}>
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
