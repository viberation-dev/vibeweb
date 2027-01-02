/*
 * Alias-free so it runs under plain `node --test`, like lib/nav.ts, which
 * builds the admin nav from this list.
 */

/** The dashboard's filter chips, in display order. */
export const ADMIN_CATEGORIES = [
  { id: "content", label: "Content" },
  { id: "directory", label: "Directory" },
  { id: "moderation", label: "Moderation" },
  { id: "system", label: "System" },
] as const;
export type AdminCategory = (typeof ADMIN_CATEGORIES)[number]["id"];

type ModuleShape = {
  id: string;
  title: string;
  blurb: string;
  category: AdminCategory;
  /** The link text on the card. */
  action: string;
  /** Null while the editor is planned: the card shows, and links nowhere. */
  href: string | null;
  /** Singular and plural for the count chip. Leave out for no chip. */
  noun?: readonly [string, string];
  superAdminOnly?: true;
};

/**
 * Every section of the staff area, in one place.
 *
 * The dashboard cards, the admin tab bar and the sidebar's Admin group all
 * read this list. To add a section: add an entry here and an icon in
 * components/features/admin/module-icons.ts (the build fails without one).
 * For a count chip, set `noun` and return the number from
 * lib/queries/admin-overview.ts.
 */
const MODULES = [
  {
    id: "content",
    title: "Learn content",
    blurb: "Articles, guides, cheatsheets and the help pages behind /docs.",
    category: "content",
    action: "Open articles",
    href: "/admin/content",
    noun: ["article", "articles"],
  },
  {
    id: "announcements",
    title: "Announcements",
    blurb: "Release notes, changelogs and blog posts behind /blog.",
    category: "content",
    action: "Open posts",
    href: "/admin/announcements",
    noun: ["post", "posts"],
  },
  {
    id: "tools",
    title: "Tools",
    blurb: "Every directory entry, its category, links and affiliate flag.",
    category: "directory",
    action: "Manage tools",
    href: "/admin/tools",
    noun: ["tool", "tools"],
  },
  {
    id: "submissions",
    title: "Submissions",
    blurb: "Tools and skills visitors sent in, waiting to be checked and listed.",
    category: "moderation",
    action: "Review submissions",
    href: "/admin/submissions",
    noun: ["waiting", "waiting"],
  },
  {
    id: "testimonials",
    title: "Testimonials",
    blurb: "Real quotes from real people, or the homepage shows none.",
    category: "content",
    action: "Review quotes",
    href: "/admin/testimonials",
    noun: ["quote", "quotes"],
  },
  {
    id: "comments",
    title: "Moderation",
    blurb: "Submissions, reader comments and testimonials, in one list.",
    category: "moderation",
    action: "Moderate",
    href: "/admin/moderation",
    noun: ["new comment this week", "new comments this week"],
  },
  {
    id: "comparisons",
    title: "Comparisons",
    blurb: "Curated A vs B pages: the intro and the verdict for each pair.",
    category: "directory",
    action: "Edit pairs",
    href: "/admin/comparisons",
    noun: ["pair", "pairs"],
  },
  {
    id: "settings",
    title: "Site settings",
    blurb: "Design, badges, ad slots, SEO and content templates.",
    category: "system",
    action: "Open settings",
    href: "/admin/settings",
    superAdminOnly: true,
  },
  {
    id: "media",
    title: "Media library",
    blurb: "Logos, hero visuals, alt text and file usage.",
    category: "system",
    action: "Manage media",
    href: "/admin/media",
  },
  {
    id: "collections",
    title: "Collections",
    blurb: "Curated tool stacks, featured picks and cover artwork.",
    category: "directory",
    action: "Edit stacks",
    href: "/admin/collections",
    noun: ["stack", "stacks"],
  },
] as const satisfies readonly ModuleShape[];

export type AdminModuleId = (typeof MODULES)[number]["id"];
export type AdminModule = ModuleShape & { id: AdminModuleId };
export const ADMIN_MODULES: readonly AdminModule[] = MODULES;

/**
 * What a staff member sees. Planned modules are roadmap items, so like the
 * sidebar's they show to super admins only.
 */
export function adminModulesFor(superAdmin: boolean): AdminModule[] {
  return ADMIN_MODULES.filter(
    (module) => superAdmin || (module.href !== null && !module.superAdminOnly),
  );
}

/** Category chip and search box combined. */
export function filterAdminModules<T extends AdminModule>(
  modules: readonly T[],
  category: AdminCategory | "all",
  query: string,
): T[] {
  const needle = query.trim().toLowerCase();
  return modules.filter(
    (module) =>
      (category === "all" || module.category === category) &&
      `${module.title} ${module.blurb} ${module.category}`.toLowerCase().includes(needle),
  );
}
