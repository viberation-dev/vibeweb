"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { ADMIN_NAV, isActiveNavItem } from "@/lib/nav";
import { cn } from "@/lib/utils";

/**
 * The staff area's tab strip: one way to move between editors from any admin
 * page, plus a way back to the public site. Rendered by app/(site)/admin/layout
 * for super admins only.
 */
export function AdminNav({ roleLabel }: { roleLabel: string }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // Where the tabs scroll sideways, bring the current one into view. An
  // observer, because the web font widens the tabs after the first render.
  // Not scrollIntoView: that can also move the page.
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector("[aria-current]");
    if (!nav || !tab) return;
    const observer = new ResizeObserver(() => {
      nav.scrollLeft += tab.getBoundingClientRect().left - nav.getBoundingClientRect().left;
    });
    observer.observe(nav);
    observer.observe(tab);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <div className="bg-background border-b">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-[clamp(1.25rem,4vw,2.5rem)]">
        {/* The site header shows the role on phones; the tabs need the room. */}
        <Badge variant="highlight" className="hidden sm:inline-flex">
          {roleLabel}
        </Badge>
        <nav
          ref={navRef}
          aria-label="Staff"
          className="flex flex-1 gap-1 overflow-x-auto [scrollbar-width:none]"
        >
          {ADMIN_NAV.map(({ href, label }) => {
            const active = isActiveNavItem(pathname, new URLSearchParams(), href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "shrink-0 border-b-2 px-2 py-3 text-sm whitespace-nowrap",
                  active
                    ? "border-primary text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground border-transparent",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <Link href="/" className="text-muted-foreground hover:text-foreground shrink-0 text-sm">
          View site
        </Link>
      </div>
    </div>
  );
}
