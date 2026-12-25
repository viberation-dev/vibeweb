"use client";

import {
  IconCircleChevronDown,
  IconLayoutGrid,
  IconSettings,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";

import { MENU_NAME } from "@/components/features/nav/MenuDismiss";
import { FILTER_CHIPS_ATTR, FILTER_LAYOUT_KEY } from "@/lib/filter-layout";
import { cn } from "@/lib/utils";

const LAYOUTS = [
  { chips: false, label: "Dropdown", Icon: IconCircleChevronDown },
  { chips: true, label: "Visible chips", Icon: IconLayoutGrid },
];

/** Both flags live on <html>, so watch it rather than mirror it in state. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: [FILTER_CHIPS_ATTR, "data-member"],
  });
  return () => observer.disconnect();
}

const useRootFlag = (name: string) =>
  useSyncExternalStore(
    subscribe,
    () => document.documentElement.hasAttribute(name),
    () => false,
  );

/** The gear on the filter bar: dropdown or chips, remembered (see lib/filter-layout). */
export function FilterDisplaySettings({ className }: { className?: string }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const chips = useRootFlag(FILTER_CHIPS_ATTR);
  const member = useRootFlag("data-member");

  const choose = (next: boolean) => {
    document.documentElement.toggleAttribute(FILTER_CHIPS_ATTR, next);
    try {
      (member ? localStorage : sessionStorage).setItem(
        FILTER_LAYOUT_KEY,
        next ? "chips" : "dropdown",
      );
    } catch {
      // Storage blocked: the choice still holds until the next full load.
    }
  };

  return (
    <details ref={menu} name={MENU_NAME} className={cn("relative", className)}>
      <summary
        aria-label="Filter display settings"
        title="Filter display settings"
        className="border-border bg-card text-muted-foreground hover:border-primary hover:text-primary flex size-8 cursor-pointer list-none items-center justify-center rounded-chip border transition-colors md:size-9 [&::-webkit-details-marker]:hidden"
      >
        <IconSettings aria-hidden className="size-4.5" />
      </summary>
      <div className="bg-card border-border absolute right-0 z-20 mt-2 flex w-72 flex-col gap-3 rounded-2xl border p-4 shadow-md md:w-80">
        <div className="flex items-center justify-between">
          <p className="font-heading text-sm font-semibold">Filter display</p>
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => {
              menu.current!.open = false;
              menu.current!.querySelector("summary")?.focus();
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <IconX aria-hidden className="size-4.5" />
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs">Layout style</p>
          <div
            role="group"
            aria-label="Layout style"
            className="border-border bg-secondary grid grid-cols-2 gap-1 rounded-xl border p-1"
          >
            {LAYOUTS.map(({ chips: value, label, Icon }) => (
              <button
                key={label}
                type="button"
                aria-pressed={chips === value}
                onClick={() => choose(value)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors",
                  chips === value
                    ? "border-border bg-card text-primary"
                    : "text-muted-foreground hover:text-foreground border-transparent",
                )}
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="border-border text-muted-foreground border-t pt-3 text-xs text-pretty">
          {member ? (
            "Your choice is kept on this device."
          ) : (
            <>
              Kept for this session only.{" "}
              <Link
                href="/login?redirectTo=%2Ftools"
                className="text-primary font-medium hover:underline"
              >
                Sign in
              </Link>{" "}
              to keep it.
            </>
          )}
        </p>
      </div>
    </details>
  );
}
