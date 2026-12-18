import { AdSlot } from "@/components/features/ads/AdSlot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { Fact } from "@/components/features/tools/Fact";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import {
  ModelPicker,
  ModelSpecs,
} from "@/components/features/tools/ModelSpecs";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { SkillFacts } from "@/components/features/tools/SkillFacts";
import { StarterPrompts } from "@/components/features/tools/StarterPrompts";
import { ToolLinks } from "@/components/features/tools/ToolLinks";
import {
  IconArrowUpRight,
  IconArrowsLeftRight,
  IconBook2,
  IconCpu,
  IconLayoutDashboard,
  IconMessage2,
  IconPlugConnected,
} from "@tabler/icons-react";

import { PageTabs, type PageTab } from "@/components/features/tools/PageTabs";
import { PricingBadge } from "@/components/features/tools/PricingBadge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getOpenRouterEndpoints,
  getOpenRouterModels,
} from "@/lib/integrations/openrouter";
import { createClient } from "@/lib/integrations/supabase/server";
import {
  familyMembers,
  formatTokens,
  formatUsd,
  modelDisplayName,
  modelHref,
  pickMember,
} from "@/lib/model-facts";
import { toKeyFacts } from "@/lib/key-facts";
import { outboundRel, safeOutboundUrl } from "@/lib/outbound";
import { isBookmarked } from "@/lib/queries/bookmarks";
import { countCollectionsContaining } from "@/lib/queries/collections";
import { listComparisonsForTool } from "@/lib/queries/comparisons";
import { listContentSharingTags } from "@/lib/queries/content";
import { recordVisit } from "@/lib/queries/history";
import { listPromptsForTool } from "@/lib/queries/prompts";
import { listToolLinks } from "@/lib/queries/tool-links";
import { getWalkthroughsForTool } from "@/lib/queries/walkthroughs";
import { contentView } from "@/lib/resource-view";
import { getSkillPageFacts } from "@/lib/skill-live";
import {
  skillCategoryLabel,
  toSkillCategory,
  worksInSummary,
} from "@/lib/skill-taxonomy";
import { walkthroughHref } from "@/lib/walkthroughs";
import {
  getToolBySlug,
  getToolTags,
  incrementToolViews,
  listTools,
  type Tool,
} from "@/lib/queries/tools";
import { toolCategoryLabel } from "@/lib/tool-categories";
import { platformSummary } from "@/lib/tool-platforms";
import { ROLE_LEVELS } from "@/lib/role-level";
import { hasFreeTier, isOpenSource } from "@/lib/tool-facts";
import { toolsHref } from "@/lib/tools-url";
import { breadcrumbLd, softwareApplicationLd } from "@/lib/structured-data";

type Props = {
  params: Promise<{ slug: string }>;
  /** `model`: which model of a family to show (VIB-107). */
  searchParams: Promise<{ model?: string }>;
};

/** Related tools shown under the overview. Four fills two rows of two. */
const RELATED_LIMIT = 4;

/** Related Learn reading (VIB-111). Same two-by-two grid as related tools. */
const READING_LIMIT = 4;

/** Key info rows drawn from columns; editorial key facts cannot repeat them. */
const FIXED_FACT_LABELS = new Set([
  "Pricing",
  "Platform",
  "Category",
  "Best for",
]);

/**
 * Rows only skill pages draw from columns (VIB-146). Kept apart so a plugin's
 * own "Works in" fact is not hidden on pages that never print this one.
 */
const SKILL_FACT_LABELS = new Set(["Skill category", "Works in"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const tool = await getToolBySlug(supabase, slug);

  if (!tool) {
    return { title: "Tool not found" };
  }
  return {
    title: tool.name,
    description: tool.tagline ?? undefined,
  };
}

/** Tool detail (VIB-81, mockup screen 4). */
export default async function ToolPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { model: requestedModel } = await searchParams;
  const supabase = await createClient();

  /*
   * Two waves, not four. The row and the session do not depend on each other,
   * and neither do the tags and the saved state — issuing them serially cost
   * two extra Supabase round trips per view, which is the whole page budget
   * when the database is a continent away (VIB-56).
   */
  const [tool, { data: auth }] = await Promise.all([
    getToolBySlug(supabase, slug),
    supabase.auth.getUser(),
  ]);

  if (!tool) {
    notFound();
  }

  /*
   * Signed-out visitors still see the button — pressing it sends them to
   * sign in and back. Only the saved/unsaved state needs a user.
   */
  const family = tool.openrouter_family;
  const [
    tags,
    bookmarked,
    collectionCount,
    { tools: sameCategory },
    links,
    prompts,
    guides,
    liveModels,
    skillFacts,
    comparisons,
  ] = await Promise.all([
    getToolTags(supabase, tool.id),
    auth.user
      ? isBookmarked(supabase, auth.user.id, {
          targetType: "tool",
          targetId: tool.id,
        })
      : Promise.resolve(false),
    countCollectionsContaining(supabase, {
      targetType: "tool",
      targetId: tool.id,
    }),
    // One extra so removing this tool from its own related list still fills it.
    listTools(supabase, {
      category: tool.category,
      pageSize: RELATED_LIMIT + 1,
    }),
    listToolLinks(supabase, tool.id),
    listPromptsForTool(supabase, tool.id),
    getWalkthroughsForTool(supabase, tool.id),
    /*
     * The family's models ride the same wave (VIB-107): cached for an hour,
     * and empty rather than throwing, so OpenRouter being down costs this
     * section, never the page.
     */
    family ? getOpenRouterModels() : null,
    // Skills get the same treatment from skills.sh and GitHub (VIB-130):
    // cached, and null rather than throwing.
    getSkillPageFacts(tool),
    listComparisonsForTool(supabase, tool.id),
  ]);

  const related = sameCategory
    .filter((other) => other.id !== tool.id)
    .slice(0, RELATED_LIMIT);

  const members =
    family && liveModels ? familyMembers(liveModels.values(), family) : [];
  // A stale or hand-typed ?model= falls back to the featured model, not a 404.
  // It is only ever compared against ids OpenRouter itself returned.
  const selected = pickMember(members, requestedModel, tool.openrouter_id);
  const defaultModelId = pickMember(members, undefined, tool.openrouter_id)?.id;
  // This page as the visitor sees it, model included — where Save sends a
  // signed-out visitor back to after they sign in (VIB-113).
  const pageHref = selected
    ? modelHref(`/tools/${tool.slug}`, selected.id, defaultModelId)
    : `/tools/${tool.slug}`;
  /*
   * ponytail: one serial call once the model is known. It is served from
   * Next's data cache after the first view each hour; fetch it speculatively
   * alongside the list if cold-cache latency ever shows up.
   */
  const facetTagIds = tags
    .filter((tag) => tag.kind === "facet")
    .map((tag) => tag.id);
  // Related reading needs the tags, so it rides this wave with the endpoints
  // call rather than adding a round trip of its own on model pages.
  const [endpoints, reading, modelBookmarked] = await Promise.all([
    selected ? getOpenRouterEndpoints(selected.id) : [],
    listContentSharingTags(supabase, facetTagIds, READING_LIMIT),
    // The model on screen has its own save (VIB-113). It needs `selected`,
    // so it rides this wave rather than the first.
    selected && auth.user
      ? isBookmarked(supabase, auth.user.id, {
          targetType: "tool",
          targetId: tool.id,
          modelId: selected.id,
        })
      : false,
  ]);

  // Both are optional per row; empty means unstated, and the row is dropped.
  const platforms = platformSummary(tool.platform);
  /*
   * The label alone, not "Beginner and up". The mockup's example copy reads
   * "Beginners → intermediate", which a single enum value cannot express —
   * printing a range from one value would be asserting something nobody
   * stated. One tier is what is stored, so one tier is what is shown.
   */
  const bestFor = tool.best_for
    ? ROLE_LEVELS.find((l) => l.value === tool.best_for)!.label
    : "";
  const tagSlugs = new Set(tags.map((tag) => tag.slug));
  const skillCategory = toSkillCategory(tool.skill_category);
  const outbound = safeOutboundUrl(tool.outbound_url);

  /*
   * after() runs once the response has been sent, so the counter never adds
   * latency to the page the visitor is waiting on, and a slow or failed
   * write cannot break the render.
   *
   * ponytail: this counts prefetches and crawlers as views. Fine for a
   * directory popularity signal; if view_count ever drives something that
   * matters, dedupe it against history_items (VIB-51) instead of guessing
   * at bot filtering here.
   */
  after(async () => {
    await incrementToolViews(supabase, tool.slug);
    if (auth.user) {
      await recordVisit(supabase, auth.user.id, {
        targetType: "tool",
        targetId: tool.id,
      });
    }
  });

  // The quick action's Compare: the editors' pairing if there is one,
  // otherwise this tool beside the first other tool in its category.
  const compareHref = comparisons[0]
    ? `/compare/${comparisons[0].slug}`
    : related[0]
      ? `/compare?tools=${tool.slug},${related[0].slug}`
      : null;

  /*
   * Four at-a-glance cards under the title (2026-12 redesign). A model
   * family shows the model on screen; every other tool shows the decision
   * facts. An unstated fact drops its card rather than printing a guess.
   */
  const glance: [string, string | null | undefined][] = selected
    ? [
        ["Featured model", modelDisplayName(selected.name)],
        [
          "Max context",
          selected.contextLength
            ? `${formatTokens(selected.contextLength)} tokens`
            : null,
        ],
        [
          "API price, per 1M",
          selected.price.input != null && selected.price.output != null
            ? `${formatUsd(selected.price.input)} / ${formatUsd(selected.price.output)}`
            : null,
        ],
        ["Models in family", String(members.length)],
      ]
    : [
        ["Pricing", tool.pricing_tier],
        ["Free tier", hasFreeTier(tool.pricing_tier) ? "Yes" : "No"],
        ["Best for", bestFor],
        ["Platform", platforms],
      ];
  const glanceCards = glance.filter((c): c is [string, string] =>
    Boolean(c[1]),
  );

  const facets = tags.filter((tag) => tag.kind === "facet");
  const useCases = tags.filter((tag) => tag.kind === "use_case");
  const hasLinks = links.outgoing.length + links.incoming.length > 0;
  const hasGuides =
    comparisons.length + guides.length + reading.length + related.length > 0;

  const overview = (
    <div className="min-w-0">
      {selected && defaultModelId && liveModels ? (
        <>
          <ModelPicker
            members={members}
            selectedId={selected.id}
            defaultId={defaultModelId}
            basePath={`/tools/${tool.slug}`}
          />
          {/*
            Saves the model on screen; the rail's Save still saves the
            family. Two separate bookmarks (VIB-113).
          */}
          <div className="mt-4">
            <BookmarkButton
              targetType="tool"
              targetId={tool.id}
              modelId={selected.id}
              modelName={modelDisplayName(selected.name)}
              bookmarked={modelBookmarked}
              returnTo={pageHref}
            />
          </div>
          <ModelSpecs
            model={selected}
            endpoints={endpoints}
            peers={[...liveModels.values()]}
            hasFreeVariant={liveModels.has(`${selected.id}:free`)}
          />
        </>
      ) : null}

      {skillFacts ? (
        <SkillFacts
          facts={skillFacts}
          slug={tool.slug}
          agentsExcluded={tool.skill_agents_excluded}
        />
      ) : null}

      <div className="bg-card border-border mt-8 rounded-2xl border p-5 first:mt-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold">Key info</h2>
          {outbound ? (
            <span className="text-muted-foreground text-xs">
              Tracked link · /go/{tool.slug}
            </span>
          ) : null}
        </div>
        {/*
          Platform and "Best for" are per-row optional, and an unstated one is
          omitted rather than rendered as "—": a directory that admits it does
          not know is worth more than one that fills the gap with a guess.
        */}
        <dl className="mt-3">
          {tool.pricing_tier ? (
            <Fact label="Pricing" value={tool.pricing_tier} />
          ) : null}
          {/*
            Derived from pricing_tier, not from the free-tier/open-source
            tags. The tags are partial curation. See lib/tool-facts.ts.
          */}
          <Fact
            label="Free tier"
            value={hasFreeTier(tool.pricing_tier) ? "Yes" : "No"}
          />
          <Fact
            label="Open source"
            value={isOpenSource(tool.pricing_tier, tagSlugs) ? "Yes" : "No"}
          />
          <Fact label="In collections" value={String(collectionCount)} />
          {platforms ? <Fact label="Platform" value={platforms} /> : null}
          <Fact label="Category" value={toolCategoryLabel(tool.category)} />
          {tool.category === "skills" ? (
            <>
              {skillCategory ? (
                <Fact
                  label="Skill category"
                  value={skillCategoryLabel(skillCategory)}
                />
              ) : null}
              <Fact
                label="Works in"
                value={worksInSummary(tool.skill_agents_excluded)}
              />
            </>
          ) : null}
          {bestFor ? <Fact label="Best for" value={bestFor} /> : null}
          {/* Editorial rows per tool (VIB-141); never a fixed row twice (VIB-143). */}
          {toKeyFacts(tool.key_facts)
            .filter(
              (fact) =>
                !FIXED_FACT_LABELS.has(fact.label) &&
                !(
                  tool.category === "skills" &&
                  SKILL_FACT_LABELS.has(fact.label)
                ),
            )
            .map((fact) => (
              <Fact key={fact.label} label={fact.label} value={fact.value} />
            ))}
        </dl>
      </div>

      <AdSlot id="tool-detail-body" className="mt-8" />
    </div>
  );

  const guidesPanel = (
    <div className="min-w-0">
      {comparisons.length ? (
        <>
          <h2 className="font-heading text-lg font-semibold">Compare</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {comparisons.map((c) => (
              <li key={c.id}>
                <ResourceCard
                  href={`/compare/${c.slug}`}
                  title={`${c.tool_a.name} vs ${c.tool_b.name}`}
                  eyebrow="Comparison"
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {guides.length ? (
        <>
          <h2 className="font-heading mt-8 text-lg font-semibold first:mt-0">
            Guided walkthroughs
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {guides.map((walkthrough) => (
              <li key={walkthrough.slug}>
                <ResourceCard
                  href={walkthroughHref(walkthrough.slug)}
                  title={walkthrough.title}
                  eyebrow="Walkthrough"
                  difficulty={walkthrough.role_level ?? undefined}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {related.length ? (
        <>
          <h2 className="font-heading mt-8 text-lg font-semibold first:mt-0">
            Similar in {toolCategoryLabel(tool.category)}
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {related.map((other) => (
              <li key={other.id}>
                <RelatedCard tool={other} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {reading.length ? (
        <>
          <div className="mt-8 flex items-baseline justify-between gap-2">
            <h2 className="font-heading text-lg font-semibold">
              Related reading
            </h2>
            <span className="text-muted-foreground text-xs">
              {reading.length} {reading.length === 1 ? "article" : "articles"}
            </span>
          </div>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {reading.map((item) => (
              <li key={item.id}>
                <ResourceCard {...contentView(item)} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );

  const tabs: PageTab[] = [
    {
      id: "overview",
      label: selected ? "Pick a model" : "Overview",
      icon: selected ? <IconCpu /> : <IconLayoutDashboard />,
      panel: overview,
    },
    ...(hasLinks
      ? [
          {
            id: "integrations",
            label: "Apps & integrations",
            icon: <IconPlugConnected />,
            panel: (
              <ToolLinks outgoing={links.outgoing} incoming={links.incoming} />
            ),
          },
        ]
      : []),
    ...(prompts.length
      ? [
          {
            id: "prompts",
            label: "Starter prompts",
            icon: <IconMessage2 />,
            panel: <StarterPrompts prompts={prompts} />,
          },
        ]
      : []),
    ...(hasGuides
      ? [
          {
            id: "guides",
            label: "Guides & alternatives",
            icon: <IconBook2 />,
            panel: guidesPanel,
          },
        ]
      : []),
  ];

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 p-6 md:py-8">
      <JsonLd
        data={[
          softwareApplicationLd(tool),
          breadcrumbLd([
            { name: "Tools", path: "/tools" },
            {
              name: toolCategoryLabel(tool.category),
              path: toolsHref({ category: tool.category }),
            },
            { name: tool.name, path: `/tools/${tool.slug}` },
          ]),
        ]}
      />

      {/* Hero (2026-12 redesign): breadcrumb and quick actions, then a bento. */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="text-muted-foreground text-sm"
          >
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/tools" className="hover:text-foreground">
                  Tools
                </Link>
              </li>
              <li aria-hidden className="opacity-50">
                ›
              </li>
              <li>
                <Link
                  href={toolsHref({ category: tool.category })}
                  className="hover:text-foreground"
                >
                  {toolCategoryLabel(tool.category)}
                </Link>
              </li>
              <li aria-hidden className="opacity-50">
                ›
              </li>
              <li aria-current="page" className="text-foreground">
                {tool.name}
              </li>
            </ol>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <BookmarkButton
              targetType="tool"
              targetId={tool.id}
              bookmarked={bookmarked}
              returnTo={pageHref}
            />
            {compareHref ? (
              <Link
                href={compareHref}
                className={buttonVariants({
                  variant: "outline",
                  className: "rounded-full",
                })}
              >
                <IconArrowsLeftRight aria-hidden />
                Compare
              </Link>
            ) : null}
            {outbound ? (
              <a
                // Through /go, never straight out — §06: the click has to be
                // logged before the visitor leaves, and a plain href cannot be.
                href={`/go/${tool.slug}`}
                target="_blank"
                rel={outboundRel(tool.is_affiliate)}
                className={buttonVariants({
                  variant: "outbound",
                  className: "rounded-full",
                })}
              >
                Visit {tool.name}
                <IconArrowUpRight aria-hidden />
              </a>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={toolsHref({ category: tool.category })}
                  className="bg-secondary border-border text-muted-foreground hover:text-foreground rounded-full border px-3 py-0.5 text-xs font-medium"
                >
                  {toolCategoryLabel(tool.category)}
                </Link>
                {tool.pricing_tier ? (
                  <PricingBadge tier={tool.pricing_tier} />
                ) : null}
                {members.length ? (
                  <span className="bg-secondary border-border text-muted-foreground rounded-full border px-3 py-0.5 text-xs font-medium">
                    {members.length} {members.length === 1 ? "model" : "models"}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-4">
                <span className="bg-card border-border text-primary flex size-14 shrink-0 items-center justify-center rounded-2xl border has-[img]:bg-white">
                  <ToolIcon tool={tool} className="size-7" />
                </span>
                <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
                  {tool.name}
                </h1>
              </div>
              {tool.tagline ? (
                <p className="text-lg text-pretty">{tool.tagline}</p>
              ) : null}
              {tool.description ? (
                <p className="text-muted-foreground max-w-2xl leading-relaxed whitespace-pre-line">
                  {tool.description}
                </p>
              ) : null}
            </div>

            {glanceCards.length ? (
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {glanceCards.map(([label, value]) => (
                  <div
                    key={label}
                    className="bg-card border-border flex flex-col gap-1 rounded-2xl border p-4"
                  >
                    <dt className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                      {label}
                    </dt>
                    <dd className="font-heading text-lg leading-snug font-semibold">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          {/*
            The design's artwork card. There is no per-tool artwork, so it
            shows the tool's mark and the tags it is filed under.
          */}
          <div className="bg-secondary border-border flex flex-col overflow-hidden rounded-2xl border">
            <div className="flex flex-1 items-center justify-center p-10">
              <span className="bg-card border-border text-primary flex size-28 items-center justify-center rounded-3xl border shadow-sm has-[img]:bg-white">
                <ToolIcon tool={tool} className="size-14" />
              </span>
            </div>
            {facets.length || useCases.length ? (
              <div className="border-border bg-card flex flex-wrap gap-1.5 border-t p-4">
                {/*
                  Facets only, plus use cases. Audience is "Best for" and
                  pricing has its own badge — a tag repeating either would be
                  the same fact in two places (the VIB-81 bug).
                */}
                {useCases.map((tag) => (
                  <Link
                    key={tag.id}
                    href={toolsHref({ use: tag.slug })}
                    className="bg-primary/10 text-primary hover:bg-primary/15 rounded-full px-2.5 py-0.5 text-xs font-medium"
                  >
                    {tag.name}
                  </Link>
                ))}
                {facets.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/tags/${tag.slug}`}
                    className="bg-secondary text-muted-foreground hover:text-foreground rounded-full px-2.5 py-0.5 text-xs font-medium"
                  >
                    #{tag.slug}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <PageTabs label={`${tool.name} sections`} tabs={tabs} />

        {/* Action rail, sticky beside every tab. */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
          <aside
            aria-label="Actions"
            className="bg-card border-border rounded-2xl border p-5"
          >
            <p className="font-heading font-semibold">{tool.name}</p>
            {tool.tagline ? (
              <p className="text-muted-foreground mt-1 text-sm">
                {tool.tagline}
              </p>
            ) : null}
            {outbound ? (
              <>
                <a
                  href={`/go/${tool.slug}`}
                  target="_blank"
                  rel={outboundRel(tool.is_affiliate)}
                  className={buttonVariants({
                    variant: "outbound",
                    size: "lg",
                    className: "mt-4 w-full rounded-full",
                  })}
                >
                  Try {tool.name}
                  <IconArrowUpRight aria-hidden />
                </a>
                <p className="text-muted-foreground mt-1.5 text-center text-xs">
                  Tracked link · /go/{tool.slug}
                </p>
              </>
            ) : null}
            {compareHref ? (
              <Link
                href={compareHref}
                className={buttonVariants({
                  variant: "outline",
                  className: "mt-3 w-full rounded-full",
                })}
              >
                <IconArrowsLeftRight aria-hidden />
                {comparisons[0]
                  ? `${comparisons[0].tool_a.name} vs ${comparisons[0].tool_b.name}`
                  : `Compare with ${related[0]?.name}`}
              </Link>
            ) : null}
            {auth.user ? null : (
              <p className="text-muted-foreground mt-3 text-center text-xs">
                Sign in to save this for later.
              </p>
            )}

            {/*
              The disclosure sits next to the link it describes, not only on
              /terms (VIB-57), and only when the tool actually is an affiliate
              link: saying "we may earn a commission" under a link that earns
              nothing trains readers to ignore it where it counts.
            */}
            {tool.is_affiliate && outbound ? (
              <p className="text-muted-foreground border-border mt-4 border-t pt-3 text-xs">
                We may earn a commission if you sign up through this link, at no
                extra cost to you. It never affects whether or how a tool is
                listed —{" "}
                <Link
                  className="underline underline-offset-4"
                  href="/terms#affiliate-disclosure"
                >
                  how this works
                </Link>
                .
              </p>
            ) : null}
          </aside>
          {/* Away from the Visit button, so an ad is never clicked by mistake. */}
          <AdSlot id="tool-detail-sidebar" className="hidden lg:block" />
        </div>
      </div>
    </main>
  );
}

function RelatedCard({ tool }: { tool: Tool }) {
  return (
    <Card className="hover:bg-muted/40 relative h-full transition-colors">
      <CardHeader>
        <CardTitle className="text-base">
          <Link
            href={`/tools/${tool.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {tool.name}
          </Link>
        </CardTitle>
        {tool.tagline ? (
          <p className="text-muted-foreground mt-1 text-sm">{tool.tagline}</p>
        ) : null}
        <Badge variant="secondary" className="mt-2 w-fit">
          {toolCategoryLabel(tool.category)}
        </Badge>
      </CardHeader>
    </Card>
  );
}
