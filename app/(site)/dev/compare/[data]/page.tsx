import Link from "next/link";
import { notFound } from "next/navigation";

import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { CompareWorkbench } from "@/components/features/tools/CompareWorkbench";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { compareMatrix, groupRows } from "@/lib/compare";

import { FIXTURES } from "./fixtures";

const STATES = { demo: "Demo data", worst: "Worst case", bare: "Nothing filled in" };

type Props = {
  params: Promise<{ data: string }>;
  searchParams: Promise<{ tools?: string }>;
};

/** Dev only: the comparison workbench over hostile data. 404 in any build. */
export default async function CompareStressPage({ params, searchParams }: Props) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { data } = await params;
  if (!(data in FIXTURES)) notFound();
  const all = FIXTURES[data as keyof typeof FIXTURES];
  const slugs = (await searchParams).tools?.split(",");
  const picked = slugs ? all.filter((t) => slugs.includes(t.slug)) : all;

  return (
    <main className="mx-auto w-full max-w-7xl p-6 md:py-8">
      <BookmarksProvider targetType="tool">
        <CompareWorkbench
          key={data + picked.map((t) => t.slug).join(",")}
          groups={groupRows(compareMatrix(picked))}
          options={all}
          tools={picked.map((t) => ({
            id: t.id,
            slug: t.slug,
            name: t.name,
            tagline: t.tagline,
            icon: <ToolIcon tool={t} className="size-4.5" />,
            visit: t.outbound_url ? { href: t.outbound_url, rel: "noopener" } : null,
          }))}
        />
      </BookmarksProvider>
      <nav
        aria-label="Test data"
        style={{ fontFamily: "system-ui" }}
        className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-neutral-200 p-0.5 text-xs whitespace-nowrap text-neutral-700 shadow"
      >
        {Object.entries(STATES).map(([key, label]) => (
          <Link
            key={key}
            href={`/dev/compare/${key}`}
            aria-current={key === data ? "page" : undefined}
            className="rounded-full px-3 py-1 aria-[current=page]:bg-white aria-[current=page]:text-black"
          >
            {label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
