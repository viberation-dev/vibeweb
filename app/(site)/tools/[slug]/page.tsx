import { AdSlot } from "@/components/features/ads/AdSlot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { Fact } from "@/components/features/tools/Fact";
import { DifficultyBadge } from "@/components/features/resource/DifficultyBadge";
import { pillClass } from "@/components/features/resource/pill";
import {
  ModelList,
  TaskPicker,
  type BrowserModel,
} from "@/components/features/tools/ModelBrowser";
import { ModelSpecs } from "@/components/features/tools/ModelSpecs";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { SkillDetail } from "@/components/features/skills/SkillDetail";
import { StarterPrompts } from "@/components/features/tools/StarterPrompts";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { ToolLinks } from "@/components/features/tools/ToolLinks";
import {
  IconAdjustmentsHorizontal,
  IconAffiliate,
  IconArrowRight,
  IconArrowUpRight,
  IconArrowsLeftRight,
  IconBook2,
  IconChevronRight,
  IconCircleCheck,
  IconLayoutDashboard,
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
import { cn } from "@/lib/utils";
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

/** Every listed skill, for a skill page's switcher and its related list. */
const SKILL_LIMIT = 100;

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
      pageSize:
        tool.category === "skills" ? SKILL_LIMIT : RELATED_LIMIT + 1,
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
    // A design skill's neighbours are design skills. Stable, so the rest keep their order.
    .sort(
      (a, b) =>
        Number(b.skill_category === tool.skill_category) -
        Number(a.skill_category === tool.skill_category),
    )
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
  // The side card's Compare: this tool, the editors' rival if there is one,
  // then its nearest neighbours, three in all.
  const editorRivals = comparisons.map((c) =>
    c.tool_a.slug === tool.slug ? c.tool_b : c.tool_a,
  );
  const rivals = [
    ...new Map(
      [...editorRivals, ...related].map((t) => [t.slug, t.name]),
    ),
  ]
    .slice(0, 2)
    .map(([slug, name]) => ({ slug, name }));
  const rivalsHref = rivals.length
    ? `/compare?tools=${[tool, ...rivals].map((t) => t.slug).join(",")}`
    : compareHref;
  const rivalsLabel = rivals.length
    ? `Compare vs ${rivals.map((t) => t.name).join(" & ")}`
    : "Compare";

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
        { label: "Flagship Pick", value: shortName(featured.name) },
        {
          label: "Max Context",
          value: maxContext ? `${formatTokens(maxContext)} tokens` : null,
        },
        {
          label: "API Pricing",
          value:
            featured.price.input !== null && featured.price.output !== null
              ? `${dollars(featured.price.input)} / ${dollars(featured.price.output)}`
              : null,
        },
        {
          label: "24h Uptime",
          value: uptime !== null ? `${uptime.toFixed(2)}%` : null,
          good: true,
        },
      ]
    : [
        { label: "Pricing", value: tool.pricing_tier },
        { label: "Best For", value: bestFor },
        { label: "Platform", value: platforms },
        {
          label: "Free Tier",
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

  const compareButton = rivalsHref ? (
    <Link
      href={rivalsHref}
      className={buttonVariants({
        variant: "secondary",
        className:
          "h-auto min-h-9 w-full rounded-chip py-1.5 text-center text-xs whitespace-normal",
      })}
    >
      {rivalsLabel}
    </Link>
  ) : null;

  const tryButton = (label: string, shortLabel = label) =>
    outbound ? (
      <a
        // Through /go, never straight out — §06: the click has to be logged
        // before the visitor leaves, and a plain href cannot be.
        href={`/go/${tool.slug}`}
        target="_blank"
        rel={outboundRel(tool.is_affiliate)}
        className={buttonVariants({
          className:
            "w-full rounded-chip text-xs md:h-10 md:text-sm md:font-semibold",
        })}
      >
        <span className="md:hidden">{shortLabel}</span>
        <span className="hidden md:inline">{label}</span>
        <IconArrowUpRight aria-hidden />
      </a>
    ) : null;

  const keyInfo = (
    <div className="bg-card border-border rounded-2xl border p-card-sm md:p-card">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold">Key info</h2>
        {outbound ? (
          <span className="text-muted-foreground text-[0.6875rem] font-medium">
            <span className="hidden md:inline">Tracked link · </span>/go/
            {tool.slug}
          </span>
        ) : null}
      </div>
      {/*
        Platform and "Best for" are per-row optional, and an unstated one is
        omitted rather than rendered as "—": a directory that admits it does
        not know is worth more than one that fills the gap with a guess.
      */}
      <dl className="mt-2 md:mt-3">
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
        <Fact
          label="In collections"
          value={
            collectionCount ? (
              <Link
                href="/collections"
                className="text-primary tabular-nums hover:underline"
              >
                {collectionCount}
              </Link>
            ) : (
              "0"
            )
          }
        />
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
                    className="bg-primary/10 text-primary-ink hover:bg-primary/15 rounded-chip px-2.5 py-0.5 text-xs font-medium"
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
    /*
      On phones the inspector sits right under the task picker, so a pick
      shows its result without scrolling past the list. From lg it is the
      sticky right column. The 1fr row takes any slack, so a tall inspector
      never stretches the picker.
    */
    <div className="grid grid-cols-1 items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr]">
      {selected && recommendations ? (
        <TaskPicker
          modelCount={members.length}
          maxContext={maxContext ? formatTokens(maxContext) : null}
          useCase={useCase}
          recommendations={recommendations}
          basePath={`/tools/${tool.slug}`}
        />
      ) : null}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-4 md:gap-6 lg:col-start-1",
          selected && "order-1 lg:order-none",
        )}
      >
        {selected && recommendations ? (
          <ModelList
            familyName={tool.name}
            models={browserModels}
            selectedId={selected.id}
            useCase={useCase}
            recommendations={recommendations}
            basePath={`/tools/${tool.slug}`}
          />
        ) : null}
        {keyInfo}
        <AdSlot id="tool-detail-body" />
      </div>

      {/* The inspector, sticky beside the models (or the actions, elsewhere). */}
      <div className="flex min-w-0 flex-col gap-4 md:gap-6 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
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
              <div className="border-border flex flex-col gap-1 border-t pt-2 md:gap-2">
                {/*
                  Saves the model on screen; the hero's Save saves the
                  family. Two separate bookmarks (VIB-113).
                */}
                <div className="[&_button]:bg-secondary grid grid-cols-2 gap-1 md:grid-cols-1 md:gap-2 [&_button]:w-full [&_button]:rounded-chip [&_button]:text-xs md:[&_button]:h-10">
                  <BookmarkButton
                    targetType="tool"
                    targetId={tool.id}
                    modelId={selected.id}
                    modelName={modelDisplayName(selected.name)}
                    bookmarked={modelBookmarked}
                    returnTo={pageHref}
                  />
                  {tryButton("Try this model", "Try model")}
                </div>
                {compareButton}
                {disclosure}
              </div>
            }
          />
        ) : (
          <aside
            aria-label="Actions"
            className="bg-card border-border flex flex-col gap-gutter-sm rounded-2xl border p-card-sm md:p-card"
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

  const panelClass =
    "bg-card border-border flex flex-col gap-2 md:gap-gutter-sm rounded-2xl border p-card-sm md:p-card";
  const panelTitle = "font-heading text-lg font-semibold";
  const tileClass =
    "bg-secondary border-border hover:border-primary h-full rounded-xl border p-[calc(var(--card-pad)/2)] transition-colors";

  // A guide row (2026-12 redesign): title, a line under it, an arrow.
  const guideRow = (href: string, title: string, sub: string) => (
    <Link
      href={href}
      className={cn(tileClass, "flex items-center justify-between gap-2 md:gap-3")}
    >
      <span className="min-w-0">
        <span className="font-heading block font-semibold">{title}</span>
        <span className="text-muted-foreground block text-[0.8125rem]">
          {sub}
        </span>
      </span>
      <IconArrowRight aria-hidden className="text-primary size-4.5 shrink-0" />
    </Link>
  );

  const guidesPanel = (
    <div className="flex flex-col gap-4 md:gap-6">
      {comparisons.length || guides.length || related.length ? (
        <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
          {guides.length ? (
            <section className={panelClass}>
              <h2 className={panelTitle}>Guided Walkthroughs</h2>
              <ul className="flex flex-col gap-2 md:gap-3">
                {guides.map((walkthrough) => {
                  const level = ROLE_LEVELS.find(
                    (l) => l.value === walkthrough.role_level,
                  )?.label;
                  return (
                    <li key={walkthrough.slug}>
                      {guideRow(
                        walkthroughHref(walkthrough.slug),
                        walkthrough.title,
                        [level, `Hands-on with ${tool.name}`]
                          .filter(Boolean)
                          .join(" · "),
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
          {related.length ? (
            <section className={cn(panelClass, tool.category === "skills" && "lg:only:col-span-2")}>
              <h2 className={panelTitle}>
                {tool.category === "models"
                  ? "Similar Model Families"
                  : tool.category === "skills"
                    ? "Similar skills"
                    : `Similar in ${toolCategoryLabel(tool.category)}`}
              </h2>
              <ul className="grid grid-cols-2 gap-1 md:gap-2">
                {related.map((other) => (
                  <li key={other.id}>
                    <Link
                      href={`/tools/${other.slug}`}
                      className={cn(tileClass, "block p-[calc(var(--card-pad)/3)] md:p-[calc(var(--card-pad)/2)]")}
                    >
                      <span className="font-heading block font-semibold">
                        {other.name}
                      </span>
                      {other.tagline ? (
                        <span className="text-muted-foreground line-clamp-2 text-[0.8125rem] leading-[1.125rem]">
                          {other.tagline}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {comparisons.length ? (
            <section className={cn(panelClass, "lg:col-span-2")}>
              <h2 className={panelTitle}>Head-to-Head Comparisons</h2>
              <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-gutter-sm">
                {comparisons.map((c) => (
                  <li key={c.id}>
                    {guideRow(
                      `/compare/${c.slug}`,
                      `${c.tool_a.name} vs ${c.tool_b.name}`,
                      "Editor's comparison",
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
      {reading.length ? (
        <section className={panelClass}>
          <div className="flex items-center justify-between gap-2">
            <h2 className={panelTitle}>Related reading</h2>
            <span className="text-muted-foreground text-[0.6875rem] font-medium">
              {reading.length} {reading.length === 1 ? "article" : "articles"}
            </span>
          </div>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-gutter-sm">
            {reading.map(contentView).map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className={cn(
                    tileClass,
                    "flex flex-col justify-between gap-1 md:gap-3 md:p-card-sm",
                  )}
                >
                  <span className="flex flex-col gap-1">
                    <span className="text-muted-foreground text-[0.6875rem] font-medium tracking-wider uppercase">
                      {item.eyebrow}
                    </span>
                    <span className="font-heading font-semibold">
                      {item.title}
                    </span>
                    {item.description ? (
                      <span className="text-muted-foreground hidden text-[0.8125rem] leading-[1.125rem] md:line-clamp-2">
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-muted-foreground flex flex-wrap items-center gap-2 text-[0.6875rem] font-medium tabular-nums">
                    {item.difficulty ? (
                      <DifficultyBadge level={item.difficulty} />
                    ) : null}
                    {item.meta}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );

  /*
   * A skill is a file to read before installing, not a product to weigh up,
   * so it gets its own layout (2026-12 redesign). Same URL, data and actions.
   */
  if (tool.category === "skills") {
    return (
      <main className="w-full">
        <JsonLd
          data={[
            softwareApplicationLd(tool),
            breadcrumbLd([
              { name: "Skills", path: "/skills" },
              { name: tool.name, path: `/tools/${tool.slug}` },
            ]),
          ]}
        />
        <SkillDetail
          tool={tool}
          facts={skillFacts}
          skills={sameCategory
            .map(({ slug, name }) => ({ slug, name }))
            .sort((a, b) => a.name.localeCompare(b.name))}
          save={
            <BookmarkButton
              targetType="tool"
              targetId={tool.id}
              bookmarked={bookmarked}
              returnTo={pageHref}
              pillLabel="Save skill"
            />
          }
          compareHref={compareHref}
          visit={
            <>
              {outbound ? (
                <a
                  href={`/go/${tool.slug}`}
                  target="_blank"
                  rel={outboundRel(tool.is_affiliate)}
                  className={pillClass}
                >
                  Visit the source
                  <IconArrowUpRight aria-hidden className="size-4" />
                </a>
              ) : null}
              {disclosure}
            </>
          }
          keyInfo={
            <>
              {keyInfo}
              <AdSlot id="tool-detail-body" />
            </>
          }
          more={
            <>
              {hasLinks ? (
                <ToolLinks
                  name={tool.name}
                  madeBy={madeBy}
                  outgoing={links.outgoing}
                  incoming={links.incoming}
                />
              ) : null}
              {prompts.length ? (
                <section className="flex flex-col gap-3">
                  <h2 className={panelTitle}>Starter prompts</h2>
                  <StarterPrompts prompts={prompts} />
                </section>
              ) : null}
              {hasGuides ? guidesPanel : null}
              <AdSlot id="tool-detail-sidebar" className="hidden lg:block" />
            </>
          }
        />
      </main>
    );
  }

  const tabs: PageTab[] = [
    {
      id: "overview",
      label: selected ? "Pick a Model" : "Overview",
      icon: selected ? <IconAdjustmentsHorizontal /> : <IconLayoutDashboard />,
      panel: overview,
    },
    ...(hasLinks
      ? [
          {
            id: "integrations",
            label: "Apps & Integrations",
            shortLabel: "Apps",
            icon: <IconAffiliate />,
            panel: (
              <ToolLinks
                name={tool.name}
                madeBy={madeBy}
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
            label: "Starter Prompts",
            shortLabel: "Prompts",
            icon: <IconTerminal2 />,
            panel: <StarterPrompts prompts={prompts} />,
          },
        ]
      : []),
    ...(hasGuides
      ? [
          {
            id: "guides",
            label: "Guides & Alternatives",
            shortLabel: "Guides",
            icon: <IconBook2 />,
            panel: guidesPanel,
          },
        ]
      : []),
  ];

  const chip = "rounded-chip px-2 py-0.5 text-[0.6875rem] leading-4 font-medium tabular-nums md:px-3";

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
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-4 md:gap-4 md:px-6 md:py-6">
          <div className="flex flex-wrap items-center justify-between gap-2 md:gap-3">
            <nav
              aria-label="Breadcrumb"
              className="text-muted-foreground w-full text-xs font-medium sm:w-auto"
            >
              <ol className="flex flex-wrap items-center gap-1">
                <li>
                  <Link href="/tools" className="hover:text-primary">
                    Tools
                  </Link>
                </li>
                <li aria-hidden>
                  <IconChevronRight className="size-3.5" />
                </li>
                <li>
                  <Link
                    href={toolsHref({ category: tool.category })}
                    className="hover:text-primary"
                  >
                    {toolCategoryLabel(tool.category)}
                  </Link>
                </li>
                <li aria-hidden>
                  <IconChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="text-foreground">
                  {tool.name}
                </li>
              </ol>
            </nav>
            <div className="flex flex-wrap items-center gap-1 [&_button]:h-8 md:[&_button]:h-9">
              <BookmarkButton
                targetType="tool"
                targetId={tool.id}
                bookmarked={bookmarked}
                returnTo={pageHref}
                pillLabel="Save tool"
              />
              {compareHref ? (
                <Link
                  href={compareHref}
                  className={cn(pillClass, "h-8 md:h-9")}
                >
                  <IconArrowsLeftRight aria-hidden className="size-4" />
                  Compare
                </Link>
              ) : null}
              {outbound ? (
                <a
                  href={`/go/${tool.slug}`}
                  target="_blank"
                  rel={outboundRel(tool.is_affiliate)}
                  className={cn(
                    pillClass,
                    "bg-highlight text-highlight-foreground hover:bg-highlight-hover h-8 border-transparent hover:border-transparent md:h-9",
                  )}
                >
                  Visit {tool.name}
                  <IconArrowUpRight aria-hidden className="size-4" />
                </a>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-gutter-sm md:gap-gutter-xl lg:grid-cols-[minmax(0,1fr)_400px]">
            <div className="bg-card border-border flex flex-col justify-between gap-gutter-sm rounded-2xl border p-card-sm md:gap-gutter md:p-card">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-1">
                  {madeBy ? (
                    <span className={`${chip} bg-primary/10 text-primary-ink`}>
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
                <div className="flex flex-col gap-1 md:gap-2">
                  <h1 className="font-heading text-3xl leading-9 font-bold tracking-tight text-balance md:text-[2.5rem] md:leading-[2.875rem]">
                    {tool.name}
                    {tool.tagline
                      ? ` — ${tool.tagline.replace(/\.$/, "")}`
                      : null}
                  </h1>
                  {tool.description ? (
                    <p className="text-muted-foreground max-w-2xl text-sm leading-[1.3125rem] text-pretty md:text-base md:leading-6 whitespace-pre-line">
                      {tool.description}
                    </p>
                  ) : null}
                </div>
              </div>

              {glanceCards.length ? (
                <dl className="grid grid-cols-2 gap-1 sm:grid-cols-4 sm:gap-2">
                  {glanceCards.map((card) => (
                    <div
                      key={card.label}
                      className={
                        card.good
                          ? "bg-success/15 border-border flex flex-col gap-0.5 rounded-xl border p-2 md:gap-1 md:p-3"
                          : "bg-secondary border-border flex flex-col gap-0.5 rounded-xl border p-2 md:gap-1 md:p-3"
                      }
                    >
                      <dt
                        className={
                          card.good
                            ? "text-success text-[0.6875rem] leading-4 font-medium"
                            : "text-muted-foreground text-[0.6875rem] leading-4 font-medium"
                        }
                      >
                        {card.label}
                      </dt>
                      <dd
                        className={
                          card.good
                            ? "font-heading text-success leading-[1.375rem] font-semibold tabular-nums"
                            : "font-heading leading-[1.375rem] font-semibold tabular-nums"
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
              <div className="relative min-h-40 flex-1 md:min-h-56">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/tool-hero.webp"
                  alt=""
                  className="absolute inset-0 size-full object-cover"
                />
                <span className="bg-card/90 border-border text-primary absolute bottom-3 left-3 flex size-12 items-center justify-center rounded-xl border has-[img]:bg-white md:bottom-4 md:left-4">
                  <ToolIcon tool={tool} className="size-6" />
                </span>
              </div>
              <div className="border-border flex items-center justify-between gap-2 border-t px-3 py-2 text-[0.6875rem] leading-4 font-medium md:p-3">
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

      <div className="mx-auto max-w-7xl px-3 py-4 md:px-6 md:py-6">
        <PageTabs label={`${tool.name} sections`} tabs={tabs} />
      </div>
    </main>
  );
}
