"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ADMIN_TABS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/content", label: "Learn content" },
  { href: "/admin/tools", label: "Tools" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/comments", label: "Comments" },
  { href: "/admin/comparisons", label: "Comparisons" },
  { href: "/admin/settings", label: "Site settings" },
] as const;

/**
 * The staff area's tab strip: one way to move between editors from any admin
 * page, plus a way back to the public site. Rendered by app/(site)/admin/layout
 * for super admins only.
 */
export function AdminNav({ roleLabel }: { roleLabel: string }) {
  const pathname = usePathname();

  return (
    <div className="bg-background border-b">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-[clamp(1.25rem,4vw,2.5rem)]">
        <span className="bg-highlight text-highlight-foreground shrink-0 rounded-4xl px-2 py-0.5 text-xs font-medium">
          {roleLabel}
        </span>
        <nav aria-label="Staff" className="flex flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
          {ADMIN_TABS.map(({ href, label }) => {
            const active =
              href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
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
