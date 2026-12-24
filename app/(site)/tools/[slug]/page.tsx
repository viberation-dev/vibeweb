import { AdSlot } from "@/components/features/ads/AdSlot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { Fact } from "@/components/features/tools/Fact";
import { DifficultyBadge } from "@/components/features/resource/DifficultyBadge";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import {
  ModelBrowser,
  type BrowserModel,
} from "@/components/features/tools/ModelBrowser";
import { ModelSpecs } from "@/components/features/tools/ModelSpecs";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { SkillFacts } from "@/components/features/tools/SkillFacts";
import { StarterPrompts } from "@/components/features/tools/StarterPrompts";
import { ToolLinks } from "@/components/features/tools/ToolLinks";
import {
  IconAdjustmentsHorizontal,
  IconArrowRight,
  IconArrowUpRight,
  IconArrowsLeftRight,
  IconBook2,
  IconCircleCheck,
  IconLayoutDashboard,
  IconPlugConnected,
  IconRoute,
  IconTerminal2,
} from "@tabler/icons-react";

import { PageTabs, type PageTab } from "@/components/features/tools/PageTabs";
import { buttonVariants } from "@/components/ui/button";
import {
  getOpenRouterEndpoints,
  getOpenRouterModels,
} from "@/lib/integrations/openrouter";
import { createClient } from "@/lib/integrations/supabase/server";
import {
  MODEL_USE_CASES,
  TIER_BEST_FOR,
  bestUptime,
  familyMembers,
  formatTokens,
  formatUsd,
  modelDisplayName,
  modelTier,
  recommendModels,
  storedModelBestFor,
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
} from "@/lib/queries/tools";
import { toolCategoryLabel } from "@/lib/tool-categories";
import { platformSummary } from "@/lib/tool-platforms";
import { ROLE_LEVELS } from "@/lib/role-level";
import { hasFreeTier, isOpenSource } from "@/lib/tool-facts";
import { toolsHref } from "@/lib/tools-url";
import { breadcrumbLd, softwareApplicationLd } from "@/lib/structured-data";

type Props = {
  params: Promise<{ slug: string }>;
  /**
   * `model`: which model of a family to show (VIB-107). `for`: the task the
   * model picker recommends for (2026-12 redesign).
   */
  searchParams: Promise<{ model?: string; for?: string }>;
};

/** A family's current lineup; the rest fold under "Older models". */
const CURRENT_MODELS = 7;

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
  const { model: requestedModel, for: requestedFor } = await searchParams;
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
  const defaultModelId = pickMember(members, undefined, tool.openrouter_id)?.id;
  const useCase =
    MODEL_USE_CASES.find((task) => task.id === requestedFor)?.id ?? "fullstack";
  // The current lineup: the newest few, plus the featured model however old.
  const isCurrent = (id: string, i: number) =>
    i < CURRENT_MODELS || id === defaultModelId;
  const current = members.filter((m, i) => isCurrent(m.id, i));
  const recommendations = defaultModelId
    ? recommendModels(current, defaultModelId)
    : null;
  // A task with no ?model= opens on the model it recommends.
  const selected = pickMember(
    members,
    requestedModel ?? recommendations?.[useCase],
    tool.openrouter_id,
  );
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
  const compareLabel = comparisons[0]
    ? `${comparisons[0].tool_a.name} vs ${comparisons[0].tool_b.name}`
    : related[0]
      ? `Compare with ${related[0].name}`
      : null;

  const keyFacts = toKeyFacts(tool.key_facts);
  const madeBy = keyFacts.find((fact) => fact.label === "Made by")?.value;
  const facets = tags.filter((tag) => tag.kind === "facet");
  const useCases = tags.filter((tag) => tag.kind === "use_case");
  const hasLinks = links.outgoing.length + links.incoming.length > 0;
  const hasGuides =
    comparisons.length + guides.length + reading.length + related.length > 0;

  // "Claude Sonnet 5" on the Claude page reads "Sonnet 5", as in the design.
  const shortName = (name: string) => {
    const display = modelDisplayName(name);
    return display.startsWith(`${tool.name} `)
      ? display.slice(tool.name.length + 1)
      : display;
  };
  const featured = members.find((m) => m.id === defaultModelId);
  const maxContext = Math.max(0, ...current.map((m) => m.contextLength ?? 0));
  const uptime = bestUptime(endpoints.map((endpoint) => endpoint.uptime));
  const dollars = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

  /*
   * Four at-a-glance cards (2026-12 redesign). A model family shows the
   * featured model and the live numbers; every other tool shows the decision
   * facts. The last card is the highlighted one. An unstated fact drops its
   * card rather than printing a guess.
   */
  const glance: {
    label: string;
    value: string | null | undefined;
    good?: boolean;
  }[] = featured
    ? [
        { label: "Flagship pick", value: shortName(featured.name) },
        {
          label: "Max context",
          value: maxContext ? `${formatTokens(maxContext)} tokens` : null,
        },
        {
          label: "API pricing",
          value:
            featured.price.input !== null && featured.price.output !== null
              ? `${dollars(featured.price.input)} / ${dollars(featured.price.output)}`
              : null,
        },
        {
          label: "24h uptime",
          value: uptime !== null ? `${uptime.toFixed(2)}%` : null,
          good: true,
        },
      ]
    : [
        { label: "Pricing", value: tool.pricing_tier },
        { label: "Best for", value: bestFor },
        { label: "Platform", value: platforms },
        {
          label: "Free tier",
          value: hasFreeTier(tool.pricing_tier) ? "Yes" : "No",
          good: hasFreeTier(tool.pricing_tier),
        },
      ];
  const glanceCards = glance.filter((card) => Boolean(card.value));

  // The artwork card's footer: what the data is, and what the tool does.
  const selectedCaps = selected
    ? [
        selected.parameters.includes("tools") ? "Tools" : null,
        selected.inputs.includes("image") ? "Vision" : null,
        selected.parameters.includes("reasoning") ||
        selected.parameters.includes("include_reasoning")
          ? "Thinking"
          : null,
      ].filter(Boolean)
    : [];

  // Staff's line for a model (2026-12), else its tier's.
  const editorialBestFor = storedModelBestFor(tool.model_best_for);
  const bestForModel = (m: { id: string; price: { input: number | null } }) =>
    editorialBestFor[m.id] ?? TIER_BEST_FOR[modelTier(m.price.input)];

  const browserModels: BrowserModel[] = members.map((m, i) => {
    const tier = modelTier(m.price.input);
    return {
      id: m.id,
      name: modelDisplayName(m.name),
      tier,
      best: bestForModel(m),
      context: m.contextLength ? `${formatTokens(m.contextLength)} ctx` : null,
      price:
        m.price.input !== null && m.price.output !== null
          ? `${formatUsd(m.price.input)} in · ${formatUsd(m.price.output)} out`
          : null,
      older: !isCurrent(m.id, i),
    };
  });

  const disclosure =
    tool.is_affiliate && outbound ? (
      /*
        The disclosure sits next to the link it describes, not only on /terms
        (VIB-57), and only when the tool actually is an affiliate link: saying
        "we may earn a commission" under a link that earns nothing trains
        readers to ignore it where it counts.
      */
      <p className="text-muted-foreground text-xs">
        We may earn a commission if you sign up through this link, at no extra
        cost to you. It never affects whether or how a tool is listed —{" "}
        <Link
          className="underline underline-offset-4"
          href="/terms#affiliate-disclosure"
        >
          how this works
        </Link>
        .
      </p>
    ) : null;

  const compareButton = compareHref ? (
    <Link
      href={compareHref}
      className={buttonVariants({
        variant: "secondary",
        className: "w-full rounded-chip",
      })}
    >
      <IconArrowsLeftRight aria-hidden />
      {compareLabel}
    </Link>
  ) : null;

  const tryButton = (label: string) =>
    outbound ? (
      <a
        // Through /go, never straight out — §06: the click has to be logged
        // before the visitor leaves, and a plain href cannot be.
        href={`/go/${tool.slug}`}
        target="_blank"
        rel={outboundRel(tool.is_affiliate)}
        className={buttonVariants({
          size: "lg",
          className: "w-full rounded-chip",
        })}
      >
        {label}
        <IconArrowUpRight aria-hidden />
      </a>
    ) : null;

  const keyInfo = (
    <div className="bg-card border-border rounded-2xl border p-card-md md:p-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-heading text-xl font-semibold">Key info</h2>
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
          Derived from pricing_tier, not from the free-tier/open-source tags.
          The tags are partial curation. See lib/tool-facts.ts.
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
        <Fact label="Category" value={toolCategoryLabel(tool.category)} />
        {platforms ? <Fact label="Platform" value={platforms} /> : null}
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
        {keyFacts
          .filter(
            (fact) =>
              !FIXED_FACT_LABELS.has(fact.label) &&
              !(
                tool.category === "skills" && SKILL_FACT_LABELS.has(fact.label)
              ),
          )
          .map((fact) => (
            <Fact key={fact.label} label={fact.label} value={fact.value} />
          ))}
        {/*
          Use cases link to the directory filtered by them, facets to /tags.
          Audience and pricing are rows above, so no tag repeats them (VIB-81).
        */}
        {useCases.length ? (
          <Fact
            label="Use cases"
            value={
              <span className="inline-flex flex-wrap justify-end gap-1.5">
                {useCases.map((tag) => (
                  <Link
                    key={tag.id}
                    href={toolsHref({ use: tag.slug })}
                    className="bg-primary/10 text-primary hover:bg-primary/15 rounded-chip px-2.5 py-0.5 text-xs font-medium"
                  >
                    {tag.name}
                  </Link>
                ))}
              </span>
            }
          />
        ) : null}
        {facets.length ? (
          <Fact
            label="Tags"
            value={
              <span className="inline-flex flex-wrap justify-end gap-1.5">
                {facets.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/tags/${tag.slug}`}
                    className="bg-secondary text-muted-foreground hover:text-foreground rounded-chip px-2.5 py-0.5 text-xs font-medium"
                  >
                    #{tag.slug}
                  </Link>
                ))}
              </span>
            }
          />
        ) : null}
      </dl>
    </div>
  );

  const overview = (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-8">
        {selected && recommendations ? (
          <ModelBrowser
            familyName={tool.name}
            models={browserModels}
            selectedId={selected.id}
            useCase={useCase}
            recommendations={recommendations}
            basePath={`/tools/${tool.slug}`}
          />
        ) : null}
        {skillFacts ? (
          <SkillFacts
            facts={skillFacts}
            slug={tool.slug}
            agentsExcluded={tool.skill_agents_excluded}
          />
        ) : null}
        {keyInfo}
        <AdSlot id="tool-detail-body" />
      </div>

      {/* The inspector, sticky beside the models (or the actions, elsewhere). */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-20">
        {selected && liveModels && recommendations ? (
          <ModelSpecs
            model={selected}
            endpoints={endpoints}
            peers={[...liveModels.values()]}
            hasFreeVariant={liveModels.has(`${selected.id}:free`)}
            tier={modelTier(selected.price.input)}
            recommended={selected.id === recommendations[useCase]}
            bestFor={bestForModel(selected)}
            actions={
              <div className="border-border flex flex-col gap-2 border-t pt-5">
                {/*
                  Saves the model on screen; the hero's Save saves the
                  family. Two separate bookmarks (VIB-113).
                */}
                <div className="[&_button]:w-full [&_button]:rounded-chip">
                  <BookmarkButton
                    targetType="tool"
                    targetId={tool.id}
                    modelId={selected.id}
                    modelName={modelDisplayName(selected.name)}
                    bookmarked={modelBookmarked}
                    returnTo={pageHref}
                  />
                </div>
                {tryButton("Try this model")}
                {compareButton}
                {disclosure}
              </div>
            }
          />
        ) : (
          <aside
            aria-label="Actions"
            className="bg-card border-border flex flex-col gap-gutter-sm rounded-2xl border p-card-md md:p-card"
          >
            <p className="font-heading text-lg font-semibold">{tool.name}</p>
            {tool.tagline ? (
              <p className="text-muted-foreground -mt-2 text-sm">
                {tool.tagline}
              </p>
            ) : null}
            {tryButton(`Try ${tool.name}`)}
            {compareButton}
            {auth.user ? null : (
              <p className="text-muted-foreground text-center text-xs">
                Sign in to save this for later.
              </p>
            )}
            {disclosure}
          </aside>
        )}
        {/* Away from the Visit button, so an ad is never clicked by mistake. */}
        <AdSlot id="tool-detail-sidebar" className="hidden lg:block" />
      </div>
    </div>
  );

  // A guide row (2026-12 redesign): title, a line under it, an arrow.
  const guideRow = (
    href: string,
    title: string,
    sub: React.ReactNode,
    icon: React.ReactNode,
  ) => (
    <Link
      href={href}
      className="bg-card border-border hover:border-primary group flex items-center gap-3 rounded-xl border p-card-sm transition-colors"
    >
      <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs">
          {sub}
        </span>
      </span>
      <IconArrowRight
        aria-hidden
        className="text-muted-foreground group-hover:text-primary size-4 shrink-0"
      />
    </Link>
  );

  const guidesPanel = (
    <div className="flex flex-col gap-10">
      {comparisons.length || guides.length || related.length ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {comparisons.length || guides.length ? (
            <div className="flex flex-col gap-6">
              {guides.length ? (
                <div className="flex flex-col gap-3">
                  <h2 className="font-heading text-lg font-semibold">
                    Guided walkthroughs
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {guides.map((walkthrough) => (
                      <li key={walkthrough.slug}>
                        {guideRow(
                          walkthroughHref(walkthrough.slug),
                          walkthrough.title,
                          <>
                            {walkthrough.role_level ? (
                              <DifficultyBadge level={walkthrough.role_level} />
                            ) : null}
                            Hands-on walkthrough
                          </>,
                          <IconRoute />,
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {comparisons.length ? (
                <div className="flex flex-col gap-3">
                  <h2 className="font-heading text-lg font-semibold">
                    Head-to-head comparisons
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {comparisons.map((c) => (
                      <li key={c.id}>
                        {guideRow(
                          `/compare/${c.slug}`,
                          `${c.tool_a.name} vs ${c.tool_b.name}`,
                          "Editor's comparison",
                          <IconArrowsLeftRight />,
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
          {related.length ? (
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-lg font-semibold">
                {tool.category === "models"
                  ? "Similar model families"
                  : `Similar in ${toolCategoryLabel(tool.category)}`}
              </h2>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {related.map((other) => (
                  <li key={other.id}>
                    <Link
                      href={`/tools/${other.slug}`}
                      className="bg-card border-border hover:border-primary flex h-full items-start gap-3 rounded-xl border p-card-sm transition-colors"
                    >
                      <span className="bg-secondary text-primary flex size-9 shrink-0 items-center justify-center rounded-lg has-[img]:bg-white">
                        <ToolIcon tool={other} className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium">{other.name}</span>
                        {other.tagline ? (
                          <span className="text-muted-foreground line-clamp-2 text-xs">
                            {other.tagline}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
      {reading.length ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-heading text-lg font-semibold">
              Related reading
            </h2>
            <span className="text-muted-foreground text-xs">
              {reading.length} {reading.length === 1 ? "article" : "articles"}
            </span>
          </div>
          <ul className="grid gap-gutter md:grid-cols-2">
            {reading.map((item) => (
              <li key={item.id}>
                <ResourceCard {...contentView(item)} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );

  const tabs: PageTab[] = [
    {
      id: "overview",
      label: selected ? "Pick a model" : "Overview",
      icon: selected ? <IconAdjustmentsHorizontal /> : <IconLayoutDashboard />,
      panel: overview,
    },
    ...(hasLinks
      ? [
          {
            id: "integrations",
            label: "Apps & integrations",
            icon: <IconPlugConnected />,
            panel: (
              <ToolLinks
                name={tool.name}
                outgoing={links.outgoing}
                incoming={links.incoming}
              />
            ),
          },
        ]
      : []),
    ...(prompts.length
      ? [
          {
            id: "prompts",
            label: "Starter prompts",
            icon: <IconTerminal2 />,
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

  const chip = "rounded-chip px-3 py-0.5 text-xs font-medium tabular-nums";

  return (
    <main className="w-full">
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

      {/* Hero band (2026-12 redesign): breadcrumb and quick actions, then a bento. */}
      <section className="bg-secondary border-border border-b">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Breadcrumb"
              className="text-muted-foreground text-sm"
            >
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <Link href="/tools" className="hover:text-primary">
                    Tools
                  </Link>
                </li>
                <li aria-hidden className="opacity-50">
                  ›
                </li>
                <li>
                  <Link
                    href={toolsHref({ category: tool.category })}
                    className="hover:text-primary"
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
            <div className="flex flex-wrap items-center gap-2 [&_button]:rounded-chip">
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
                    className: "rounded-chip",
                  })}
                >
                  <IconArrowsLeftRight aria-hidden />
                  Compare
                </Link>
              ) : null}
              {outbound ? (
                <a
                  href={`/go/${tool.slug}`}
                  target="_blank"
                  rel={outboundRel(tool.is_affiliate)}
                  className={buttonVariants({
                    variant: "outbound",
                    className: "rounded-chip",
                  })}
                >
                  Visit {tool.name}
                  <IconArrowUpRight aria-hidden />
                </a>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="bg-card border-border flex flex-col justify-between gap-gutter-xl rounded-2xl border p-card md:p-[calc(var(--card-pad)*7/6)]">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {madeBy ? (
                    <span className={`${chip} bg-primary/10 text-primary`}>
                      {madeBy}
                    </span>
                  ) : null}
                  {tool.pricing_tier ? (
                    <span className={`${chip} bg-primary/10 text-foreground`}>
                      {tool.pricing_tier}
                    </span>
                  ) : null}
                  {members.length ? (
                    <span
                      className={`${chip} bg-secondary text-muted-foreground`}
                    >
                      {members.length}{" "}
                      {members.length === 1 ? "model" : "models"}
                    </span>
                  ) : (
                    <Link
                      href={toolsHref({ category: tool.category })}
                      className={`${chip} bg-secondary text-muted-foreground hover:text-foreground`}
                    >
                      {toolCategoryLabel(tool.category)}
                    </Link>
                  )}
                </div>
                <div className="flex flex-col gap-3">
                  <h1 className="font-heading text-[2rem] leading-[1.1] font-bold tracking-tight text-balance md:text-[2.75rem]">
                    {tool.name}
                    {tool.tagline
                      ? ` — ${tool.tagline.replace(/\.$/, "")}`
                      : null}
                  </h1>
                  {tool.description ? (
                    <p className="text-muted-foreground max-w-2xl text-lg leading-relaxed text-pretty whitespace-pre-line">
                      {tool.description}
                    </p>
                  ) : null}
                </div>
              </div>

              {glanceCards.length ? (
                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {glanceCards.map((card) => (
                    <div
                      key={card.label}
                      className={
                        card.good
                          ? "bg-success/15 border-success/30 flex flex-col gap-1 rounded-xl border p-3.5"
                          : "bg-secondary border-border flex flex-col gap-1 rounded-xl border p-3.5"
                      }
                    >
                      <dt
                        className={
                          card.good
                            ? "text-success text-xs"
                            : "text-muted-foreground text-xs"
                        }
                      >
                        {card.label}
                      </dt>
                      <dd
                        className={
                          card.good
                            ? "font-heading text-success text-lg font-semibold tabular-nums"
                            : "font-heading text-lg font-semibold tabular-nums"
                        }
                      >
                        {card.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>

            {/* The design's editorial artwork card, with the tool's mark on it. */}
            <div className="bg-card border-border flex flex-col overflow-hidden rounded-2xl border">
              <div className="relative min-h-56 flex-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/tool-hero.webp"
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
                <span className="bg-card/90 border-border text-primary absolute bottom-4 left-4 flex size-12 items-center justify-center rounded-xl border has-[img]:bg-white">
                  <ToolIcon tool={tool} className="size-6" />
                </span>
              </div>
              <div className="border-border flex items-center justify-between gap-2 border-t px-4 py-3 text-xs">
                <span className="text-muted-foreground">
                  {selected
                    ? "Live telemetry · OpenRouter"
                    : toolCategoryLabel(tool.category)}
                </span>
                {selected && selectedCaps.length ? (
                  <span className="text-success inline-flex items-center gap-1">
                    <IconCircleCheck aria-hidden className="size-3.5" />
                    {selectedCaps.join(" · ")}
                  </span>
                ) : useCases.length ? (
                  <span className="text-success inline-flex items-center gap-1">
                    <IconCircleCheck aria-hidden className="size-3.5" />
                    {useCases
                      .slice(0, 2)
                      .map((tag) => tag.name)
                      .join(" · ")}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <PageTabs label={`${tool.name} sections`} tabs={tabs} />
      </div>
    </main>
  );
}
