import {
  IconArrowDown,
  IconArrowUpRight,
  IconPlus,
  IconPuzzleOff,
  IconSearch,
  IconShieldCheck,
  IconTerminal2,
} from "@tabler/icons-react";
import Link from "next/link";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { SkillCard } from "@/components/features/skills/SkillCard";
import { SkillFilters } from "@/components/features/skills/SkillFilters";
import { SkillFiltersProvider } from "@/components/features/skills/SkillFiltersProvider";
import { SkillSearchInput } from "@/components/features/skills/SkillSearchInput";
import { SlashToFocus } from "@/components/features/tools/SlashToFocus";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { outboundRel } from "@/lib/outbound";
import { listContent } from "@/lib/queries/content";
import { getSiteSettings } from "@/lib/queries/settings";
import { getToolTagsByIds, listTools } from "@/lib/queries/tools";
import { contentView, toolView } from "@/lib/resource-view";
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
  agentsFor,
  categoryCounts,
  emptyAgentReason,
  matchesSkillFilters,
  skillAgentLabel,
  skillCategoryLabel,
  toSkillFilters,
} from "@/lib/skill-taxonomy";

/** Enough for every skill and resource today; the directory paginates if this is ever outgrown. */
const HUB_LIMIT = 100;

/** The guide the safety panel links to. The button hides if it is ever unpublished. */
const SAFETY_GUIDE = "installing-skills-safely";

/**
 * The skills hub (VIB-130).
 *
 * A view over rows that already exist, not a second store: skills are
 * `tools` rows in the `skills` category, the package managers and
 * directories are `tools` rows carrying the `skills-ecosystem` tag, and the
 * guides are `content` rows with the same tag, so they also appear in Learn.
 * Staff edit all of it in /admin like anything else.
 */
export type SkillsParams = Parameters<typeof toSkillFilters>[0];

export async function SkillsDirectory({ params }: { params: SkillsParams }) {
  // Unknown values are dropped rather than 404'd, as on /tools (VIB-132).
  const filters = toSkillFilters(params);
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

  // Every skill's tags in one round trip (VIB-146): the search box and
  // the Use case filter read them.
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
    text: [
      skill.tool.name,
      skill.tool.tagline,
      skill.tool.description,
      skill.tool.skill_category ? skillCategoryLabel(skill.tool.skill_category) : "",
      skill.tool.skills_sh_source,
      ...(allTags.get(skill.tool.id) ?? []).map((tag) => tag.name),
      ...agentsFor(skill.tool.skill_agents_excluded).map(skillAgentLabel),
    ].join(" "),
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

  const hasSafetyGuide = guides.some((guide) => guide.slug === SAFETY_GUIDE);

  return (
    <BookmarksProvider targetType="tool">
    <SkillFiltersProvider loaded={filters}>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:gap-8 md:p-6 md:py-8">
        <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end md:gap-6">
          <div className="flex max-w-2xl flex-col gap-1">
            <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
              Teach your agent how you work
            </h1>
            <p className="text-muted-foreground text-sm text-pretty md:text-base">
              A skill is a folder of instructions your coding agent loads when a task matches. Pick one,
              read what it does, then install it with one command.
            </p>
          </div>
          <form role="search" method="get" action="/skills" className="w-full shrink-0 md:w-72 lg:w-80">
            <label htmlFor="search-skills" className="sr-only">
              Search skills
            </label>
            <div className="bg-card border-border focus-within:border-primary focus-within:ring-primary/15 flex items-center gap-2 rounded-full border px-3 py-2 transition-colors focus-within:ring-2">
              <IconSearch aria-hidden className="text-muted-foreground size-4.5 shrink-0" />
              <SkillSearchInput
                id="search-skills"
                placeholder="Search by task, name or agent…"
                className="placeholder:text-muted-foreground w-full min-w-0 bg-transparent text-base outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden"
              />
              <kbd
                aria-hidden
                className="bg-secondary border-border text-muted-foreground hidden rounded-md border px-2 py-0.5 font-mono text-[0.6875rem] leading-4 md:block"
              >
                /
              </kbd>
            </div>
            <SlashToFocus targetId="search-skills" />
          </form>
        </section>

        <section
          aria-labelledby="skills-safety"
          className="bg-card border-border flex flex-col justify-between gap-4 rounded-2xl border p-card-sm md:p-card lg:flex-row lg:items-center"
        >
          <div className="flex max-w-2xl flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-primary/10 text-primary-ink inline-flex items-center gap-1 rounded-chip px-3 py-1 text-xs font-medium">
                <IconTerminal2 aria-hidden className="size-4" />
                One format, many agents
              </span>
              <span className="text-muted-foreground font-mono text-[0.6875rem]">your-skill/SKILL.md</span>
            </div>
            <h2 id="skills-safety" className="font-heading text-lg font-semibold tracking-tight">
              Read a skill before you install it
            </h2>
            <p className="text-muted-foreground text-sm text-pretty">
              A skill works with whatever access your agent already has. Open any skill here to read its
              instructions, see the tools it asks for and check what independent scanners found.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {hasSafetyGuide ? (
              <Link
                href={`/learn/${SAFETY_GUIDE}`}
                className={buttonVariants({
                  variant: "secondary",
                  className: "border-border hover:border-primary rounded-chip px-4",
                })}
              >
                <IconShieldCheck aria-hidden />
                Skill safety guide
              </Link>
            ) : null}
            <Link
              href="/skills/submit"
              className={buttonVariants({
                variant: "secondary",
                className: "border-border hover:border-primary rounded-chip px-4",
              })}
            >
              <IconPlus aria-hidden />
              Submit a skill
            </Link>
            {guides.length ? (
              <a href="#skills-guides" className={buttonVariants({ className: "rounded-chip px-4" })}>
                Browse skill guides
                <IconArrowDown aria-hidden />
              </a>
            ) : null}
          </div>
        </section>

        <SkillFilters
          counts={counts}
          creators={creators}
          useCases={useCases}
          found={skills.length}
        />

        <section aria-labelledby="skills-list">
          <h2 id="skills-list" className="sr-only">
            {skills.length === allSkills.length ? "All skills" : "Matching skills"}
          </h2>
          {skills.length ? (
            <ul className="grid gap-gutter-sm md:grid-cols-2 md:gap-gutter-xl lg:grid-cols-3">
              {skills.map(({ tool, line, license }) => (
                <li key={tool.id}>
                  <SkillCard
                    tool={tool}
                    line={[license, line].filter(Boolean).join(" · ")}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="bg-card border-border flex flex-col items-center gap-3 rounded-2xl border p-8 text-center">
              <IconPuzzleOff aria-hidden className="text-muted-foreground size-8" />
              <p className="font-heading text-lg font-semibold">
                {allSkills.length ? "No skills match that" : "No skills are listed yet"}
              </p>
              {allSkills.length ? (
                <>
                  <p className="text-muted-foreground max-w-prose text-sm">
                    {emptyAgentReason(allSkills, filters) ??
                      "Try a different word, or remove one of the filters."}
                  </p>
                  <Link href="/skills" scroll={false} className={buttonVariants({ className: "rounded-chip px-5" })}>
                    Show all skills
                  </Link>
                </>
              ) : null}
            </div>
          )}
        </section>

        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`} className="mt-4">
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
                        <>
                          {tool.is_affiliate ? (
                            <Badge variant="secondary">Affiliate</Badge>
                          ) : null}
                          {/* Through /go, as everywhere: the click is logged before the visitor leaves. */}
                          <a
                            href={`/go/${tool.slug}`}
                            rel={outboundRel(tool.is_affiliate)}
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
                        </>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {guides.length ? (
          <section aria-labelledby="skills-guides" className="mt-4">
            <h2 id="skills-guides" className="scroll-mt-20 font-heading text-xl font-bold tracking-tight">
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
    </SkillFiltersProvider>
    </BookmarksProvider>
  );
}
