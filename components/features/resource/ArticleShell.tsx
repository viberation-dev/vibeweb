import {
  IconAdjustmentsHorizontal,
  IconChevronDown,
  IconDownload,
  IconList,
  IconMessage2Code,
  IconPlayerPlay,
  IconSchema,
} from "@tabler/icons-react";
import type { ReactNode } from "react";

import { ArticleToc } from "@/components/features/resource/ArticleToc";
import { pillClass } from "@/components/features/resource/pill";
import { ReadingProgress } from "@/components/ui/reading-progress";
import type { IncludedItem } from "@/lib/article-layout";
import { hasOutline, type OutlineEntry } from "@/lib/article-outline";
import { cn } from "@/lib/utils";

const ICONS = {
  video: IconPlayerPlay,
  diagram: IconSchema,
  audit: IconAdjustmentsHorizontal,
  prompts: IconMessage2Code,
  install: IconDownload,
} as const satisfies Record<IncludedItem["kind"], unknown>;

/**
 * The page frame every long-form route shares.
 *
 * The site container with the article on the left and a sticky sidebar on the
 * right. A piece with no outline has nothing to put in a sidebar, so it gets
 * one centred column instead of a wide page with an empty third.
 */
export function ArticleShell({
  outline = [],
  included = [],
  children,
}: {
  outline?: OutlineEntry[];
  included?: IncludedItem[];
  children: ReactNode;
}) {
  const sidebar = hasOutline(outline);

  return (
    <>
      <ReadingProgress />
      <main
        data-article
        className={cn(
          "mx-auto w-full px-4 py-6 md:px-6 md:py-8",
          sidebar
            ? "grid max-w-7xl grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]"
            : "max-w-3xl",
        )}
      >
        <article className="flex min-w-0 flex-col gap-6 md:gap-8">{children}</article>

        {sidebar ? (
          <aside className="hidden max-h-[calc(100dvh-7rem)] flex-col gap-4 overflow-y-auto lg:sticky lg:top-24 lg:flex">
            <section className="bg-card flex flex-col gap-2 rounded-xl border p-card-sm">
              <h2 className="font-heading text-base leading-[22px] font-semibold">On this page</h2>
              <ArticleToc entries={outline} />
            </section>
            {included.length ? (
              <section className="bg-muted/50 dark:bg-muted flex flex-col gap-2 rounded-xl border p-card-sm">
                <h2 className="font-heading text-base leading-[22px] font-semibold">Included in this guide</h2>
                <ul className="flex flex-col gap-1">
                  {included.map((item) => {
                    const Icon = ICONS[item.kind];
                    return (
                      <li key={`${item.kind}-${item.id}`}>
                        <a
                          href={`#${item.id}`}
                          className="bg-card hover:border-primary flex items-center justify-between gap-2 rounded-md border px-2 py-1 transition-colors"
                        >
                          <span className="flex min-w-0 items-center gap-1 text-xs leading-4 font-medium">
                            <Icon aria-hidden className="text-primary size-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <span className="text-muted-foreground shrink-0 font-mono text-[11px] leading-4">
                            {item.detail}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </aside>
        ) : null}
      </main>
    </>
  );
}

/** The sidebar's two cards folded into one disclosure, where there is no sidebar. */
export function ArticleContents({ outline, included }: { outline: OutlineEntry[]; included: IncludedItem[] }) {
  if (!hasOutline(outline)) return null;
  return (
    <details className="group bg-card rounded-xl border p-3 lg:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs leading-4 font-medium [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-1">
          <IconList aria-hidden className="text-primary size-[18px]" />
          {included.length ? "On this page & included media" : "On this page"}
        </span>
        <IconChevronDown
          aria-hidden
          className="text-muted-foreground size-[18px] transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="mt-2 flex flex-col gap-3 border-t pt-2">
        <ArticleToc entries={outline} compact />
        {included.length ? (
          <div className="flex flex-wrap gap-1 border-t pt-2">
            {included.map((item) => {
              const Icon = ICONS[item.kind];
              return (
                <a
                  key={`${item.kind}-${item.id}`}
                  href={`#${item.id}`}
                  className={cn(pillClass, "bg-muted/50 dark:bg-muted py-1 text-[11px]")}
                >
                  <Icon aria-hidden className="text-primary size-3.5" />
                  {item.label}
                  {item.kind === "video" ? ` (${item.detail})` : null}
                </a>
              );
            })}
          </div>
        ) : null}
      </div>
    </details>
  );
}
