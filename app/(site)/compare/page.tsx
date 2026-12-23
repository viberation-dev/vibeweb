import type { Metadata } from "next";
import Link from "next/link";

import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { CompareWorkbench } from "@/components/features/tools/CompareWorkbench";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { COMPARE_MAX, compareMatrix, groupRows } from "@/lib/compare";
import { createClient } from "@/lib/integrations/supabase/server";
import { outboundRel, safeOutboundUrl } from "@/lib/outbound";
import { listPublishedComparisons } from "@/lib/queries/comparisons";
import { getToolStars } from "@/lib/skill-live";
import { isOpenSource } from "@/lib/tool-facts";
import {
  getToolTagsByIds,
  getToolsBySlugs,
  listToolOptions,
} from "@/lib/queries/tools";

type Props = { searchParams: Promise<{ tools?: string | string[] }> };

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { tools } = await searchParams;
  return {
    title: "Compare AI tools",
    description:
      "Side-by-side comparisons of the AI coding tools people weigh up most, with a straight answer on which to pick.",
    // A reader's own pick is not a page for search engines.
    ...(tools ? { robots: { index: false } } : {}),
  };
}

/**
 * Every published comparison (VIB-184), and above them the comparison
 * workbench for the tools picked in the directory's compare dock
 * (`?tools=a,b`, up to four).
 */
export default async function CompareIndexPage({ searchParams }: Props) {
  const { tools: raw } = await searchParams;
  const slugs = [
    ...new Set(
      (Array.isArray(raw) ? raw.join(",") : (raw ?? ""))
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ].slice(0, COMPARE_MAX);

  const supabase = await createClient();
  const [items, found, options] = await Promise.all([
    listPublishedComparisons(supabase),
    getToolsBySlugs(supabase, slugs),
    slugs.length >= 2 ? listToolOptions(supabase) : [],
  ]);
  // In the order the reader picked them.
  const picked = slugs.flatMap((slug) => found.filter((t) => t.slug === slug));
  const workbench = picked.length >= 2;
  const tags = await getToolTagsByIds(
    supabase,
    workbench ? picked.map((t) => t.id) : [],
  );
  const facts = await Promise.all(
    (workbench ? picked : []).map(async (t) => {
      const tag_slugs = (tags.get(t.id) ?? []).map((tag) => tag.slug);
      const stars = isOpenSource(t.pricing_tier, tag_slugs)
        ? await getToolStars(t)
        : null;
      return { ...t, tag_slugs, stars };
    }),
  );
  const groups = groupRows(compareMatrix(facts));

  return (
    <main className="mx-auto w-full max-w-7xl p-6 md:py-8">
      {workbench ? (
        <BookmarksProvider targetType="tool">
          <CompareWorkbench
            key={picked.map((t) => t.slug).join(",")}
            groups={groups}
            options={options}
            tools={picked.map((t) => ({
              id: t.id,
              slug: t.slug,
              name: t.name,
              tagline: t.tagline,
              icon: <ToolIcon tool={t} className="size-4.5" />,
              // Through /go, never straight out (§06): the click is logged first.
              visit: safeOutboundUrl(t.outbound_url)
                ? { href: `/go/${t.slug}`, rel: outboundRel(t.is_affiliate) }
                : null,
            }))}
          />
          {picked.some((t) => t.is_affiliate) ? (
            <p className="text-muted-foreground mt-3 max-w-2xl text-xs">
              We may earn a commission if you sign up through some of these
              links, at no extra cost to you.{" "}
              <Link
                className="underline underline-offset-4"
                href="/terms#affiliate-disclosure"
              >
                How this works
              </Link>
              .
            </p>
          ) : null}
        </BookmarksProvider>
      ) : null}

      <section className={workbench ? "mt-16" : undefined}>
        {/* One h1: the workbench takes it when it shows. */}
        {workbench ? (
          <h2 className="font-heading text-2xl font-semibold">
            Editor&apos;s comparisons
          </h2>
        ) : (
          <h1 className="font-heading text-2xl font-semibold">
            Compare AI tools
          </h1>
        )}
        <p className="text-muted-foreground mt-1 max-w-2xl">
          The pairs people weigh up most, side by side, with a straight answer
          on which to pick and when.
          {workbench ? null : (
            <>
              {" "}
              To compare your own pick, use the compare button on any card in
              the{" "}
              <Link href="/tools" className="underline underline-offset-4">
                tool directory
              </Link>
              .
            </>
          )}
        </p>

        {items.length ? (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id}>
                <ResourceCard
                  href={`/compare/${item.slug}`}
                  eyebrow="Comparison"
                  title={`${item.tool_a.name} vs ${item.tool_b.name}`}
                  description={item.intro}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-8">
            No comparisons yet. Browse the{" "}
            <Link href="/tools" className="underline underline-offset-4">
              tool directory
            </Link>{" "}
            in the meantime.
          </p>
        )}
      </section>
    </main>
  );
}
