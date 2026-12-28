import { IconArrowUpRight } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { listContent } from "@/lib/queries/content";
import { getSiteSettings } from "@/lib/queries/settings";
import { getToolTagsByIds, listTools } from "@/lib/queries/tools";
import { cardBadges } from "@/lib/card-badges";
import { contentView, toolView } from "@/lib/resource-view";
import { SkillFilters } from "@/components/features/skills/SkillFilters";
import {
  HUB_GROUPS,
  hubGroupFor,
  parseSkillSource,
  SELL_SKILLS_TAG,
  SKILLS_HUB_TAG,
  skillRepo,
} from "@/lib/skill-facts";
import { listRankedSkills } from "@/lib/skill-live";
import {
  categoryCounts,
  emptyAgentReason,
  matchesSkillFilters,
  skillCardExtras,
  skillCategoryLabel,
  toSkillFilters,
} from "@/lib/skill-taxonomy";
import { fromListingPath, SKILL_CACHED_FILTERS, toolsHref } from "@/lib/tools-url";

export const metadata: Metadata = {
  title: "Skills",
  description:
    "Agent skills worth installing, ranked by real installs, with independent security checks. Plus the package managers, directories and guides to go further.",
};

/*
 * Cached and rebuilt hourly. next.config rewrites /skills?category=x to
 * ./directory/category/x, so each filter set is cached too, the way /tools
 * is. The live install counts and stars refresh every 15 minutes underneath.
 */
export const revalidate = 3600;

/** Enough for every skill and resource today; the directory paginates if this is ever outgrown. */
const HUB_LIMIT = 100;

/**
 * The skills hub (VIB-130).
 *
 * A view over rows that already exist, not a second store: skills are
 * `tools` rows in the `skills` category, the package managers and
 * directories are `tools` rows carrying the `skills-ecosystem` tag, and the
 * guides are `content` rows with the same tag, so they also appear in Learn.
 * Staff edit all of it in /admin like anything else.
 */
// `filters` is only there on the ./directory route, which renders this too.
type Props = { params: Promise<{ filters?: string[] }> };

export default async function SkillsPage({ params }: Props) {
  // Unknown values are dropped rather than 404'd, as on /tools (VIB-132).
  const filters = toSkillFilters(fromListingPath(SKILL_CACHED_FILTERS, (await params).filters));
  // The same page for every reader, so it can be cached: saved state is
  // filled in by BookmarksProvider in the browser.
  const supabase = createAnonClient();

  const [ranked, { tools: tagged }, { tools: marketplaces }, { items: guides }, settings] =
    await Promise.all([
      // Same ranking the homepage uses (VIB-131): cached per skill for an hour.
      listRankedSkills(supabase),
      listTools(supabase, { tag: SKILLS_HUB_TAG, pageSize: HUB_LIMIT }),
      listTools(supabase, { tag: SELL_SKILLS_TAG, pageSize: HUB_LIMIT }),
      listContent(supabase, { tag: SKILLS_HUB_TAG, pageSize: HUB_LIMIT }),
      getSiteSettings(supabase),
    ]);

  // Every skill's tags in one round trip (VIB-146): the cards show them and
  // the Use case filter reads them.
  const allTags = await getToolTagsByIds(
    supabase,
    ranked.map((skill) => skill.tool.id),
  );

  // Filter fields (VIB-132). The creator is the GitHub owner, the same
  // repository the stars come from.
  const allSkills = ranked.map((skill) => ({
    ...skill,
    category: skill.tool.skill_category,
    agentsExcluded: skill.tool.skill_agents_excluded,
    creator: skillRepo(parseSkillSource(skill.tool.skills_sh_source), skill.tool.outbound_url)?.owner ?? null,
    useCases: (allTags.get(skill.tool.id) ?? [])
      .filter((tag) => tag.kind === "use_case")
      .map((tag) => tag.slug),
  }));

  // Only use cases at least one skill has, so no chip leads to an empty list.
  const useCases = [
    ...new Map(
      [...allTags.values()]
        .flat()
        .filter((tag) => tag.kind === "use_case")
        .map((tag) => [tag.slug, tag]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));

  // Filtered in memory: every skill is already loaded for its live facts, and
  // the list is small. Move this into listTools if the category grows past a page.
  const skills = allSkills.filter((skill) => matchesSkillFilters(skill, filters));
  const counts = categoryCounts(allSkills, filters);
  const creators = [
    ...new Map(
      allSkills.flatMap((skill) => (skill.creator ? [[skill.creator.toLowerCase(), skill.creator]] : [])),
    ).values(),
  ].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));

  const groups = HUB_GROUPS.map((group) => ({
    ...group,
    tools:
      group.key === "sell"
        ? marketplaces
        : tagged.filter((tool) => hubGroupFor(tool.category) === group.key),
  })).filter((group) => group.tools.length);

  return (
    <BookmarksProvider targetType="tool">
    <main className="mx-auto w-full max-w-6xl px-6 py-14">
      <header>
        <p className="text-primary flex items-center gap-2.5 text-xs font-bold tracking-widest uppercase">
          <span aria-hidden className="bg-primary h-0.5 w-5 rounded-full" />
          Skills
        </p>
        <h1 className="font-heading mt-3.5 text-3xl font-bold tracking-[-0.04em] lg:text-4xl">
          Teach your agent how you work
        </h1>
        <p className="text-muted-foreground mt-3.5 max-w-[60ch] text-lg leading-relaxed">
          A skill is a folder of instructions your coding agent loads when a task matches, so it
          follows a proven method instead of improvising. These are ranked by real installs, and each
          skill&apos;s page shows independent security checks where they exist.
        </p>
      </header>

      <section aria-labelledby="skills-list" className="mt-12">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="skills-list" className="font-heading text-xl font-bold tracking-tight">
            Popular skills
          </h2>
          <Badge variant="secondary">
            {skills.length === allSkills.length ? skills.length : `${skills.length} of ${allSkills.length}`}
          </Badge>
        </div>
        <p className="text-muted-foreground mt-2 max-w-[60ch]">
          Install counts from skills.sh and stars from GitHub, refreshed hourly.{" "}
          <Link
            href={toolsHref({ category: "skills" })}
            className="text-primary font-semibold hover:underline"
          >
            Filter them in the directory
          </Link>
          .
        </p>

        <div className="mt-6">
          <SkillFilters filters={filters} counts={counts} creators={creators} useCases={useCases} />
        </div>

        {skills.length ? (
          <ul className="mt-8 grid gap-gutter md:grid-cols-2 lg:grid-cols-3">
            {skills.map(({ tool, line }) => (
              <li key={tool.id}>
                <ResourceCard
                  href={`/tools/${tool.slug}`}
                  title={tool.name}
                  icon={<ToolIcon tool={tool} className="size-5" />}
                  eyebrow={tool.skill_category ? skillCategoryLabel(tool.skill_category) : undefined}
                  description={tool.tagline}
                  meta={line || undefined}
                  // The eyebrow already names the category (VIB-146).
                  badges={cardBadges(
                    "skills",
                    null,
                    // Use cases are the filter above, not card pills.
                    (allTags.get(tool.id) ?? []).filter((tag) => tag.kind !== "use_case"),
                    skillCardExtras(tool, { withCategory: false }),
                  )}
                  corner={
                    <BookmarkButton
                      targetType="tool"
                      targetId={tool.id}
                      returnTo="/skills"
                      iconOnly
                      itemName={tool.name}
                    />
                  }
                  action={
                    <Link
                      href={`/tools/${tool.slug}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "rounded-chip px-3",
                      })}
                    >
                      Details
                    </Link>
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-6">
            {allSkills.length
              ? (emptyAgentReason(allSkills, filters) ?? "No skills match those filters yet. Try clearing one.")
              : "No skills are listed yet."}
          </p>
        )}
      </section>

      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`group-${group.key}`} className="mt-14">
          <h2
            id={`group-${group.key}`}
            className="font-heading text-xl font-bold tracking-tight"
          >
            {group.title}
          </h2>
          <p className="text-muted-foreground mt-2 max-w-[60ch]">{group.blurb}</p>
          <ul className="mt-6 grid gap-gutter md:grid-cols-2 lg:grid-cols-3">
            {group.tools.map((tool) => {
              return (
                <li key={tool.id}>
                  <ResourceCard
                    {...toolView(tool, settings)}
                    icon={<ToolIcon tool={tool} className="size-5" />}
                    corner={
                      <BookmarkButton
                        targetType="tool"
                        targetId={tool.id}
                          returnTo="/skills"
                        iconOnly
                        itemName={tool.name}
                      />
                    }
                    action={
                      /* Through /go, as everywhere: the click is logged before the visitor leaves. */
                      <a
                        href={`/go/${tool.slug}`}
                        rel="sponsored noopener"
                        target="_blank"
                        className={buttonVariants({
                          variant: "outbound-soft",
                          size: "sm",
                          className: "rounded-chip px-3",
                        })}
                      >
                        Visit
                        <IconArrowUpRight aria-hidden />
                      </a>
                    }
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {guides.length ? (
        <section aria-labelledby="skills-guides" className="mt-14">
          <h2 id="skills-guides" className="font-heading text-xl font-bold tracking-tight">
            Guides
          </h2>
          <p className="text-muted-foreground mt-2 max-w-[60ch]">
            What skills are, how to install them safely, and how to write your own.
          </p>
          <ul className="mt-6 grid gap-gutter md:grid-cols-2 lg:grid-cols-3">
            {guides.map((item) => (
              <li key={item.id}>
                <ResourceCard {...contentView(item)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
    </BookmarksProvider>
  );
}
