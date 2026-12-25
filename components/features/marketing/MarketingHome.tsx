import {
  IconArrowRight,
  IconArrowUpRight,
  IconArrowsLeftRight,
  IconBook2,
  IconCheck,
  IconChevronDown,
  IconCircleCheck,
  IconCompass,
  IconLayoutGrid,
  IconRocket,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";

import { CollectionIcon } from "@/components/features/collections/CollectionIcon";
import { CategoryFilter } from "@/components/features/marketing/CategoryFilter";
import { Workbench } from "@/components/features/marketing/Workbench";
import { CategoryIcon } from "@/components/features/tools/CategoryIcon";
import { PricingBadge } from "@/components/features/tools/PricingBadge";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { buttonVariants } from "@/components/ui/button";
import { Tab, Tabs, TabsList, TabsPanel } from "@/components/ui/tabs";
import { FIRST_WALKTHROUGH, LANDING_GROUPS, TRACKS } from "@/lib/landing";
import { contentHref } from "@/lib/learn";
import { FEATURED_GUIDE, LEARN_BLURBS } from "@/lib/learn-cards";
import type { Collection } from "@/lib/queries/collections";
import type { Content } from "@/lib/queries/content";
import type { Testimonial } from "@/lib/queries/testimonials";
import type { Tool } from "@/lib/queries/tools";
import type { Walkthrough } from "@/lib/queries/walkthroughs";
import type { WhatsNewItem } from "@/lib/queries/whats-new";
import { roleLevelLabel } from "@/lib/role-level";
import { initialsFrom } from "@/lib/testimonials";
import { CATEGORY_BLURBS, TOOL_CATEGORIES } from "@/lib/tool-categories";
import { toolsHref } from "@/lib/tools-url";
import { cn } from "@/lib/utils";
import { walkthroughHref } from "@/lib/walkthroughs";
import {
  dateLabel,
  EVENT_LABELS,
  KIND_LABELS,
  whatsNewKey,
} from "@/lib/whats-new";

type Props = {
  /** The tools lib/landing.ts names, by slug. */
  tools: Map<string, Tool>;
  collections: Collection[];
  /** Published testimonials (VIB-102). Empty until real people have said something. */
  testimonials: Testimonial[];
  guides: Content[];
  featuredGuide: Content | undefined;
  whatsNew: WhatsNewItem[];
  /** The top-ranked skills (VIB-131). The copy makes no claim about the rank. */
  topSkills: Tool[];
  /** Newest first. The first one gets the hero chip and the lime band. */
  walkthroughs: Walkthrough[];
};

/** Content width, matching the site header and footer. */
const WRAP = "mx-auto w-full max-w-7xl px-4 sm:px-6";
const SECTION = `reveal ${WRAP} pb-10 md:pb-14`;

const EYEBROW = "font-mono text-[0.6875rem] leading-4 uppercase";
const H2 =
  "font-heading text-[1.5rem] leading-tight font-bold tracking-tight text-balance md:text-[2rem]";
const H3 = "font-heading text-lg leading-snug font-semibold tracking-tight";

/**
 * Lime as text on the primary fill. Light mode only: the dark primary is too
 * pale for it (about 3.5:1), so there it takes the fill's own ink.
 */
const LIME_ON_PRIMARY = "text-highlight dark:text-primary-foreground";

/** The ink surface: dark in both modes, so lime text clears contrast on it. */
const INK = "bg-foreground text-background dark:bg-card dark:text-foreground";

/**
 * Marketing homepage, what a visitor sees at / (rebuilt 2026-12-25 to the
 * Landing Page design). Signed-in users get the app shell instead.
 *
 * No counts and no read times anywhere (VIB-116), and nothing the product
 * does not do: no autosave, no promised build time, no invented quotes.
 * Motion is CSS-only, see `.reveal` in globals.css.
 */
export function MarketingHome({
  tools,
  collections,
  testimonials,
  guides,
  featuredGuide,
  whatsNew,
  topSkills,
  walkthroughs,
}: Props) {
  const flagship = walkthroughs.at(0);

  return (
    <main data-landing>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section
        className={`${WRAP} grid items-center gap-8 pt-6 pb-10 md:pt-8 md:pb-14 lg:grid-cols-2`}
      >
        <div className="flex min-w-0 flex-col gap-5 md:gap-6">
          {flagship ? (
            <Link
              href={`/walkthroughs/${flagship.slug}`}
              className="bg-secondary border-border hover:border-primary inline-flex max-w-full items-center gap-2 self-start rounded-chip border py-1 pr-3 pl-1 text-xs font-medium transition-colors"
            >
              <span
                className={`${EYEBROW} bg-highlight text-highlight-foreground shrink-0 rounded-chip px-2 py-0.5 font-semibold`}
              >
                Free walkthrough
              </span>
              <span className="truncate">{flagship.title}</span>
              <IconArrowRight
                aria-hidden
                className="text-muted-foreground size-3.5 shrink-0"
              />
            </Link>
          ) : null}

          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-[1.875rem] leading-[1.15] font-bold tracking-tight text-balance md:text-[2.5rem]">
              Ship your first app with AI.{" "}
              <span className="text-primary block">
                No guesswork. No hype.
              </span>
            </h1>
            <p className="text-muted-foreground max-w-prose text-sm leading-relaxed text-pretty md:text-base">
              Know which AI tool to open, what to type into it, and what to do
              when it breaks. Follow the steps from a rough idea to a live link
              you can send to anyone.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
            <PrimaryCta href={FIRST_WALKTHROUGH}>
              Start the free walkthrough
            </PrimaryCta>
            <SoftCta href="/tools">
              <IconCompass aria-hidden className="text-primary" />
              Find the right AI tool
            </SoftCta>
          </div>

          <ul className="border-border text-muted-foreground flex flex-wrap gap-x-4 gap-y-1.5 border-t pt-3 text-xs font-medium">
            {[
              "Free to browse",
              "No card, no sign-up to start",
              "Affiliate links always labelled",
            ].map((promise) => (
              <li key={promise} className="flex items-center gap-1.5">
                <IconCircleCheck
                  aria-hidden
                  className="text-success size-4 shrink-0"
                />
                {promise}
              </li>
            ))}
          </ul>
        </div>

        <Workbench walkthroughs={walkthroughs} tools={tools} />
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className={SECTION}>
        <Head eyebrow="How it works" title="Idea in. Live project out.">
          <p className="text-muted-foreground text-sm">
            Read everything without an account. Make one when you want to save
            your place.
          </p>
        </Head>
        <ol className="grid gap-gutter-sm md:grid-cols-3 md:gap-gutter">
          {STEPS.map((step, i) => {
            const filled = i === 0;
            return (
              <li
                key={step.title}
                className={cn(
                  "flex flex-col gap-3 rounded-2xl border p-card-sm md:p-card",
                  filled
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "flex size-10 items-center justify-center rounded-full",
                      filled
                        ? "bg-highlight text-highlight-foreground"
                        : "bg-primary/10 text-primary-ink",
                    )}
                  >
                    <step.Icon aria-hidden className="size-5" />
                  </span>
                  <span
                    className={cn(
                      EYEBROW,
                      filled ? LIME_ON_PRIMARY : "text-primary",
                    )}
                  >
                    Step {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="font-heading text-[1.375rem] leading-7 font-semibold tracking-tight">
                  {step.title}
                </h3>
                <div
                  className={cn(
                    "flex flex-col gap-3 text-sm leading-relaxed",
                    filled ? "" : "text-muted-foreground",
                  )}
                >
                  <p>{step.blurb}</p>
                  <ul className="flex flex-col gap-2">
                    {step.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <IconCheck
                          aria-hidden
                          className={cn(
                            "mt-0.5 size-4.5 shrink-0",
                            filled ? LIME_ON_PRIMARY : "text-primary",
                          )}
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <ArrowLink
                  href={step.href}
                  className={cn(
                    "mt-auto self-start pt-3",
                    filled ? LIME_ON_PRIMARY : "text-primary",
                  )}
                >
                  {step.cta}
                </ArrowLink>
              </li>
            );
          })}
        </ol>
      </section>

      {/* ── Directory ────────────────────────────────────────────────── */}
      <section className={SECTION}>
        <Head
          eyebrow="The directory"
          title="Every AI coding tool, sorted so you can choose."
          lede="Pick the kind of thing you need. Every tool page says what it does, what it costs and who it suits."
        >
          <Link
            href="/tools"
            className="bg-card border-border hover:border-primary text-primary inline-flex shrink-0 items-center gap-1.5 self-start rounded-chip border px-4 py-1.5 text-sm font-semibold transition-colors md:self-auto"
          >
            View all tools
            <IconArrowRight aria-hidden className="size-4" />
          </Link>
        </Head>

        <div className="grid items-stretch gap-gutter lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <CategoryFilter
              groups={LANDING_GROUPS.map(({ id, label, spotlight }) => ({
                id,
                label,
                spotlight: <Spotlight spotlight={spotlight} tools={tools} />,
              }))}
              tiles={[
                ...TOOL_CATEGORIES.map((category) => ({
                  key: category.value,
                  group: LANDING_GROUPS.find((group) =>
                    group.categories.includes(category.value),
                  )!.id,
                  node: (
                    <Tile
                      href={toolsHref({ category: category.value })}
                      icon={
                        <CategoryIcon
                          category={category.value}
                          className="size-5"
                        />
                      }
                      title={category.label}
                      blurb={CATEGORY_BLURBS[category.value]}
                    />
                  ),
                })),
                {
                  key: "compare",
                  group: "core" as const,
                  node: (
                    <Tile
                      href="/compare"
                      icon={
                        <IconArrowsLeftRight aria-hidden className="size-5" />
                      }
                      title="Compare tools"
                      blurb="Stuck between two? Put them side by side."
                      accent
                    />
                  ),
                },
              ]}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-gutter lg:col-span-4">
            {topSkills.length ? (
              <div className="bg-primary text-primary-foreground flex flex-1 flex-col justify-between gap-5 rounded-2xl p-card-sm md:p-card">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className={`${EYEBROW} ${LIME_ON_PRIMARY}`}>
                      Agent skills
                    </p>
                    <Link
                      href="/skills"
                      className={`${LIME_ON_PRIMARY} text-xs font-medium hover:underline`}
                    >
                      Explore skills
                    </Link>
                  </div>
                  <h3 className="font-heading text-[1.375rem] leading-7 font-semibold tracking-tight">
                    Teach your agent how you work.
                  </h3>
                  <p className="text-sm leading-relaxed">
                    A skill is a folder of instructions your agent opens when a
                    task matches, so it follows a method instead of making one
                    up. Add one of these and see the difference.
                  </p>
                </div>
                <ul className="flex flex-col gap-2">
                  {topSkills.map((skill) => (
                    <li key={skill.id}>
                      <Link
                        href={`/tools/${skill.slug}`}
                        className="group bg-primary-foreground/10 hover:bg-primary-foreground/15 flex items-center justify-between gap-2 rounded-xl px-4 py-3 transition-colors"
                      >
                        <span className="min-w-0">
                          <span className="font-heading block font-semibold">
                            {skill.name}
                          </span>
                          <span className="line-clamp-2 text-[0.8125rem] leading-[1.125rem]">
                            {skill.tagline}
                          </span>
                        </span>
                        <IconArrowRight
                          aria-hidden
                          className={`${LIME_ON_PRIMARY} size-4.5 shrink-0 transition-transform group-hover:translate-x-0.5`}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {featuredGuide ? (
              <Link
                href={contentHref(featuredGuide.type, featuredGuide.slug)}
                className={`${INK} group border-border hover:border-primary flex flex-col overflow-hidden rounded-2xl border transition-colors`}
              >
                {/* Already sized WebP from public/; next/image would only re-encode it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={FEATURED_GUIDE.image}
                  alt=""
                  width={1376}
                  height={768}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
                <span className="flex flex-col gap-2 p-4">
                  <span className={`${EYEBROW} text-highlight`}>
                    Safety guide
                  </span>
                  <span className={H3}>{featuredGuide.title}</span>
                  <span className="text-[0.8125rem] leading-[1.125rem] opacity-80">
                    {LEARN_BLURBS[featuredGuide.slug]}
                  </span>
                  <span className="flex items-center justify-between pt-1">
                    <span className="bg-highlight text-highlight-foreground inline-flex items-center gap-1 rounded-chip px-3 py-1 text-xs font-medium">
                      Read the guide
                      <IconArrowRight aria-hidden className="size-3.5" />
                    </span>
                    <span className="font-mono text-[0.6875rem] opacity-70">
                      {roleLevelLabel(featuredGuide.role_level)}
                    </span>
                  </span>
                </span>
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {/* ── Before / after ───────────────────────────────────────────── */}
      <section className={SECTION}>
        <Head eyebrow="The difference" title="Same AI. Very different results." />
        <div className="grid gap-gutter-sm md:grid-cols-2 md:gap-gutter">
          <ContrastList
            heading="Without a map"
            tag="Guesswork"
            items={CONTRAST.map((row) => row.without)}
          />
          <ContrastList
            heading="With Viberation"
            tag="Guided"
            items={CONTRAST.map((row) => row.with)}
            positive
          />
        </div>
      </section>

      {/* ── Collections ──────────────────────────────────────────────── */}
      {collections.length ? (
        <section className={SECTION}>
          <Head
            eyebrow="Starter stacks"
            title="Tools that already work together."
          >
            <ArrowLink href="/collections" className="text-primary">
              View all collections
            </ArrowLink>
          </Head>
          <ul className="grid gap-gutter-sm md:grid-cols-3 md:gap-gutter">
            {collections.map((collection, i) => {
              const tone = STACK_TONES[i % STACK_TONES.length];
              return (
                <li key={collection.id}>
                  <Link
                    href={`/collections/${collection.slug}`}
                    className={`motion-lift group flex h-full flex-col justify-between gap-8 rounded-2xl p-card-sm md:p-card ${tone.card}`}
                  >
                    <span className="flex items-center justify-between">
                      <span className="flex size-11 items-center justify-center rounded-full bg-current/15">
                        <CollectionIcon
                          collection={collection}
                          className="size-5.5"
                        />
                      </span>
                      <span className={`${EYEBROW} ${tone.accent}`}>
                        Collection
                      </span>
                    </span>
                    <span className="flex flex-1 flex-col gap-2">
                      <span className={H3}>{collection.title}</span>
                      <span className="text-sm leading-relaxed">
                        {collection.description}
                      </span>
                      <span
                        className={`mt-auto inline-flex items-center gap-1 pt-2 text-sm font-semibold ${tone.accent}`}
                      >
                        See the stack
                        <IconArrowRight
                          aria-hidden
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* ── Flagship walkthrough ─────────────────────────────────────── */}
      {flagship ? (
        <section className={SECTION}>
          <div className="bg-highlight text-highlight-foreground flex flex-col gap-5 rounded-2xl p-card-sm md:gap-6 md:p-card-lg">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="flex max-w-2xl flex-col gap-2">
                <p className={EYEBROW}>Free guided walkthrough</p>
                <h2 className={H2}>{flagship.title}</h2>
                <p className="text-sm leading-relaxed text-pretty md:text-base">
                  Pick a step to see what happens in it. Each one gives you a
                  prompt to copy and a way to check the result before you move
                  on.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5 lg:items-end">
                {/* highlight-foreground, not foreground: that one turns white in dark mode. */}
                <Link
                  href={walkthroughHref(flagship.slug)}
                  className="bg-highlight-foreground text-highlight inline-flex h-11 items-center justify-center gap-2 rounded-chip px-6 text-sm font-semibold transition-opacity hover:opacity-90"
                >
                  Start step 1
                  <IconArrowRight aria-hidden className="size-4.5" />
                </Link>
                <p className="text-xs font-medium max-lg:text-center">
                  Free. No account needed to start.
                </p>
              </div>
            </div>

            <Tabs defaultValue={flagship.steps[0].key} className="flex flex-col gap-4">
              <TabsList
                aria-label="Walkthrough steps"
                className="border-highlight-foreground/15 -mx-(--spacing-card-sm) flex gap-1.5 overflow-x-auto border-t px-(--spacing-card-sm) pt-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
              >
                {flagship.steps.map((step, i) => (
                  <Tab
                    key={step.key}
                    value={step.key}
                    className="data-active:bg-highlight-foreground data-active:text-highlight focus-visible:outline-highlight-foreground shrink-0 cursor-pointer rounded-chip bg-white/80 px-3 py-1 font-mono text-[0.6875rem] leading-4 whitespace-nowrap transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {String(i + 1).padStart(2, "0")} {step.title}
                  </Tab>
                ))}
              </TabsList>
              {flagship.steps.map((step, i) => (
                <TabsPanel
                  key={step.key}
                  value={step.key}
                  className="rounded-xl bg-white/50 px-4 py-3 text-sm leading-relaxed"
                >
                  <strong className="font-semibold">
                    Step {i + 1}, {step.title}.
                  </strong>{" "}
                  {step.intro}{" "}
                  <Link
                    href={walkthroughHref(flagship.slug, i)}
                    className="font-semibold whitespace-nowrap underline underline-offset-2"
                  >
                    Open this step
                  </Link>
                </TabsPanel>
              ))}
            </Tabs>
          </div>
        </section>
      ) : null}

      {/* ── Who it's for, guides, what's new ─────────────────────────── */}
      <section className={`${INK} py-10 md:py-14`}>
        <div className={`${WRAP} flex flex-col gap-10`}>
          <Tabs
            defaultValue={TRACKS[0].id}
            orientation="vertical"
            className="grid items-center gap-8 lg:grid-cols-12"
          >
            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="flex flex-col gap-2">
                <p className={`${EYEBROW} text-highlight`}>Who it&rsquo;s for</p>
                <h2 className={H2}>
                  Wherever you&rsquo;re{" "}
                  <span className="text-highlight">starting from.</span>
                </h2>
                <p className="text-sm opacity-75">
                  Pick the one that sounds like you.
                </p>
              </div>
              <TabsList
                aria-label="Where you are starting from"
                className="flex flex-col divide-y divide-current/15 border-y border-current/15"
              >
                {TRACKS.map((track, i) => (
                  <Tab
                    key={track.id}
                    value={track.id}
                    className="group focus-visible:outline-highlight flex cursor-pointer items-center gap-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span className="group-data-active:text-highlight font-mono text-[0.6875rem] opacity-60 group-data-active:opacity-100">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="font-heading group-data-active:text-highlight group-hover:text-highlight block font-semibold transition-colors">
                        {track.name}
                      </span>
                      <span className="block text-[0.8125rem] leading-[1.125rem] opacity-75">
                        {track.hint}
                      </span>
                    </span>
                    <IconArrowRight
                      aria-hidden
                      className="group-data-active:text-highlight group-hover:text-highlight size-4.5 shrink-0 opacity-50 transition-colors group-hover:opacity-100 group-data-active:opacity-100"
                    />
                  </Tab>
                ))}
              </TabsList>
            </div>

            <div className="min-w-0 lg:col-span-7">
              {TRACKS.map((track) => (
                <TabsPanel
                  key={track.id}
                  value={track.id}
                  className="bg-primary text-primary-foreground flex flex-col gap-5 rounded-2xl p-card-sm md:gap-6 md:p-card-lg"
                >
                  <div className="flex flex-col gap-3">
                    <p className={`${EYEBROW} ${LIME_ON_PRIMARY}`}>
                      {track.name}
                    </p>
                    <h3 className="font-heading text-[1.375rem] leading-7 font-semibold tracking-tight text-balance">
                      {track.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-pretty md:text-base">
                      {track.blurb}
                    </p>
                  </div>
                  <div className="flex flex-col justify-between gap-4 border-t border-current/20 pt-4 sm:flex-row sm:items-center">
                    <ul className="flex flex-wrap gap-1.5">
                      {track.tags.map((tag) => (
                        <li
                          key={tag}
                          className="bg-primary-foreground/10 rounded-chip px-3 py-1 font-mono text-[0.6875rem] leading-4"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={track.href}
                      className="bg-highlight text-highlight-foreground hover:bg-highlight-hover inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-chip px-6 text-sm font-semibold transition-colors"
                    >
                      {track.cta}
                      <IconArrowRight aria-hidden className="size-4.5" />
                    </Link>
                  </div>
                </TabsPanel>
              ))}
            </div>
          </Tabs>

          {testimonials.length ? <Quotes testimonials={testimonials} /> : null}

          <div className="grid gap-10 border-t border-current/15 pt-8 lg:grid-cols-2 lg:gap-8">
            <Guides guides={guides} />
            <NewsStream items={whatsNew} />
          </div>
        </div>
      </section>

      {/* ── Founder note and FAQ ─────────────────────────────────────── */}
      <section
        className={`reveal ${WRAP} grid items-start gap-10 py-10 md:py-14 lg:grid-cols-12 lg:gap-8`}
      >
        {/*
          A signed statement of intent rather than a founder bio (Ali,
          2026-09-12): it argues for the reader's next move, not for us.
        */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <p className={`${EYEBROW} text-primary`}>Why this exists</p>
          <h2 className={H2}>You don&rsquo;t need permission to build.</h2>
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
            What stops most people now isn&rsquo;t talent or money. It&rsquo;s
            not knowing which tool to open, what to type into it, and what to do
            when it breaks. That is the part we write down.
          </p>
          <p className="text-sm leading-relaxed font-semibold">
            Pick one idea. Start it today. Ship it before you feel ready.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <span
              aria-hidden
              className="bg-primary text-primary-foreground font-heading flex size-11 items-center justify-center rounded-full font-semibold"
            >
              AR
            </span>
            <p className="text-sm">
              <span className="block font-semibold">Ali Rizwan</span>
              <span className="text-muted-foreground text-[0.8125rem]">
                Founder
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-7">
          <p className={`${EYEBROW} text-primary`}>FAQ</p>
          <h2 className="font-heading text-[1.375rem] leading-7 font-semibold tracking-tight">
            Questions, answered.
          </h2>
          {/* Native <details>, no JS. The shared name lets only one be open at a time. */}
          <div className="bg-card border-border divide-border divide-y overflow-hidden rounded-2xl border">
            {FAQS.map((faq, i) => (
              <details
                key={faq.q}
                name="faq"
                open={i === 0}
                className="group open:bg-primary/8 transition-colors"
              >
                <summary className="font-heading group-open:text-primary-ink hover:text-primary-ink focus-visible:outline-ring flex cursor-pointer list-none items-center justify-between gap-3 px-card-sm py-4 font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 md:px-card [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <IconChevronDown
                    aria-hidden
                    className="text-muted-foreground group-open:text-primary-ink size-5 shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="text-muted-foreground px-card-sm pb-4 text-sm leading-relaxed md:px-card">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Closing call ─────────────────────────────────────────────── */}
      <section className={SECTION}>
        <div className="bg-secondary border-border flex flex-col items-center gap-4 rounded-2xl border p-card text-center md:p-card-lg">
          <h2 className="font-heading text-[1.875rem] leading-[1.15] font-bold tracking-tight text-balance md:text-[2.5rem]">
            Stop researching.{" "}
            <span className="text-primary">Start shipping.</span>
          </h2>
          <p className="text-muted-foreground max-w-xl text-sm leading-relaxed text-pretty md:text-base">
            A free account saves the tools you like, the guides you&rsquo;ve
            read and your progress through each walkthrough.
          </p>
          <div className="flex w-full flex-col justify-center gap-2 sm:flex-row sm:gap-3">
            <PrimaryCta href="/signup">Create a free account</PrimaryCta>
            <SoftCta href="/learn">Read the guides</SoftCta>
          </div>
        </div>
      </section>
    </main>
  );
}

function PrimaryCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={buttonVariants({
        size: "lg",
        className: "rounded-chip px-6 font-semibold",
      })}
    >
      {children}
      <IconArrowRight aria-hidden className="size-4.5" />
    </Link>
  );
}

function SoftCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={buttonVariants({
        variant: "outline",
        size: "lg",
        className:
          "bg-card hover:bg-card hover:border-primary rounded-chip px-6 font-semibold",
      })}
    >
      {children}
    </Link>
  );
}

function ArrowLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex shrink-0 items-center gap-1 text-sm font-semibold hover:underline",
        className,
      )}
    >
      {children}
      <IconArrowRight
        aria-hidden
        className="size-4 transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

/** A section's eyebrow and title, with whatever sits at the far end. */
function Head({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col justify-between gap-3 md:mb-6 md:flex-row md:items-end">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <p className={`${EYEBROW} text-primary`}>{eyebrow}</p>
        <h2 className={H2}>{title}</h2>
        {lede ? (
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
            {lede}
          </p>
        ) : null}
      </div>
      {children}
    </div>
  );
}

/** One cell of the directory grid. */
function Tile({
  href,
  icon,
  title,
  badge,
  blurb,
  accent = false,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  badge?: React.ReactNode;
  blurb: string | null;
  /** The compare tile, tinted so it reads as the odd one out. */
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group border-border hover:border-primary flex h-full flex-col gap-1.5 rounded-xl border p-3 transition-colors md:p-4",
        accent ? "bg-highlight/25 hover:bg-highlight/45" : "bg-card",
      )}
    >
      <span className="text-primary flex h-5 items-center justify-between">
        {icon}
        {badge ?? (
          <IconArrowUpRight
            aria-hidden
            className="size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        )}
      </span>
      <span className="font-heading group-hover:text-primary font-semibold transition-colors">
        {title}
      </span>
      <span className="text-muted-foreground text-[0.8125rem] leading-[1.125rem]">
        {blurb}
      </span>
    </Link>
  );
}

/** What fills the directory panel under a filtered set of tiles. */
function Spotlight({
  spotlight,
  tools,
}: {
  spotlight: (typeof LANDING_GROUPS)[number]["spotlight"];
  tools: Map<string, Tool>;
}) {
  const { banner } = spotlight;
  return (
    <>
      <div className="flex flex-col gap-3">
        <h3 className={H3}>{spotlight.heading}</h3>
        <ul className="grid gap-gutter-sm sm:grid-cols-3">
          {spotlight.tools.map((slug) => {
            const tool = tools.get(slug);
            return tool ? (
              <li key={slug}>
                <Tile
                  href={`/tools/${slug}`}
                  icon={
                    <span className="flex size-5 items-center justify-center rounded-sm has-[img]:bg-white">
                      <ToolIcon tool={tool} className="size-4.5" />
                    </span>
                  }
                  badge={
                    tool.pricing_tier ? (
                      <PricingBadge tier={tool.pricing_tier} />
                    ) : null
                  }
                  title={tool.name}
                  blurb={tool.tagline}
                />
              </li>
            ) : null;
          })}
        </ul>
      </div>
      <div
        className={`${INK} border-border flex max-h-64 flex-1 flex-col justify-between gap-4 rounded-xl p-card-sm sm:flex-row sm:items-center md:p-card dark:border`}
      >
        <div className="flex flex-col gap-1">
          <p className={`${EYEBROW} text-highlight`}>{banner.eyebrow}</p>
          <h4 className={H3}>{banner.title}</h4>
          <p className="text-[0.8125rem] leading-[1.125rem] opacity-80">
            {banner.blurb}
          </p>
        </div>
        <Link
          href={banner.href}
          className="bg-highlight text-highlight-foreground hover:bg-highlight-hover inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-chip px-4 text-xs font-medium transition-colors"
        >
          {banner.cta}
          <IconArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </>
  );
}

/** One side of the before/after pair. */
function ContrastList({
  heading,
  tag,
  items,
  positive = false,
}: {
  heading: string;
  tag: string;
  items: readonly string[];
  positive?: boolean;
}) {
  const Icon = positive ? IconCheck : IconX;
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border p-card-sm md:p-card",
        positive
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-secondary border-border",
      )}
    >
      <div className="flex items-center justify-between">
        <h3 className={H3}>{heading}</h3>
        <span
          className={cn(
            "font-mono text-[0.6875rem] leading-4",
            positive
              ? "bg-highlight text-highlight-foreground rounded-chip px-2 py-0.5 font-semibold"
              : "text-muted-foreground",
          )}
        >
          {tag}
        </span>
      </div>
      <ul
        className={cn(
          "flex flex-col gap-3 text-sm",
          positive ? "" : "text-muted-foreground",
        )}
      >
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Icon
              aria-hidden
              className={cn(
                "mt-px size-4.5 shrink-0",
                positive && LIME_ON_PRIMARY,
              )}
            />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Quotes({ testimonials }: { testimonials: Testimonial[] }) {
  return (
    <ul className="grid gap-gutter md:grid-cols-3">
      {testimonials.map((t) => (
        <li
          key={t.id}
          className="flex flex-col justify-between gap-4 rounded-2xl border border-current/15 bg-current/5 p-card-sm md:p-card"
        >
          <blockquote className="text-sm leading-relaxed">
            &ldquo;{t.quote}&rdquo;
          </blockquote>
          <p className="flex items-center gap-3 text-[0.8125rem]">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-current/15 text-xs font-semibold"
            >
              {/* Its own colour: bg-current above reads the same currentColor. */}
              {initialsFrom(t.author_name, t.initials)}
            </span>
            <span className="opacity-75">
              {t.author_name}
              {t.location ? ` · ${t.location}` : ""}
            </span>
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Heading row of the two columns on the ink band. */
function InkHead({
  eyebrow,
  title,
  href,
  link,
}: {
  eyebrow: string;
  title: string;
  href: string;
  link: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        <p className={`${EYEBROW} text-highlight`}>{eyebrow}</p>
        <h2 className="font-heading text-[1.375rem] leading-7 font-semibold tracking-tight">
          {title}
        </h2>
      </div>
      <ArrowLink href={href} className="text-highlight text-xs font-medium">
        {link}
      </ArrowLink>
    </div>
  );
}

function Guides({ guides: [lead, ...rest] }: { guides: Content[] }) {
  if (!lead) return null;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <InkHead
        eyebrow="Learn"
        title="Guides that don't skip steps."
        href="/learn"
        link="All guides"
      />
      <Link
        href={contentHref(lead.type, lead.slug)}
        className="group hover:border-highlight/60 flex flex-col gap-3 rounded-2xl border border-current/15 bg-current/5 p-card-sm transition-colors md:p-card"
      >
        <span className="flex items-center justify-between">
          <span
            className={`${EYEBROW} bg-highlight text-highlight-foreground rounded-chip px-2 py-0.5 font-semibold`}
          >
            Latest
          </span>
          <span className="font-mono text-[0.6875rem] opacity-70">
            {roleLevelLabel(lead.role_level)}
          </span>
        </span>
        <span className={`${H3} group-hover:text-highlight transition-colors`}>
          {lead.title}
        </span>
        {LEARN_BLURBS[lead.slug] ? (
          <span className="text-sm leading-relaxed opacity-80">
            {LEARN_BLURBS[lead.slug]}
          </span>
        ) : null}
        <span className="text-highlight inline-flex items-center gap-1 text-xs font-medium">
          Read the guide
          <IconArrowRight aria-hidden className="size-4" />
        </span>
      </Link>
      <ul className="divide-y divide-current/15 border-y border-current/15">
        {rest.map((item) => (
          <li key={item.id}>
            <Link
              href={contentHref(item.type, item.slug)}
              className="group flex items-center justify-between gap-3 py-3"
            >
              <span>
                <span className="font-heading group-hover:text-highlight block font-semibold transition-colors">
                  {item.title}
                </span>
                <span className="font-mono text-[0.6875rem] opacity-70">
                  {roleLevelLabel(item.role_level)}
                </span>
              </span>
              <IconArrowRight
                aria-hidden
                className="group-hover:text-highlight size-4.5 shrink-0 opacity-50 transition-colors group-hover:opacity-100"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewsStream({ items }: { items: WhatsNewItem[] }) {
  if (!items.length) return null;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <InkHead
        eyebrow="What's new"
        title="Recently added and updated."
        href="/new"
        link="See all"
      />
      <ol className="ml-1.5 flex flex-col gap-6 border-l border-current/20 py-1 pl-6">
        {items.map((item, i) => (
          <li key={whatsNewKey(item)} className="relative">
            <span
              aria-hidden
              className={cn(
                "absolute top-1 -left-[1.84rem] size-2.5 rounded-full",
                i === 0 ? "bg-highlight" : "bg-muted-foreground",
              )}
            />
            <Link
              href={item.view?.href ?? item.href ?? "/changelog"}
              className="group flex flex-col gap-1"
            >
              <span className="flex flex-wrap items-center gap-x-2 font-mono text-[0.6875rem] leading-4">
                <span className="text-highlight font-semibold uppercase">
                  {item.view?.eyebrow ?? KIND_LABELS[item.kind]}
                </span>
                <span className="opacity-70">
                  {EVENT_LABELS[item.event]} {dateLabel(item.at)}
                </span>
              </span>
              <span className="font-heading group-hover:text-highlight font-semibold transition-colors">
                {item.view?.title ?? item.title}
              </span>
              <span className="line-clamp-2 text-[0.8125rem] leading-[1.125rem] opacity-75">
                {item.note ?? item.view?.description ?? item.summary}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

const STACK_TONES = [
  { card: "bg-primary text-primary-foreground", accent: LIME_ON_PRIMARY },
  { card: "bg-highlight text-highlight-foreground", accent: "" },
  { card: INK, accent: "text-highlight" },
] as const;

const STEPS = [
  {
    Icon: IconLayoutGrid,
    title: "Pick your tools.",
    blurb:
      "See what each tool is for before you sign up to anything, and skip the weekend of YouTube.",
    points: [
      "Sorted by what it does, in plain words",
      "Pricing and who it suits on every page",
    ],
    cta: "Compare the tools",
    href: "/compare",
  },
  {
    Icon: IconBook2,
    title: "Follow the steps.",
    blurb:
      "Copy the prompt, paste it into your AI tool, then check the result before you go on.",
    points: [
      "Every prompt written for the step you're on",
      "Another prompt ready for when you get stuck",
    ],
    cta: "Read the guides",
    href: "/learn",
  },
  {
    Icon: IconRocket,
    title: "Ship it.",
    blurb:
      "Finish with a real link on the internet, not a folder on your laptop.",
    points: [
      "Hosting picked and set up along the way",
      "No coding background assumed",
    ],
    cta: "Start the walkthrough",
    href: FIRST_WALKTHROUGH,
  },
] as const;

const CONTRAST = [
  {
    without: "Prompts copied from random threads",
    with: "A prompt written for the step you're on",
  },
  {
    without: "Tools picked from sponsored roundups",
    with: "Honest tradeoffs, affiliate links labelled",
  },
  {
    without: "Tutorials that skip the step you're stuck on",
    with: "Every step shown, with a way to check it worked",
  },
  {
    without: "A half-finished project stuck on localhost",
    with: "A live link you can share",
  },
] as const;

/**
 * Every answer must stay true of the product as shipped — no "free forever",
 * no autosave, no tool recommendation the directory does not back up.
 */
const FAQS = [
  {
    q: "Do I need to know how to code?",
    a: "No. The first walkthrough assumes no experience, and every step gives you a prompt to paste into your AI tool. You'll learn what the code does as you go, in plain English.",
  },
  {
    q: "Is it really free?",
    a: "Yes. The directory, the guides and the walkthroughs are free to browse, with no card and no trial. A free account adds bookmarks, reading history and saved walkthrough progress.",
  },
  {
    q: "How does Viberation make money?",
    a: "Some tool links are affiliate links, which means we may earn a commission if you sign up. Every one is labelled, and it never changes what we say about a tool.",
  },
  {
    q: "Which AI tool should I start with?",
    a: "Start the walkthrough. It tells you what to use at each step. If you'd rather choose first, compare a few side by side and see who each one is best for.",
  },
  {
    q: "I'm not a beginner. Is this for me?",
    a: "Yes. There are guides on agent skills, MCP servers and running several coding CLIs, plus collections put together for people who have shipped before.",
  },
] as const;
