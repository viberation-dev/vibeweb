"use client";

import { IconDeviceDesktop, IconMoon, IconSun } from "@tabler/icons-react";
import { useEffect, useState } from "react";

import {
  DARK_CLASS,
  resolveTheme,
  THEME_MODES,
  THEME_STORAGE_KEY,
  toThemeMode,
  type ThemeMode,
} from "@/lib/theme";
import { useBrowserValue } from "@/lib/use-browser-value";
import { cn } from "@/lib/utils";

const ICONS = {
  light: IconSun,
  dark: IconMoon,
  system: IconDeviceDesktop,
} as const;
const LABELS = { light: "Light", dark: "Dark", system: "System" } as const;

function apply(mode: ThemeMode) {
  const dark = resolveTheme(
    mode,
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  document.documentElement.classList.toggle(DARK_CLASS, dark === "dark");
  document.documentElement.style.colorScheme = dark;
}

function readMode(): ThemeMode {
  try {
    return toThemeMode(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    // Site data blocked. The default stands and nothing here needs to fail.
    return "system";
  }
}

/** Tells every ThemeToggle on the page about a choice, its own included. */
const CHANGE_EVENT = "viberation:theme";

function choose(next: ThemeMode) {
  apply(next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Blocked storage means the choice lasts this page only. Applying it
    // still works, so the click is not silently ignored.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }));
}

/**
 * One button that flips between light and dark, for the visitor header.
 *
 * The icons swap in CSS off the same class the theme script sets before first
 * paint, so there is no state to get wrong on hydration.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="Switch between light and dark mode"
      title="Switch between light and dark mode"
      onClick={() =>
        choose(
          document.documentElement.classList.contains(DARK_CLASS)
            ? "light"
            : "dark",
        )
      }
      className={cn(
        "bg-secondary border-border text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-chip border transition-colors focus-visible:ring-2 focus-visible:outline-none sm:size-9",
        className,
      )}
    >
      <IconMoon aria-hidden className="size-4.5 dark:hidden" />
      <IconSun aria-hidden className="hidden size-4.5 dark:block" />
    </button>
  );
}

/**
 * Light / dark / system control (VIB-73).
 *
 * The mode is already applied before this renders — the inline script in the
 * layout does that, so there is no flash. This only handles *changing* it.
 *
 * Reads storage through useBrowserValue on purpose: the server has no
 * localStorage, so rendering the stored value directly would be a hydration
 * mismatch. While hydrating, the control shows the default, which is what
 * the markup says too.
 */
export function ThemeToggle() {
  const stored = useBrowserValue<ThemeMode>(readMode, "system");
  const [chosen, setChosen] = useState<ThemeMode | null>(null);
  const mode = chosen ?? stored;

  useEffect(() => {
    const onChange = (event: Event) =>
      setChosen((event as CustomEvent<ThemeMode>).detail);
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  /*
   * While on "system", the OS can change under us — at sunset, or when
   * someone flips their laptop's appearance. Without this the page keeps
   * whatever it painted at load, which is the one case "system" exists to
   * handle.
   */
  useEffect(() => {
    if (mode !== "system") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [mode]);

  return (
    <div
      role="group"
      aria-label="Colour mode"
      /* The track is what makes it read as one three-way switch rather than
         three loose words (VIB-177). */
      className="bg-muted flex w-fit gap-1 rounded-chip border p-1"
    >
      {THEME_MODES.map((value) => {
        const Icon = ICONS[value];
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => choose(value)}
            aria-pressed={active}
            title={LABELS[value]}
            className={cn(
              "group flex items-center justify-center rounded-chip px-2 py-1.5 text-xs transition-colors",
              /*
                Active is the brand fill, per the mockup's `.tgl` — the
                shipped state was --accent, a muted surface that read as
                "hovered" rather than "selected".
              */
              active
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:bg-primary/10 hover:text-primary",
            )}
          >
            <Icon aria-hidden className="size-3.5" />
            {/* The label slides out on hover or focus and stays out on the
                active mode (VIB-177). Collapsed with max-width, not
                display:none, so screen readers still get the name. */}
            <span
              className={cn(
                "overflow-hidden whitespace-nowrap transition-all motion-reduce:transition-none",
                active
                  ? "ml-1.5 max-w-16"
                  : "max-w-0 opacity-0 group-hover:ml-1.5 group-hover:max-w-16 group-hover:opacity-100 group-focus-visible:ml-1.5 group-focus-visible:max-w-16 group-focus-visible:opacity-100",
              )}
            >
              {LABELS[value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
