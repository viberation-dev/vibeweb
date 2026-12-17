import type { Metadata } from "next";
import Link from "next/link";

import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { COMPARE_MAX, compareMatrix } from "@/lib/compare";
import { createClient } from "@/lib/integrations/supabase/server";
import { listPublishedComparisons } from "@/lib/queries/comparisons";
import { getToolsBySlugs, type Tool } from "@/lib/queries/tools";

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
 * Every published comparison (VIB-184), and above them the matrix for the
 * tools picked in the directory's compare dock (`?tools=a,b`, up to four).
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
  const [items, found] = await Promise.all([
    listPublishedComparisons(supabase),
    getToolsBySlugs(supabase, slugs),
  ]);
  // In the order the reader picked them.
  const picked = slugs.flatMap((slug) => found.filter((t) => t.slug === slug));

  return (
    <main className="mx-auto w-full max-w-6xl p-6">
      {picked.length >= 2 ? <Matrix tools={picked} /> : null}

      {/* One h1: the picked tools' names take it when the matrix shows. */}
      {picked.length >= 2 ? (
        <h2 className="font-heading text-2xl font-semibold">
          Compare AI tools
        </h2>
      ) : (
        <h1 className="font-heading text-2xl font-semibold">
          Compare AI tools
        </h1>
      )}
      <p className="text-muted-foreground mt-1 max-w-2xl">
        The pairs people weigh up most, side by side, with a straight answer on
        which to pick and when.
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
    </main>
  );
}

function Matrix({ tools }: { tools: Tool[] }) {
  const rows = compareMatrix(tools);
  return (
    <section aria-labelledby="your-comparison" className="mb-12">
      <h1
        id="your-comparison"
        className="font-heading text-2xl font-semibold"
      >
        {tools.map((t) => t.name).join(" vs ")}
      </h1>
      <p className="text-muted-foreground mt-1">
        The tools you picked in the directory, side by side.{" "}
        <Link href="/tools" className="underline underline-offset-4">
          Back to the directory
        </Link>
      </p>
      <div className="bg-card border-border mt-6 overflow-x-auto rounded-2xl border">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-border border-b">
              <th scope="col" className="w-40 p-4 font-normal">
                <span className="sr-only">Fact</span>
              </th>
              {tools.map((tool) => (
                <th key={tool.id} scope="col" className="p-4 align-top">
                  <Link
                    href={`/tools/${tool.slug}`}
                    className="font-heading flex items-center gap-2 font-semibold hover:underline"
                  >
                    <span className="bg-secondary border-border text-primary flex size-8 shrink-0 items-center justify-center rounded-lg border">
                      <ToolIcon tool={tool} className="size-4" />
                    </span>
                    {tool.name}
                  </Link>
                  {tool.tagline ? (
                    <p className="text-muted-foreground mt-2 text-xs font-normal">
                      {tool.tagline}
                    </p>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-border border-b last:border-b-0">
                <th
                  scope="row"
                  className="text-muted-foreground p-4 align-top font-normal"
                >
                  {row.label}
                </th>
                {row.values.map((value, i) => (
                  <td key={tools[i].id} className="p-4 align-top">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
