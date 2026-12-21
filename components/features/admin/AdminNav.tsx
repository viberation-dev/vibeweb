"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

  return (
    <div className="bg-background border-b">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-[clamp(1.25rem,4vw,2.5rem)]">
        <Badge variant="highlight" className="shrink-0">
          {roleLabel}
        </Badge>
        <nav aria-label="Staff" className="flex flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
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
