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

  return (
    <main className="mx-auto w-full max-w-6xl p-6">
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
      <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/tools" className="hover:underline">
              Tools
            </Link>
          </li>
          <li aria-hidden className="opacity-50">
            ›
          </li>
          <li>
            <Link
              href={toolsHref({ category: tool.category })}
              className="hover:underline"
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

      <div className="mt-4 flex items-center gap-3">
        <span className="bg-muted text-primary flex size-11 shrink-0 items-center justify-center rounded-xl has-[img]:bg-white">
          <ToolIcon tool={tool} className="size-6" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-semibold">{tool.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Link href={toolsHref({ category: tool.category })}>
              <Badge variant="secondary">
                {toolCategoryLabel(tool.category)}
              </Badge>
            </Link>
            {/*
              Facets only. Audience is the "Best for" row below and pricing is
              the Pricing row — a tag repeating either would be the same fact
              in two places, which is the shape of the VIB-81 free-tier bug.
            */}
            {tags
              .filter((tag) => tag.kind === "facet")
              .map((tag) => (
                <Link key={tag.id} href={`/tags/${tag.slug}`}>
                  <Badge variant="outline">#{tag.slug}</Badge>
                </Link>
              ))}
            {/* Use cases link to the directory filtered by them, not to /tags. */}
            {tags
              .filter((tag) => tag.kind === "use_case")
              .map((tag) => (
                <Link key={tag.id} href={toolsHref({ use: tag.slug })}>
                  <Badge variant="secondary">{tag.name}</Badge>
                </Link>
              ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/*
          min-w-0: below lg the grid has no explicit columns, so this item
          would otherwise grow to its widest content — the model provider
          table — and scroll the whole page sideways instead of the table.
        */}
        <div className="min-w-0">
          {tool.tagline ? (
            <p className="text-muted-foreground text-lg">{tool.tagline}</p>
          ) : null}
          {tool.description ? (
            <p className="mt-3 leading-relaxed whitespace-pre-line">
              {tool.description}
            </p>
          ) : null}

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

          <ToolLinks outgoing={links.outgoing} incoming={links.incoming} />

          <StarterPrompts prompts={prompts} />

          <h2 className="font-heading mt-8 text-lg font-medium">Key info</h2>
          {/*
            All four rows from mockup screen 4 now have columns behind them
            (VIB-87). Platform and "Best for" are still per-row optional, and
            an unstated one is omitted rather than rendered as "—": a directory
            that admits it does not know is worth more than one that fills the
            gap with a guess.
          */}
          <dl className="mt-3">
            {tool.pricing_tier ? (
              <Fact label="Pricing" value={tool.pricing_tier} />
            ) : null}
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
            {/* Editorial rows per tool — free plan, frameworks, email (VIB-141). */}
            {/* A fact reusing a fixed row's label would print it twice (VIB-143). */}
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

          <AdSlot id="tool-detail-body" className="mt-8" />

          {comparisons.length ? (
            <>
              <h2 className="font-heading mt-8 text-lg font-medium">Compare</h2>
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
              <h2 className="font-heading mt-8 text-lg font-medium">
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

          {reading.length ? (
            <>
              <h2 className="font-heading mt-8 text-lg font-medium">
                Related reading
              </h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {reading.map((item) => (
                  <li key={item.id}>
                    <ResourceCard {...contentView(item)} />
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {related.length ? (
            <>
              <h2 className="font-heading mt-8 text-lg font-medium">
                More in {toolCategoryLabel(tool.category)}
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
        </div>

        {/* Action rail — affiliate CTA + bookmark. */}
        <div className="h-fit space-y-6">
          <aside
            aria-label="Actions"
            className="bg-muted/40 rounded-xl border p-4"
          >
            {outbound ? (
              <>
                <a
                  // Through /go, never straight out — §06: the click has to be
                  // logged before the visitor leaves, and a plain href cannot be.
                  href={`/go/${tool.slug}`}
                  target="_blank"
                  rel={outboundRel(tool.is_affiliate)}
                  className={buttonVariants({
                    variant: "outbound",
                    size: "lg",
                    className: "w-full",
                  })}
                >
                  Visit {tool.name} ↗
                </a>
                <p className="text-muted-foreground mt-1.5 text-center text-xs">
                  Tracked link · /go/{tool.slug}
                </p>
              </>
            ) : null}

            <div className="mt-3">
              <BookmarkButton
                targetType="tool"
                targetId={tool.id}
                bookmarked={bookmarked}
                returnTo={pageHref}
              />
            </div>
            {auth.user ? null : (
              <p className="text-muted-foreground mt-1.5 text-center text-xs">
                Sign in to save this for later.
              </p>
            )}

            <dl className="mt-4 border-t pt-3">
              {/*
              Derived from pricing_tier, not from the free-tier/open-source
              tags. The tags are partial curation: 13 of 26 tools would have
              claimed "Free tier: No" incorrectly. See lib/tool-facts.ts.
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
            </dl>

            {/*
            The disclosure sits next to the link it describes, not only on
            /terms (VIB-57). FTC guidance is that a material connection should be
            disclosed clearly and close to the link, where someone decides whether
            to click — a separate legal page is the backstop, not the disclosure.

            Shown only when the tool actually is an affiliate link. Saying "we may
            earn a commission" under a link that earns nothing is its own kind of
            inaccurate, and it would train readers to ignore the line on the links
            where it counts.
          */}
            {tool.is_affiliate && outbound ? (
              <p className="text-muted-foreground mt-4 border-t pt-3 text-xs">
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
