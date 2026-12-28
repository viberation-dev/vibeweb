import { unstable_cache } from "next/cache";

import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { contentHref, LEARN_TYPE_VALUES } from "@/lib/learn";
import { listPublishedComparisons } from "@/lib/queries/comparisons";
import { resolveBrand } from "@/lib/design-tokens";
import { listAllContent } from "@/lib/queries/content";
import { getDesignTokens, getSeoSettings } from "@/lib/queries/settings";
import { listAllTools } from "@/lib/queries/tools";
import { listWalkthroughs } from "@/lib/queries/walkthroughs";
import { siteUrl } from "@/lib/site-url";

/**
 * /llms.txt (VIB-183): a Markdown map of the public site for AI crawlers and
 * answer engines, per llmstxt.org. Built from the same queries as the
 * sitemap, so a new tool or article appears in both without anyone editing
 * this file.
 */
export const dynamic = "force-dynamic";

const link = (title: string, path: string, note?: string | null) =>
  `- [${title}](${siteUrl}${path})${note ? `: ${note.replace(/\s+/g, " ")}` : ""}`;

export async function GET() {
  if (!(await getSeoSettings()).llms) return new Response("Not found", { status: 404 });
  return new Response(await cachedText(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

// Same arrangement as app/sitemap.ts: per-request route, hourly cached body.
const cachedText = unstable_cache(buildText, ["llms-txt"], {
  revalidate: 60 * 60,
});

async function buildText(): Promise<string> {
  const supabase = createAnonClient();
  const [tools, content, walkthroughs, comparisons] = await Promise.all([
    listAllTools(supabase),
    listAllContent(supabase),
    listWalkthroughs(supabase),
    listPublishedComparisons(supabase),
  ]);
  const published = content.filter((c) => c.status === "published");
  const ofType = (types: readonly string[]) =>
    published
      .filter((c) => types.includes(c.type))
      .map((c) => link(c.title, contentHref(c.type, c.slug)));

  return [
    `# ${resolveBrand(await getDesignTokens()).name}`,
    "",
    "> A curated AI tool library, role-aware guides, and step-by-step walkthroughs for vibe coders: people building real software with AI tools.",
    "",
    "## Main sections",
    link("Tools", "/tools", "Directory of AI coding tools, models, agents and skills, with pricing, platform and who each is best for"),
    link("Learn", "/learn", "Guides and articles on building with AI"),
    link("Walkthroughs", "/walkthroughs", "Step-by-step guided builds"),
    link("Compare", "/compare", "Side-by-side tool comparisons with a verdict"),
    link("Docs", "/docs", "Help for using Viberation itself"),
    link("Blog", "/blog", "Product news"),
    link("About", "/about", "Who runs the site, how tools get listed and how it makes money"),
    "",
    "## Tools",
    ...tools.map((t) => link(t.name, `/tools/${t.slug}`, t.tagline)),
    "",
    "## Comparisons",
    ...comparisons.map((c) => link(`${c.tool_a.name} vs ${c.tool_b.name}`, `/compare/${c.slug}`)),
    "",
    "## Walkthroughs",
    ...walkthroughs.map((w) => link(w.title, `/walkthroughs/${w.slug}`)),
    "",
    "## Learn",
    // Help articles sit under Docs below, not twice.
    ...ofType(LEARN_TYPE_VALUES.filter((t) => t !== "help_article")),
    "",
    "## Docs",
    ...ofType(["help_article", "role_guide"]),
    "",
    "## Blog",
    ...ofType(["announcement"]),
    "",
  ].join("\n");
}
