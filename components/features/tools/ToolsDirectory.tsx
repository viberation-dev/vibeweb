import { AdSlot } from "@/components/features/ads/AdSlot";
import { Fragment, Suspense } from "react";
import {
  IconArrowsLeftRight,
  IconArrowUpRight,
  IconSearch,
  IconSearchOff,
  IconStar,
} from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { SavedFilterLink } from "@/components/features/bookmarks/SavedFilterLink";
import { DirectoryPager } from "@/components/features/resource/DirectoryPager";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { CategoryGuide } from "@/components/features/tools/CategoryGuide";
import { CategoryIcon } from "@/components/features/tools/CategoryIcon";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { DirectoryFilters } from "@/components/features/tools/DirectoryFilters";
import { PricingBadge } from "@/components/features/tools/PricingBadge";
import { LiveSearchInput } from "@/components/features/tools/LiveSearchInput";
import {
  CompareProvider,
  CompareToggle,
} from "@/components/features/tools/Compare";
import { SlashToFocus } from "@/components/features/tools/SlashToFocus";
import { SubmitToolCard } from "@/components/features/tools/SubmitToolCard";
import { BuilderQuotes } from "@/components/features/tools/BuilderQuotes";
import {
  ToolQuickView,
  type QuickViewTool,
} from "@/components/features/tools/ToolQuickView";
import { buttonVariants } from "@/components/ui/button";
import { getOpenRouterModels } from "@/lib/integrations/openrouter";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { createClient } from "@/lib/integrations/supabase/server";
import { listBookmarks } from "@/lib/queries/bookmarks";
import { CATEGORY_GUIDES } from "@/lib/category-guides";
import { familyLine, familyMembers } from "@/lib/model-facts";
import { toPageNumber } from "@/lib/pagination";
import { cardBadges } from "@/lib/card-badges";
import { getSiteSettingsCached } from "@/lib/queries/settings";
import { listPublishedTestimonialsCached } from "@/lib/queries/testimonials";
import { toolBadgeLabel } from "@/lib/tool-badges";
import { listCategoryTagsCached, listUseCasesCached } from "@/lib/queries/tags";
import {
  countToolsByFilterCached,
  getToolTagsByIdsCached,
  listTools,
  listToolsCached,
  type Tool,
} from "@/lib/queries/tools";
import { normaliseQuery } from "@/lib/search-query";
import { toPricingFilter } from "@/lib/tool-facts";
import {
  CATEGORY_BLURBS,
  CATEGORY_GROUPS,
  TOOL_CATEGORIES,
  toToolCategory,
  toolCategoryLabel,
} from "@/lib/tool-categories";
import { getSkillCardLines } from "@/lib/skill-live";
import { skillCardExtras } from "@/lib/skill-taxonomy";
import { toToolSort } from "@/lib/tool-sorts";
import { parseTags, toolsHref } from "@/lib/tools-url";

const SEARCH_INPUT_CLASS =
  "placeholder:text-muted-foreground w-full bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden";

/** Tools per category row: one line of the three-column grid. */
const ROW_SIZE = 3;

/** The directory's query string, as read from /tools?... */
export type ToolsParams = {
  category?: string;
  tag?: string;
  use?: string;
  sort?: string;
  q?: string;
  pricing?: string;
  page?: string;
  /** `1`: only the reader's saved tools. Never cached (see toolsListingRewrites). */
  saved?: string;
};

export function toolsMetadata(params: ToolsParams): Metadata {
  return {
    title: "Tools",
    description:
      "Find the AI tool that fits what you are building. Models, agents, IDEs, CLIs and MCP servers, with honest tradeoffs and labelled affiliate links.",
    /*
     * A category and its pages are the crawl path to most tool pages, so they
     * stay their own canonical (VIB-245). Sort, search and the other filters
     * reorder or narrow the same tools, and fold into it.
     */
    alternates: {
      canonical: toolsHref({
        category: toToolCategory(params.category),
        page: toPageNumber(params.page),
      }),
    },
  };
}

/**
 * Tools directory (VIB-80, mockup screen 3).
 *
 * Rendered by two routes. A search (`q`) renders per request in
 * app/(site)/tools/page.tsx; every other filter combination is rewritten by
 * next.config to app/(site)/tools/directory/[[...filters]], which is cached.
 */
export async function ToolsDirectory({ params }: { params: ToolsParams }) {
  // Unknown category values are dropped rather than 404'd: a stale or
  // hand-edited URL should still show the directory, not an error.
  const category = toToolCategory(params.category);
  // One or more tag slugs; normalised so a set of tags is one cached page.
  const tag = parseTags(params.tag).join(",") || undefined;
  const use = params.use?.trim() || undefined;
  const sort = toToolSort(params.sort);
  // Shares the site-wide trim-and-cap so a pasted essay cannot become
  // database work here either.
  const q = normaliseQuery(params.q) || undefined;
  const pricing = toPricingFilter(params.pricing);
  const page = toPageNumber(params.page);
  const saved = params.saved === "1";

  /*
   * ?saved=1 renders per request on /tools, never from the shared cache, so
   * the session can be read here. Signed out, nothing is saved: the empty
   * state asks the reader to sign in.
   */
  const savedIds = saved ? await readSavedToolIds() : undefined;

  /*
   * Everything here is public and the same for every reader, so it is cached
   * (see publicCached). Free-text search is the exception: every query is
   * different, so caching it would only fill the cache. Saved state, the
   * guide's hide control and the login check live in the browser.
   */
  const listing =
    q || saved
      ? (filters: Parameters<typeof listTools>[1]) =>
          listTools(createAnonClient(), filters)
      : listToolsCached;

  /*
   * Unfiltered, the directory is one row per category rather than one long
   * grid (VIB-179): a reader starts from what kind of thing they need, and
   * each row's "See all" is the filtered grid. Any filter drops back to the
   * grid and pager.
   */
  const browsing = !category && !tag && !use && !q && !pricing && !saved;

  /*
   * Editor's picks (VIB-182): one curated row at the top of a category's
   * first page. Only unfiltered, since a filter is a reader asking for
   * something narrower than our recommendation.
   */
  const showPicks =
    !!category && !tag && !use && !q && !pricing && !saved && page === 1;

  const [result, tags, useCases, counts, picks, quotes] = await Promise.all([
    listing(
      browsing
        ? // ponytail: fetches every tool to fill the rows and count each
          // category in one round trip. Fine at a few hundred rows; switch
          // to a per-category query or a counts view past a few thousand.
          { sort, pageSize: 1000 }
        : { category, tag, use, sort, q, pricing, page, ids: savedIds?.ids },
    ),
    listCategoryTagsCached(category),
    listUseCasesCached(),
    countToolsByFilterCached(),
    showPicks
      ? listToolsCached({
          category,
          editorPick: true,
          sort,
          pageSize: ROW_SIZE,
        }).then((r) => r.tools)
      : [],
    // Quotes are a footer; a failed read should not take the directory down.
    listPublishedTestimonialsCached().catch(() => []),
  ]);

  const { total, pageCount } = result;

  const rows = browsing
    ? CATEGORY_GROUPS.map((group) => ({
        label: group.label,
        categories: group.categories
          .map((value) => {
            const all = result.tools.filter((t) => t.category === value);
            return { value, count: all.length, tools: all.slice(0, ROW_SIZE) };
          })
          .filter((row) => row.count),
      })).filter((group) => group.categories.length)
    : [];

  // Only the cards actually on screen need their tags, specs and install counts.
  const tools = browsing
    ? rows.flatMap((g) => g.categories.flatMap((row) => row.tools))
    : result.tools;
  // Picks usually also sit in the grid; the lookups below do not mind repeats.
  const onScreen = [...picks, ...tools];

  const [toolTags, liveModels, skillLines, settings] = await Promise.all([
    // One round trip for the whole grid's tag pills rather than one per card.
    getToolTagsByIdsCached(onScreen.map((tool) => tool.id)).then(
      (byTool) =>
        new Map(
          [...byTool].map(([id, list]) => [
            id,
            list.filter((t) => t.kind !== "use_case"),
          ]),
        ),
    ),
    // Only when this page shows a model with live specs; cached for an hour
    // and empty rather than throwing when OpenRouter is down (VIB-107).
    onScreen.some((tool) => tool.openrouter_family)
      ? getOpenRouterModels()
      : null,
    // "881K installs · 176K stars" for skill cards (VIB-130); empty map when
    // this page has no skills, and missing lines rather than errors.
    getSkillCardLines(onScreen),
    // Which badge source is in force, and the thresholds the derived one
    // uses (VIB-187). One read for the whole grid.
    getSiteSettingsCached(),
  ]);

  /** "15 models · from $0.25 per 1M" for a model family's card; undefined otherwise. */
  const familyFor = (family: string | null) =>
    family && liveModels
      ? familyLine(
          familyMembers(liveModels.values(), family).map((m) => m.price.input),
        ) || undefined
      : undefined;

  // Come back to this exact filtered page after a signed-out visitor logs in.
  const returnTo = toolsHref({
    category,
    tag,
    use,
    sort,
    q,
    pricing,
    page,
    saved,
  });

  const card = (tool: Tool) => (
    <ResourceCard
      href={`/tools/${tool.slug}`}
      title={tool.name}
      icon={<ToolIcon tool={tool} className="size-5" />}
      description={tool.tagline}
      subtitle={
        tool.pricing_tier ? <PricingBadge tier={tool.pricing_tier} /> : null
      }
      flag={toolBadgeLabel(tool, settings)}
      meta={familyFor(tool.openrouter_family) ?? skillLines.get(tool.id)}
      badges={
        // Hosts and app builders are chosen by price, trial and
        // what they do (VIB-141, VIB-142), so their cards carry
        // those instead. Pricing has its own badge under the name, and
        // two tags keep the footer one line beside Visit.
        (
          cardBadges(
            tool.category,
            tool.pricing_tier,
            toolTags.get(tool.id) ?? [],
            tool.category === "skills" ? skillCardExtras(tool) : [],
          ) ?? [
            toolCategoryLabel(tool.category),
            ...(toolTags.get(tool.id) ?? [])
              .slice(0, 1)
              .map((t) => `#${t.slug}`),
          ]
        )
          .filter((badge) => badge !== tool.pricing_tier)
          .slice(0, 2)
      }
      // The compare toggle's pressed state draws the primary border.
      className="has-[[data-compare][aria-pressed=true]]:border-primary"
      corner={
        <div className="flex items-center">
          <CompareToggle slug={tool.slug} name={tool.name} />
          <BookmarkButton
            targetType="tool"
            targetId={tool.id}
            returnTo={returnTo}
            iconOnly
            itemName={tool.name}
          />
        </div>
      }
      action={
        <>
          {/*
            Through /go/[slug] (VIB-52), never straight to the
            vendor — a direct link loses the click and the
            affiliate attribution with it. The outbound variant
            keeps it visually distinct from in-product actions.
          */}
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
        </>
      }
    />
  );

  /** What the grid says when nothing matches; the saved view has its own two cases. */
  const narrowed = !!(q || category || tag || use || pricing) || page > 1;
  const empty =
    saved && !savedIds?.signedIn
      ? {
          title: "Sign in to see your saved tools",
          body: "Bookmark any tool and it shows up here, on every device you sign in on.",
          cta: {
            href: `/login?redirectTo=${encodeURIComponent(returnTo)}`,
            label: "Sign in",
          },
        }
      : saved && !narrowed
        ? {
            title: "No saved tools yet",
            body: "Press the bookmark on any tool card to keep it here.",
            cta: { href: "/tools", label: "Browse all tools" },
          }
        : {
            title: "No matching tools found",
            body:
              page > 1
                ? "That page is past the end of the results. Try going back to the first page."
                : q
                  ? `Nothing matches “${q}”. Try a different word, or clear the filter.`
                  : "Nothing matches that filter yet. Try clearing a filter or picking another category.",
            cta: { href: "/tools", label: "Reset all filters" },
          };

  // The quick-view drawer's copy of each card on screen (picks repeat).
  const quickView: QuickViewTool[] = [
    ...new Map(onScreen.map((tool) => [tool.id, tool])).values(),
  ].map((tool) => ({
    id: tool.id,
    slug: tool.slug,
    name: tool.name,
    icon: <ToolIcon tool={tool} className="size-6" />,
    pricing: tool.pricing_tier ? (
      <PricingBadge tier={tool.pricing_tier} />
    ) : null,
    description: tool.description ?? tool.tagline,
    tags: [
      toolCategoryLabel(tool.category),
      ...(toolTags.get(tool.id) ?? []).map((t) => t.name),
    ],
    traction: familyFor(tool.openrouter_family) ?? skillLines.get(tool.id),
  }));

  let rowsShown = 0;
  const categoryLabels = TOOL_CATEGORIES.map((c) => c.label);

  return (
    <BookmarksProvider targetType="tool">
      <CompareProvider>
        <ToolQuickView tools={quickView} returnTo={returnTo}>
          <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6 md:py-8">
            <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="flex max-w-xl flex-col gap-1">
                <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
                  {category
                    ? toolCategoryLabel(category)
                    : "Find the right AI tool"}
                </h1>
                <p className="text-muted-foreground text-base text-pretty">
                  {category
                    ? CATEGORY_BLURBS[category]
                    : "Curated tools for AI builders, filtered by what you are building, what it costs and how it works."}
                </p>
              </div>

              {/*
            Scoped to this table, unlike the header's site-wide search. It
            filters as you type; the GET form is the no-JavaScript fallback,
            and its hidden inputs carry the active filters through.
          */}
              <div className="flex w-full shrink-0 flex-wrap items-center gap-2 md:w-96 md:justify-end">
                {/* On a phone Compare sits in the filter bar instead. */}
                <Link
                  href="/compare"
                  className="border-border bg-primary/10 text-primary-ink hover:border-primary inline-flex h-8 items-center gap-1.5 rounded-chip border px-3 text-xs font-medium transition-colors max-md:hidden"
                >
                  <IconArrowsLeftRight aria-hidden className="size-3.5" />
                  Compare matrix
                </Link>
                <form
                  method="get"
                  action="/tools"
                  role="search"
                  className="min-w-0 flex-1 md:order-last md:basis-full"
                >
                  <label htmlFor="filter-tools" className="sr-only">
                    Search tools
                  </label>
                  <div className="bg-card border-border focus-within:border-primary focus-within:ring-primary/15 flex items-center gap-2 rounded-chip border px-3 py-2 transition-colors focus-within:ring-2">
                    <IconSearch
                      aria-hidden
                      className="text-muted-foreground size-4.5 shrink-0"
                    />
                    {/*
                LiveSearchInput reads useSearchParams, which needs a Suspense
                boundary on the cached /tools/directory route or the render
                fails with a 500. The fallback is the plain GET-form input.
              */}
                    <Suspense
                      fallback={
                        <input
                          id="filter-tools"
                          type="search"
                          name="q"
                          defaultValue={q ?? ""}
                          placeholder="Search tools, tags or workflows…"
                          autoComplete="off"
                          className={SEARCH_INPUT_CLASS}
                        />
                      }
                    >
                      <LiveSearchInput
                        id="filter-tools"
                        defaultValue={q ?? ""}
                        placeholder="Search tools, tags or workflows…"
                        className={SEARCH_INPUT_CLASS}
                      />
                    </Suspense>
                    <kbd className="bg-secondary border-border text-muted-foreground rounded-md border px-2 py-0.5 text-[0.6875rem] font-medium max-sm:hidden">
                      /
                    </kbd>
                  </div>
                  {category ? (
                    <input type="hidden" name="category" value={category} />
                  ) : null}
                  {tag ? <input type="hidden" name="tag" value={tag} /> : null}
                  {use ? <input type="hidden" name="use" value={use} /> : null}
                  {sort ? (
                    <input type="hidden" name="sort" value={sort} />
                  ) : null}
                  {pricing ? (
                    <input type="hidden" name="pricing" value={pricing} />
                  ) : null}
                  {saved ? (
                    <input type="hidden" name="saved" value="1" />
                  ) : null}
                </form>
                <SavedFilterLink
                  on={saved}
                  href={toolsHref({
                    category,
                    tag,
                    use,
                    sort,
                    q,
                    pricing,
                    saved: !saved,
                  })}
                />
              </div>
              <SlashToFocus targetId="filter-tools" />
            </section>

            <DirectoryFilters
              category={category}
              tag={tag}
              use={use}
              useCases={useCases}
              counts={counts}
              sort={sort}
              q={q}
              pricing={pricing}
              saved={saved}
              tags={tags}
              total={total}
            />

            {/* First page only: a reader paging through already has the answer. */}
            {category && page === 1 ? (
              <CategoryGuide
                key={category}
                guide={CATEGORY_GUIDES[category]}
                category={category}
              />
            ) : null}

            {category && picks.length ? (
              <section aria-labelledby="editor-picks">
                <h2
                  id="editor-picks"
                  className="font-heading flex items-center gap-2 text-lg font-semibold"
                >
                  <IconStar aria-hidden className="text-primary size-5" />
                  Editor&apos;s picks
                </h2>
                <p className="text-muted-foreground mt-1 text-sm">
                  Where we would start in {toolCategoryLabel(category)}.
                </p>
                <ul className="mt-4 grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
                  {picks.map((tool) => (
                    <li key={tool.id}>{card(tool)}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {browsing ? (
              <div className="mt-2 space-y-12">
                {rows.map((group) => (
                  <section
                    key={group.label}
                    aria-labelledby={`group-${group.label}`}
                  >
                    <h2
                      id={`group-${group.label}`}
                      className="text-muted-foreground text-xs font-bold tracking-widest uppercase"
                    >
                      {group.label}
                    </h2>
                    <div className="mt-4 space-y-8">
                      {group.categories.map((row) => (
                        <Fragment key={row.value}>
                          <div>
                            <div className="flex items-end justify-between gap-4">
                              <div>
                                <h3 className="font-heading flex items-center gap-2 text-lg font-semibold">
                                  <CategoryIcon
                                    category={row.value}
                                    className="text-primary size-5"
                                  />
                                  {toolCategoryLabel(row.value)}
                                </h3>
                                <p className="text-muted-foreground mt-1 text-sm">
                                  {CATEGORY_BLURBS[row.value]}
                                </p>
                              </div>
                              <Link
                                href={toolsHref({ category: row.value, sort })}
                                className="text-primary shrink-0 text-sm font-semibold hover:underline"
                              >
                                See all {row.count}
                                <span className="sr-only">
                                  {" "}
                                  {toolCategoryLabel(row.value)}
                                </span>{" "}
                                →
                              </Link>
                            </div>
                            <ul className="mt-4 grid gap-gutter sm:grid-cols-2 lg:grid-cols-3">
                              {row.tools.map((tool) => (
                                <li key={tool.id}>{card(tool)}</li>
                              ))}
                            </ul>
                          </div>
                          {/* After every 2nd category row, counted across groups. */}
                          {++rowsShown % 2 === 0 ? (
                            <AdSlot id="tools-index-rows" />
                          ) : null}
                        </Fragment>
                      ))}
                    </div>
                  </section>
                ))}
                <SubmitToolCard categories={categoryLabels} />
              </div>
            ) : tools.length ? (
              <>
                <ul className="grid gap-gutter-xl sm:grid-cols-2 lg:grid-cols-3">
                  {tools.map((tool) => (
                    <li key={tool.id}>{card(tool)}</li>
                  ))}
                  {page === pageCount ? (
                    <li className={submitSpan(tools.length)}>
                      <SubmitToolCard categories={categoryLabels} />
                    </li>
                  ) : null}
                </ul>
                <DirectoryPager
                  page={page}
                  pageCount={pageCount}
                  total={total}
                  itemLabel="tools"
                  href={(next) =>
                    toolsHref({
                      category,
                      tag,
                      use,
                      sort,
                      q,
                      pricing,
                      saved,
                      page: next,
                    })
                  }
                />
              </>
            ) : (
              <div className="bg-card border-border flex flex-col items-center gap-gutter-sm rounded-2xl border p-card-lg text-center">
                <span className="bg-secondary text-muted-foreground flex size-12 items-center justify-center rounded-full">
                  <IconSearchOff aria-hidden className="size-6" />
                </span>
                <h2 className="font-heading text-xl font-semibold">
                  {empty.title}
                </h2>
                <p className="text-muted-foreground max-w-md text-sm">
                  {empty.body}
                </p>
                <Link
                  href={empty.cta.href}
                  className={buttonVariants({ className: "rounded-chip px-5" })}
                >
                  {empty.cta.label}
                </Link>
              </div>
            )}
            <BuilderQuotes quotes={quotes} />
          </main>
        </ToolQuickView>
      </CompareProvider>
    </BookmarksProvider>
  );
}

/**
 * The submit card fills whatever the last row has left, as in the sample:
 * one cell, two, or a full row when the tools fill theirs. Literal class
 * names so Tailwind sees them.
 */
function submitSpan(count: number): string {
  const sm = count % 2 === 1 ? "sm:col-span-1" : "sm:col-span-2";
  const lg = ["lg:col-span-3", "lg:col-span-2", "lg:col-span-1"][count % 3];
  return `${sm} ${lg}`;
}

/**
 * The signed-in reader's saved tool ids, for ?saved=1. Signed out, or when
 * the read fails, the list is empty rather than an error: the page then says
 * there is nothing saved yet. RLS limits bookmarks to their owner either way.
 */
async function readSavedToolIds(): Promise<{
  signedIn: boolean;
  ids: string[];
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { signedIn: false, ids: [] };
  const rows = await listBookmarks(supabase, user.id, "tool").catch(() => []);
  return { signedIn: true, ids: rows.map((row) => row.target_id) };
}
