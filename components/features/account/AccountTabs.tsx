"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ACCOUNT_TABS, isActiveTab } from "@/lib/account-tabs";
import { cn } from "@/lib/utils";

/**
 * Client only because it needs usePathname for the active tab — the pages
 * themselves stay server components.
 *
 * Real links rather than buttons over client state: each tab is its own
 * route, so deep links, back/forward and "open in new tab" all work, and the
 * bookmark and history queries keep running on the server.
 *
 * Drawn as a segmented pill (VIB-126) rather than the underlined strip it
 * was: the v3 system has no hairline rules, and the active tab reading as a
 * raised chip matches how the pill buttons elsewhere say "this one".
 */
export function AccountTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account">
      <ul className="bg-secondary flex flex-wrap justify-between rounded-chip p-1 sm:inline-flex sm:gap-1 sm:p-1.5">
        {ACCOUNT_TABS.map((tab) => {
          const active = isActiveTab(pathname, tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-chip px-2 py-2 text-[0.8125rem] font-bold transition-colors sm:px-4 sm:text-sm",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-card",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
