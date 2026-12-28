import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
} from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { BookmarksProvider } from "@/components/features/bookmarks/BookmarksProvider";
import { toolsOf } from "@/components/features/collections/CollectionCard";
import { CollectionIcon } from "@/components/features/collections/CollectionIcon";
import { StackChecklist } from "@/components/features/collections/StackChecklist";
import { StackSnapshot } from "@/components/features/collections/StackSnapshot";
import { StackStepCard } from "@/components/features/collections/StackStepCard";
import { DifficultyBadge } from "@/components/features/resource/DifficultyBadge";
import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { buttonVariants } from "@/components/ui/button";
import { COLLECTION_GUIDES, type CollectionGuide } from "@/lib/collection-guides";
import { COLLECTION_CATEGORIES } from "@/lib/collections";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { countLabel } from "@/lib/plural";
import {
  getCollectionBySlug,
  getCollectionEntries,
} from "@/lib/queries/collections";
import { getContentBySlugs } from "@/lib/queries/content";
import { getSiteSettings } from "@/lib/queries/settings";
import { contentView, toolView, type ResourceView } from "@/lib/resource-view";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

// The same for every reader, so cached and rebuilt hourly; admin saves clear
// it sooner. None are built ahead; each is rendered on its first request.
export const revalidate = 3600;

export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = createAnonClient();
  const collection = await getCollectionBySlug(supabase, slug);

  if (!collection) {
    return { title: "Collection not found" };
  }
  return {
    title: collection.title,
    description: collection.description ?? undefined,
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createAnonClient();
  const guide: CollectionGuide | undefined = COLLECTION_GUIDES[slug];

  /*
   * Two waves, not four. The row and the extra reads do not depend on each
   * other, and neither do the members and the settings.
   * Issuing them serially cost extra Supabase round trips per view, which is
   * the whole page budget when the database is a continent away (VIB-56).
   */
  const [collection, extraReads] = await Promise.all([
    getCollectionBySlug(supabase, slug),
    getContentBySlugs(supabase, [...(guide?.reads ?? [])]),
  ]);

  if (!collection) {
    notFound();
  }

  /*
   * Signed-out visitors still see Save buttons; pressing one sends them to
   * sign in. Which ones read as saved is filled in by BookmarksProvider in
   * the browser, for every kind: the page saves tools, guides and itself.
   */
  const [entries, settings] = await Promise.all([
    getCollectionEntries(supabase, collection.id),
    getSiteSettings(supabase),
  ]);

  const tools = toolsOf(entries);
  const steps = (guide?.steps.tools ?? []).flatMap((step) => {
    const tool = tools.find((t) => t.slug === step.slug);
    return tool ? [{ ...step, tool }] : [];
  });
  const stepTools = steps.map((step) => step.tool);
  const others = tools.filter((tool) => !stepTools.includes(tool));

  // The collection's own guides, then the ones its page adds, in that order.
  const ownReads = entries.flatMap((e) => (e.kind === "content" ? [e.content] : []));
  const reads = [
    ...ownReads,
    ...(guide?.reads ?? []).flatMap((read) =>
      extraReads.filter(
        (row) => row.slug === read && !ownReads.some((own) => own.id === row.id),
      ),
    ),
  ];

  const returnTo = `/collections/${collection.slug}`;
  const saveIcon = (view: ResourceView) => (
    <BookmarkButton
      targetType={view.targetType}
      targetId={view.id}
      returnTo={returnTo}
      iconOnly
      itemName={view.title}
    />
  );
  const saveCollection = (label: string) => (
    <BookmarkButton
      targetType="collection"
      targetId={collection.id}
      returnTo={returnTo}
      pillLabel={label}
    />
  );
  const category = COLLECTION_CATEGORIES.find((c) => c.value === collection.category);

  return (
    <BookmarksProvider>
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-4 md:gap-12 md:p-6 md:py-8">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8">
        <div className="flex flex-col gap-3">
          <Link
            href="/collections"
            className="text-muted-foreground hover:text-primary inline-flex w-fit items-center gap-1.5 text-[0.8125rem] font-medium transition-colors"
          >
            <IconArrowLeft aria-hidden className="size-4" />
            All collections
          </Link>
          <div className="flex flex-wrap items-center gap-2 md:pt-2">
            {category ? (
              <span className="bg-highlight text-highlight-foreground inline-flex h-[22px] items-center gap-1 rounded-chip px-2.5 text-xs font-medium">
                <CollectionIcon collection={collection} className="size-3.5" />
                {category.label}
              </span>
            ) : null}
            {guide ? <DifficultyBadge level={guide.level} /> : null}
            <span className="text-muted-foreground font-mono text-xs tabular-nums">
              {[
                tools.length ? countLabel(tools.length, "tool") : null,
                reads.length ? countLabel(reads.length, "read") : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          <h1 className="font-heading text-[1.75rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
            {collection.title}
          </h1>
          {collection.description ? (
            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed text-pretty md:text-lg">
              {collection.description}
            </p>
          ) : null}
          {/* On phones Save sits in the snapshot panel, right below. */}
          <div className="hidden flex-wrap items-center gap-2 pt-2 md:flex">
            {steps.length ? (
              <a
                href="#steps"
                className={buttonVariants({ className: "h-10 rounded-chip px-6" })}
              >
                Follow the steps
                <IconArrowDown aria-hidden />
              </a>
            ) : null}
            <div className="[&_button]:h-10 [&_button]:px-5 [&_button]:text-sm">
              {saveCollection("Save collection")}
            </div>
          </div>
        </div>
        <StackSnapshot
          addedAt={collection.created_at}
          tools={[...stepTools, ...others]}
          guide={guide}
          save={saveCollection("Save stack")}
        />
      </div>

      {guide && steps.length ? (
        <section id="steps" aria-labelledby="steps-title" className="flex scroll-mt-20 flex-col gap-4">
          <Head
            id="steps-title"
            eyebrow="How it fits together"
            title={guide.steps.title}
            body={guide.steps.body}
            aside={
              <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums max-md:hidden">
                {countLabel(steps.length, "step")} · Use in order
              </span>
            }
          />
          <ol
            className={cn(
              "grid gap-gutter-sm md:gap-gutter",
              // Four in a row is too narrow for the role text; two by two.
              steps.length % 2 ? "lg:grid-cols-3" : "md:grid-cols-2",
            )}
          >
            {steps.map(({ tool, label, role }, i) => {
              const view = toolView(tool, settings);
              return (
                <li key={tool.id}>
                  <StackStepCard
                    step={i + 1}
                    label={label}
                    role={role}
                    tool={tool}
                    view={view}
                    corner={saveIcon(view)}
                  />
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {others.length ? (
        <section aria-labelledby="others" className="flex flex-col gap-4">
          <Head
            id="others"
            eyebrow={steps.length ? "Also in this stack" : "In this collection"}
            title={steps.length ? "Add these when you need them" : "The tools"}
          />
          <ul className="grid gap-gutter-sm sm:grid-cols-2 md:gap-gutter lg:grid-cols-3">
            {others.map((tool) => {
              const view = toolView(tool, settings);
              return (
                <li key={tool.id}>
                  <ResourceCard
                    href={view.href}
                    title={view.title}
                    icon={<ToolIcon tool={tool} />}
                    meta={view.eyebrow}
                    description={view.description}
                    flag={view.flag}
                    badges={view.badges}
                    corner={saveIcon(view)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {guide ? (
        <div className="grid gap-gutter-sm md:gap-gutter lg:grid-cols-2">
          <StackChecklist key={collection.slug} slug={collection.slug} {...guide.checklist} />
          <section
            aria-labelledby="prompt"
            className="bg-foreground text-background dark:bg-secondary dark:text-foreground flex flex-col gap-4 rounded-2xl p-card-sm md:p-card"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <p className="text-highlight font-mono text-xs tracking-wider uppercase">
                  Starter prompt
                </p>
                <h2 id="prompt" className="font-heading text-lg leading-snug font-semibold tracking-tight">
                  {guide.prompt.title}
                </h2>
              </div>
              <CopyButton
                text={guide.prompt.text}
                label="Copy prompt"
                variant="default"
                className="bg-highlight text-highlight-foreground hover:bg-highlight-hover rounded-chip px-3"
              />
            </div>
            <p className="rounded-xl border border-current/15 p-4 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap">
              {guide.prompt.text}
            </p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-3 text-[0.8125rem]">
              <span className="opacity-75">{guide.prompt.note}</span>
              {guide.walkthrough ? (
                <Link
                  href={`/walkthroughs/${guide.walkthrough}`}
                  className="text-highlight inline-flex items-center gap-1 font-medium hover:underline"
                >
                  Want every step? Open the walkthrough
                  <IconArrowRight aria-hidden className="size-4" />
                </Link>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}

      {reads.length ? (
        <section aria-labelledby="reads" className="flex flex-col gap-4">
          <Head
            id="reads"
            eyebrow="Essential reads"
            title="Worth reading before you start"
            aside={
              <Link
                href="/learn"
                className="text-primary inline-flex shrink-0 items-center gap-1 text-[0.8125rem] font-medium hover:underline"
              >
                All guides
                <IconArrowRight aria-hidden className="size-4" />
              </Link>
            }
          />
          <ul className="grid gap-gutter-sm md:grid-cols-2 md:gap-gutter">
            {reads.map((row) => {
              const view = contentView(row);
              return (
                <li key={row.id}>
                  <ResourceCard
                    href={view.href}
                    title={view.title}
                    description={view.description}
                    top={
                      <div className="flex min-h-7 items-center justify-between gap-2">
                        <span className="text-muted-foreground font-mono text-xs tracking-wider uppercase">
                          {view.eyebrow}
                        </span>
                        {view.difficulty ? <DifficultyBadge level={view.difficulty} /> : null}
                      </div>
                    }
                    corner={saveIcon(view)}
                    note={
                      <>
                        <span className="text-muted-foreground font-mono text-xs tabular-nums">
                          {view.meta}
                        </span>
                        {/* Drawn as a link; the title's link is what a click lands on. */}
                        <span
                          aria-hidden
                          className="text-primary inline-flex shrink-0 items-center gap-1 text-xs font-medium"
                        >
                          Read guide
                          <IconArrowRight className="size-4" />
                        </span>
                      </>
                    }
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {entries.length === 0 ? (
        <p className="text-muted-foreground">
          Nothing in this collection yet, or everything in it has since been
          removed.
        </p>
      ) : null}

      {guide ? (
        <section
          aria-labelledby="next"
          className="bg-secondary border-border flex flex-col gap-4 rounded-2xl border p-card-sm md:flex-row md:items-center md:justify-between md:p-card"
        >
          <div className="flex flex-col gap-1">
            <p className="text-primary font-mono text-xs tracking-wider uppercase">
              Where to go next
            </p>
            <h2 id="next" className="font-heading text-lg leading-snug font-semibold tracking-tight">
              {guide.next.title}
            </h2>
            <p className="text-muted-foreground max-w-2xl text-sm text-pretty">{guide.next.body}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/collections"
              className={buttonVariants({
                variant: "outline",
                className: "bg-card h-10 rounded-chip px-4",
              })}
            >
              All collections
            </Link>
            <Link
              href={`/collections/${guide.next.slug}`}
              className={buttonVariants({ className: "h-10 rounded-chip px-4" })}
            >
              Open next stack
              <IconArrowRight aria-hidden />
            </Link>
          </div>
        </section>
      ) : null}
    </main>
    </BookmarksProvider>
  );
}

function Head({
  id,
  eyebrow,
  title,
  body,
  aside,
}: {
  id: string;
  eyebrow: string;
  title: string;
  body?: string;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-primary font-mono text-xs tracking-wider uppercase">{eyebrow}</p>
        <h2
          id={id}
          className="font-heading text-[1.375rem] leading-tight font-bold tracking-tight text-balance md:text-[2rem]"
        >
          {title}
        </h2>
        {body ? (
          <p className="text-muted-foreground max-w-2xl text-sm text-pretty md:text-base">{body}</p>
        ) : null}
      </div>
      {aside}
    </div>
  );
}
