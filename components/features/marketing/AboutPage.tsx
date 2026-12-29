import {
  IconListCheck,
  IconMail,
  IconScale,
  IconShieldCheck,
} from "@tabler/icons-react";

import {
  ArrowLink,
  EYEBROW,
  H2,
  Head,
  INK,
  InkTabs,
  LIME_ON_PRIMARY,
  PrimaryCta,
  SECTION,
  SoftCta,
  WRAP,
} from "@/components/features/marketing/parts";
import { aboutMilestones, LISTING_STAGES, monthLabel } from "@/lib/about";
import { FIRST_WALKTHROUGH } from "@/lib/landing";
import { FEATURED_GUIDE } from "@/lib/learn-cards";

/**
 * /about, to the About design. It shares its parts with the homepage.
 *
 * The design's own copy claimed weekly re-tests and hands-on audits. Those
 * are not things we do, so they are not here. See lib/about.ts.
 */
export function AboutPage() {
  return (
    // data-landing: the page ends on its own padding, like the homepage.
    <main data-landing>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section
        className={`${WRAP} grid items-center gap-8 pt-6 pb-10 md:pt-8 md:pb-14 lg:grid-cols-2`}
      >
        <div className="flex min-w-0 flex-col gap-5 md:gap-6">
          <p className="bg-secondary border-border inline-flex max-w-full items-center gap-2 self-start rounded-chip border py-1 pr-3 pl-1 text-xs font-medium">
            <span
              className={`${EYEBROW} bg-highlight text-highlight-foreground shrink-0 rounded-chip px-2 py-0.5 font-semibold`}
            >
              About
            </span>
            Independent and solo-run
          </p>

          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-[1.875rem] leading-[1.15] font-bold tracking-tight text-balance md:text-[2.5rem]">
              Spend less time choosing AI tools.{" "}
              <span className="text-primary">More time building.</span>
            </h1>
            <p className="text-muted-foreground max-w-prose text-sm leading-relaxed text-pretty md:text-base">
              Viberation is a free guide to building with AI. It helps you pick
              a tool, gives you the prompts to use in it, and walks you through
              to a live link you can share.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
            <PrimaryCta href={FIRST_WALKTHROUGH}>
              Start the free walkthrough
            </PrimaryCta>
            <SoftCta href="/feedback">
              <IconMail aria-hidden className="text-primary" />
              Get in touch
            </SoftCta>
          </div>
        </div>

        <div className="bg-primary text-primary-foreground flex min-w-0 flex-col gap-5 rounded-2xl p-card md:gap-6 md:p-card-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`${EYEBROW} ${LIME_ON_PRIMARY}`}>Our promise</p>
            <p
              className={`${EYEBROW} bg-highlight text-highlight-foreground rounded-chip px-3 py-0.5 font-semibold`}
            >
              No paid listings
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h2 className={H2}>Nobody can buy a spot here.</h2>
            <p className="text-sm leading-relaxed text-pretty">
              Some tool links may be affiliate links, and some pages carry ads.
              That is how the site earns money. Neither one decides which tools
              are listed or what we say about them.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-3 border-t border-current/20 pt-4 md:pt-5">
            {PROMISES.map((promise) => (
              <div key={promise.term} className="flex flex-col gap-1">
                <dt
                  className={`${LIME_ON_PRIMARY} font-heading text-lg leading-tight font-semibold tracking-tight md:text-[1.375rem]`}
                >
                  {promise.term}
                </dt>
                <dd className="text-[0.8125rem] leading-[1.125rem]">
                  {promise.detail}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Principles ───────────────────────────────────────────────── */}
      <section className={SECTION}>
        <Head eyebrow="Our principles" title="What you can hold us to.">
          <p className="text-muted-foreground text-sm">
            They apply to every tool page, comparison and guide.
          </p>
        </Head>
        <ul className="grid gap-gutter-sm md:grid-cols-3 md:gap-gutter">
          {PRINCIPLES.map((principle, i) => (
            <li
              key={principle.title}
              className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-card-sm md:p-card"
            >
              <div className="flex items-center justify-between">
                <span className="bg-primary/10 text-primary-ink flex size-10 items-center justify-center rounded-full">
                  <principle.Icon aria-hidden className="size-5" />
                </span>
                <span className={`${EYEBROW} text-primary`}>
                  Principle {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="font-heading text-[1.375rem] leading-7 font-semibold tracking-tight">
                {principle.title}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
                {principle.text}
              </p>
              <ArrowLink
                href={principle.href}
                className="text-primary mt-auto self-start pt-3"
              >
                {principle.cta}
              </ArrowLink>
            </li>
          ))}
        </ul>
      </section>

      {/* ── How a tool gets listed, why this exists, milestones ───────── */}
      <section className={`${INK} py-10 md:py-14`}>
        <div className={`${WRAP} flex flex-col gap-10`}>
          <InkTabs
            eyebrow="How listing works"
            title={
              <>
                Every tool earns{" "}
                <span className="text-highlight">its place.</span>
              </>
            }
            lede="Pick a stage to see how a tool gets here, and what happens when a page is wrong."
            label="How a tool gets listed"
            items={LISTING_STAGES}
          />

          <div className="grid items-start gap-10 border-t border-current/15 pt-8 lg:grid-cols-2 lg:gap-8">
            {/* A statement of intent, not a founder bio (Ali, 2026-09-12). */}
            <div className="flex flex-col gap-4">
              <p className={`${EYEBROW} text-highlight`}>Why this exists</p>
              <h2 className={H2}>Your idea shouldn&rsquo;t wait on a tutorial.</h2>
              <p className="text-sm leading-relaxed text-pretty opacity-80">
                You can describe an app in plain English and watch it get built.
                Then something breaks, or there are several tools that all sound
                the same, and the idea goes back in a drawer. Viberation is here
                for that moment, so you always know what to do next.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <span
                  aria-hidden
                  className="bg-highlight text-highlight-foreground font-heading flex size-11 items-center justify-center rounded-full font-semibold"
                >
                  AR
                </span>
                <p className="text-sm">
                  <span className="block font-semibold">Ali Rizwan</span>
                  <span className="text-[0.8125rem] opacity-75">Founder</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className={`${EYEBROW} text-highlight`}>Milestones</h2>
                <ArrowLink
                  href="/changelog"
                  className="text-highlight text-xs font-medium"
                >
                  Full changelog
                </ArrowLink>
              </div>
              <ol className="divide-y divide-current/15 border-y border-current/15">
                {aboutMilestones().map((milestone) => (
                  <li
                    key={milestone.title}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="flex flex-col gap-1">
                      <h3 className="font-heading font-semibold">
                        {milestone.title}
                      </h3>
                      <p className="text-[0.8125rem] leading-[1.125rem] opacity-75">
                        {milestone.text}
                      </p>
                    </div>
                    <time
                      dateTime={milestone.date}
                      className="text-highlight shrink-0 font-mono text-[0.6875rem] leading-4"
                    >
                      {monthLabel(milestone.date)}
                    </time>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ── Closing call ─────────────────────────────────────────────── */}
      <section className={`${SECTION} pt-10 md:pt-14`}>
        <div className="bg-secondary border-border flex flex-col items-center gap-4 rounded-2xl border p-card text-center md:p-card-lg">
          <h2 className="font-heading text-[1.875rem] leading-[1.15] font-bold tracking-tight text-balance md:text-[2.5rem]">
            That&rsquo;s us.{" "}
            <span className="text-primary">Now build your thing.</span>
          </h2>
          <p className="text-muted-foreground max-w-xl text-sm leading-relaxed text-pretty md:text-base">
            Start with one small idea and follow the steps. If you get stuck,
            or something here is wrong, write to us.
          </p>
          <div className="flex w-full flex-col justify-center gap-2 sm:flex-row sm:gap-3">
            <PrimaryCta href={FIRST_WALKTHROUGH}>Start building</PrimaryCta>
            <SoftCta href="/feedback">Send us a message</SoftCta>
          </div>
        </div>
      </section>
    </main>
  );
}

const PROMISES = [
  { term: "Free", detail: "To read, with no account" },
  { term: "Labelled", detail: "Every affiliate link" },
  { term: "Never", detail: "A paid ranking" },
] as const;

const PRINCIPLES = [
  {
    Icon: IconScale,
    title: "Tradeoffs up front.",
    text: "Every tool looks great in its launch video. We tell you what it does, what it costs and who it suits, so you can rule it out before you sign up.",
    cta: "Compare tools",
    href: "/compare",
  },
  {
    Icon: IconListCheck,
    title: "No skipped steps.",
    text: "A walkthrough takes you from an idea to a live site. Each step gives you a prompt to copy, a way to check the result, and help for when it goes wrong.",
    cta: "See the walkthroughs",
    href: "/walkthroughs",
  },
  {
    Icon: IconShieldCheck,
    title: "Look before you install.",
    text: "Skills and MCP servers act on your behalf. We show you what a skill asks for and explain what to check, so you know what you're agreeing to.",
    cta: "Read the MCP safety guide",
    href: `/learn/${FEATURED_GUIDE.slug}`,
  },
] as const;
