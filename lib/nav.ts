/*
 * Relative, with the extension, not the @/ alias: these are value imports,
 * and node --test resolves ESM by real filename. The same reason
 * lib/role-level.ts and lib/search-query.ts stay alias-free.
 */
import { CONTENT_PILLARS, learnHref } from "./learn.ts";
import { CATEGORY_GROUPS, toolCategoryLabel } from "./tool-categories.ts";
import { toolsHref } from "./tools-url.ts";

/**
 * The two nav structures (VIB-76, handoff §2).
 *
 * They are deliberately different shapes, not one list rendered twice:
 * visitors get a flat top nav on the marketing pages, signed-in users get
 * the app-shell sidebar. Flattening them into one source loses that.
 */

export type NavItem = {
  href: string;
  label: string;
  /** Which phase it lands in — "1.5", "2", "sep". Shown after the label. */
  note?: string;
  /**
   * Params that must be *absent* for this item to count as active.
   *
   * "All tools" is /tools with no category, and every category link shares
   * that pathname — without this it would light up alongside whichever
   * category is selected.
   */
  exclusive?: readonly string[];
  /** Renders dimmed and unclickable — signals direction, links nowhere. */
  disabled?: boolean;
  /** Sub-heading this item sits under inside its group (the Directory's Build, AI, …). */
  section?: string;
};

/** Logged-out top nav. Flat, no sidebar. */
export const TOP_NAV: readonly NavItem[] = [
  { href: "/tools", label: "Explore" },
  { href: "/skills", label: "Skills" },
  { href: "/learn", label: "Learn" },
  { href: "/collections", label: "Collections" },
  { href: "/compare", label: "Compare" },
];

/**
 * Logged-in sidebar.
 *
 * The Directory group is derived from CATEGORY_GROUPS rather than restated,
 * so it reads Build / AI / Extend / Start from / Ship like the "All tools"
 * modal (VIB-174), and the 17 categories still have one definition.
 */
export const SIDEBAR_GROUPS: ReadonlyArray<{ label?: string; items: readonly NavItem[] }> = [
  {
    items: [
      { href: "/", label: "Home" },
      // VIB-230. Sits beside Home because it answers the question a returning
      // member arrives with.
      { href: "/new", label: "What's new" },
      // VIB-69 moved this out of the top-level /bookmarks route.
      { href: "/account/bookmarks", label: "Saved" },
    ],
  },
  {
    label: "Directory · 17",
    items: [
      { href: "/tools", label: "All tools", exclusive: ["category"] },
      ...CATEGORY_GROUPS.flatMap((group) =>
        group.categories.map((category) => ({
          href: toolsHref({ category }),
          label: toolCategoryLabel(category),
          section: group.label,
        })),
      ),
    ],
  },
  {
    /*
     * The mockup's `PILLARS · 6` group (VIB-95). The count is the size of the
     * taxonomy, not of what is published in it — two pillars are empty, and
     * the hub says so when you open one.
     *
     * These replace the earlier "Walkthroughs → ?type=guide" stand-in, which
     * pointed the mockup's pillar label at the closest content type because
     * pillars had no column yet. That pillar is real now, and labelled
     * "Build logs" so it does not collide with the guided builds (VIB-120).
     */
    label: "Pillars",
    items: CONTENT_PILLARS.map((pillar) => ({
      href: learnHref({ pillar: pillar.value }),
      label: pillar.label,
    })),
  },
  {
    label: "Learn",
    items: [
      { href: "/learn", label: "Everything" },
      // Grouped under Learn but routed top-level, on purpose (§27 vs §31).
      { href: "/walkthroughs", label: "Walkthroughs" },
      { href: "/collections", label: "Collections" },
      // The skills hub (VIB-130): skills plus how to install and find more.
      { href: "/skills", label: "Skills hub" },
      { href: "#", label: "Setups", note: "1.5", disabled: true },
      { href: "#", label: "Paths", note: "1.5", disabled: true },
    ],
  },
  {
    label: "Later",
    items: [
      { href: "#", label: "Prompts", note: "sep", disabled: true },
      { href: "#", label: "Jobs", note: "1.5", disabled: true },
      { href: "#", label: "Communities", note: "2", disabled: true },
      { href: "#", label: "Channels", note: "2", disabled: true },
      { href: "#", label: "Top profiles", note: "2", disabled: true },
    ],
  },
];

/**
 * The staff editors. One list for the admin tab bar and the sidebar's Admin
 * group, so the two never disagree.
 */
export const ADMIN_NAV: readonly NavItem[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/content", label: "Learn content" },
  { href: "/admin/tools", label: "Tools" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/comments", label: "Comments" },
  { href: "/admin/comparisons", label: "Comparisons" },
  { href: "/admin/settings", label: "Site settings" },
];

/**
 * The sidebar a given viewer sees. Roadmap items (the disabled ones) are for
 * super admins only (VIB-151); a group left empty by that is dropped.
 */
export function sidebarGroupsFor(showRoadmap: boolean): typeof SIDEBAR_GROUPS {
  // The same flag gates the Admin group: both are for super admins only.
  if (showRoadmap) return [...SIDEBAR_GROUPS, { label: "Admin", items: ADMIN_NAV }];
  return SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.disabled),
  })).filter((group) => group.items.length);
}

/**
 * How the desktop rail behaves (VIB-174), Supabase's three options. Stored in
 * a cookie so the server renders the right width and nothing jumps on load.
 */
export const SIDEBAR_MODES = ["expanded", "collapsed", "hover"] as const;
export type SidebarMode = (typeof SIDEBAR_MODES)[number];
export const SIDEBAR_MODE_COOKIE = "sidebar_mode";
/** Comma-separated ids of the groups the member has folded shut. */
export const SIDEBAR_CLOSED_COOKIE = "sidebar_closed";

/** Cookies are untrusted input: anything unknown falls back to expand-on-hover. */
export function toSidebarMode(value: string | undefined): SidebarMode {
  return SIDEBAR_MODES.find((mode) => mode === value) ?? "hover";
}

/** A group's cookie id: the first word of its label, so "Directory · 17" is "Directory". */
export function sidebarGroupId(label: string): string {
  return label.split(" ")[0];
}

/**
 * Whether a nav item points at what is currently on screen.
 *
 * Two traps this exists to avoid. Home is a prefix of every path, so it
 * matches exactly and never by prefix. And the category links differ only
 * by query string — `/tools?category=models` and `/tools?category=agents`
 * share a pathname, so a pathname-only check lights all sixteen at once.
 *
 * An item with no query matches its whole subtree; an item with one also
 * requires each of its params to match.
 */
export function isActiveNavItem(
  pathname: string,
  search: URLSearchParams,
  href: string,
  exclusive: readonly string[] = [],
): boolean {
  const [path, query] = href.split("?");

  if (path === "#") return false;
  if (path === "/") return pathname === "/";
  // The dashboard is a prefix of every editor, so it too matches exactly.
  if (path === "/admin") return pathname === "/admin";
  if (pathname !== path && !pathname.startsWith(`${path}/`)) return false;
  if (exclusive.some((key) => search.has(key))) return false;
  if (!query) return true;

  for (const [key, value] of new URLSearchParams(query)) {
    if (search.get(key) !== value) return false;
  }
  return true;
}
