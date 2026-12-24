/*
 * Class strings the settings screens share. Not in SettingsShell.tsx: that is
 * a client file, and a server component importing a constant from one gets a
 * reference instead of the string.
 */

/** One look for the area links and the design category tabs. */
export const settingsChipClass =
  "border-border bg-card text-muted-foreground inline-flex h-8 shrink-0 items-center gap-1.5 rounded-chip border px-3 text-xs font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0";
export const settingsChipActiveClass = "border-primary bg-primary text-primary-foreground";
export const settingsChipSoonClass = "border-dashed bg-transparent";

/** The card every settings section is drawn in. */
export const settingsCardClass =
  "bg-card border-border rounded-2xl border p-card-sm @2xl:p-card";
