import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { saveStepAction } from "@/app/(site)/walkthroughs/[slug]/actions";
import { AppreciateButton } from "@/components/features/discussion/AppreciateButton";
import { CommentThread } from "@/components/features/discussion/CommentThread";
import { ShareChips } from "@/components/features/resource/ShareChips";
import { IconArrowLeft, IconArrowRight, IconBookmark } from "@tabler/icons-react";

import { WalkthroughBlockView } from "@/components/features/walkthroughs/WalkthroughBlocks";
import { CATEGORY_ICONS } from "@/components/features/tools/CategoryIcon";
import { TextSize } from "@/components/ui/text-size";
import { StepBody } from "@/components/features/walkthroughs/StepBody";
import { WalkthroughSetupProvider } from "@/components/features/walkthroughs/SetupContext";
import { WalkthroughSetup } from "@/components/features/walkthroughs/WalkthroughSetup";
import { WalkthroughStepper } from "@/components/features/walkthroughs/WalkthroughStepper";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd } from "@/components/features/seo/JsonLd";
import { breadcrumbLd } from "@/lib/structured-data";
import { createClient } from "@/lib/integrations/supabase/server";
import { getAppreciationState } from "@/lib/queries/appreciations";
import { listComments } from "@/lib/queries/comments";
import {
  getWalkthroughBySlug,
  getWalkthroughProgress,
  getWalkthroughTools,
} from "@/lib/queries/walkthroughs";
import { toolView } from "@/lib/resource-view";
import { cn } from "@/lib/utils";
import { siteUrl } from "@/lib/site-url";
import {
  applySetup,
  clampSetup,
  parseSetup,
  setupCookieName,
  setupOptions,
} from "@/lib/walkthrough-setup";
import {
  resolveStepIndex,
  stepTaskIds,
  summariseProgress,
  walkthroughHref,
} from "@/lib/walkthroughs";
import type { WalkthroughBlock } from "@/lib/validation/walkthrough";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ step?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const walkthrough = await getWalkthroughBySlug(supabase, slug);

  if (!walkthrough) {
    return { title: "Walkthrough not found" };
  }
  return { title: walkthrough.title };
}

/**
 * The walkthrough runner (§31, VIB-44…VIB-46).
 *
 * Each step is a real URL, so the browser's back button, a bookmark and a
 * shared link all behave. Signed-in visitors resume where they stopped;
 * signed-out ones can read the whole thing but cannot tick anything off.
 */
export default async function WalkthroughRunnerPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const { step: stepParam } = await searchParams;

  const supabase = await createClient();

  /*
   * Two waves, not four. This page was the worst offender in the app: walkthrough
   * → session → progress → tools, each waiting on the last, and the tools
   * lookup was itself two round trips. Only progress genuinely depends on
   * anything earlier (it needs the user and the walkthrough id) — VIB-56.
   */
  const [walkthrough, { data: auth }] = await Promise.all([
    getWalkthroughBySlug(supabase, slug),
    supabase.auth.getUser(),
  ]);

  // Drafts are filtered out by RLS for anyone but staff, so this covers both
  // "no such walkthrough" and "not yours to see".
  if (!walkthrough) {
    notFound();
  }

  /*
   * The database still calls a walkthrough a wizard (VIB-120) — the rename
   * was UI and code only — so that is the target kind the discussion hangs
   * off, the same one bookmarks use.
   */
  const target = { targetType: "wizard", targetId: walkthrough.id } as const;

  const [progress, tools, appreciation, comments] = await Promise.all([
    auth.user
      ? getWalkthroughProgress(supabase, auth.user.id, walkthrough.id)
      : Promise.resolve(null),
    getWalkthroughTools(supabase, walkthrough.id),
    getAppreciationState(supabase, target, auth.user?.id),
    listComments(supabase, target, auth.user?.id),
  ]);

  /*
   * The reader's way through: how thorough, and alone or not. Everything
   * below reads `steps`, the walkthrough as this reader sees it, so the step
   * count, the progress and the last step all agree with what is on screen.
   * A walkthrough with no tagged content is unchanged by this.
   */
  const options = setupOptions(walkthrough.steps);
  const jar = await cookies();
  const setup = clampSetup(parseSetup(jar.get(setupCookieName(slug))?.value), options);
  const steps = applySetup(walkthrough.steps, setup);

  const stepIndex = resolveStepIndex(
    stepParam,
    progress?.stepIndex ?? null,
    steps.length,
  );
  const step = steps[stepIndex];

  const checklistState = progress?.checklistState ?? {};
  const summary = summariseProgress(steps, checklistState);

  const isLastStep = stepIndex === steps.length - 1;
  const returnTo = `/walkthroughs/${walkthrough.slug}?step=${stepIndex + 1}`;

  const stepperSteps = steps.map((s, i) => {
    const ids = stepTaskIds(steps, i);
    return {
      key: s.key,
      title: s.title,
      intro: s.intro,
      icon: s.icon,
      done: ids.filter((id) => checklistState[id]).length,
      total: ids.length,
    };
  });
  const current = stepperSteps[stepIndex];

  // Checklists render in the sidebar; StepBody lays out the rest.
  const checklists = step.blocks.filter((b) => b.kind === "checklist");
  const savePill =
    "bg-muted hover:border-primary inline-flex items-center gap-1.5 rounded-chip border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors";
  const renderBlock = (block: WalkthroughBlock, key: string) => (
    <WalkthroughBlockView
      key={key}
      block={block}
      walkthroughSlug={walkthrough.slug}
      stepIndex={stepIndex}
      checklistState={checklistState}
      canSave={Boolean(auth.user)}
    />
  );

  return (
    <main className="w-full" data-own-text-size>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: walkthrough.title,
            step: steps.map((s, i) => ({
              "@type": "HowToStep",
              position: i + 1,
              name: s.title,
              text: s.intro ?? s.title,
              url: `${siteUrl}/walkthroughs/${walkthrough.slug}?step=${i + 1}`,
            })),
          },
          breadcrumbLd([
            { name: "Walkthroughs", path: "/walkthroughs" },
            { name: walkthrough.title, path: `/walkthroughs/${walkthrough.slug}` },
          ]),
        ]}
      />

      {/* Header band: title, reader setup and the step rail */}
      <section className="bg-muted/40 dark:bg-card/60 border-b">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 md:px-6">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/walkthroughs"
              className="text-muted-foreground hover:text-primary inline-flex items-center gap-1 text-xs font-medium"
            >
              <IconArrowLeft aria-hidden className="size-4" />
              All walkthroughs
            </Link>
            <TextSize labelled className="shrink-0" />
          </div>

          <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">Walkthrough · Project build</Badge>
                {walkthrough.role_level ? (
                  <Badge variant="outline">{walkthrough.role_level}</Badge>
                ) : null}
                <Badge variant="outline" className="tabular-nums">
                  {steps.length} steps · Linear
                </Badge>
                {walkthrough.status === "draft" ? <Badge variant="secondary">Draft</Badge> : null}
              </div>
              <h1 className="font-heading text-[30px] leading-9 font-bold tracking-tight text-balance md:text-[40px] md:leading-[46px]">
                {walkthrough.title}
              </h1>
              {walkthrough.description ? (
                <p className="text-muted-foreground max-w-2xl text-base text-pretty">
                  {walkthrough.description}
                </p>
              ) : null}
            </div>
            {/*
              Fixed-height slot on desktop: the closed card sits level with the
              description, and opening it grows upwards from there, as in the reference,
              instead of pushing the card up.
            */}
            <div className="lg:relative lg:h-[62px]">
              <WalkthroughSetup
                slug={walkthrough.slug}
                stepKey={step.key}
                setup={setup}
                options={options}
              />
            </div>
          </div>

          <WalkthroughStepper
            slug={walkthrough.slug}
            steps={stepperSteps}
            currentIndex={stepIndex}
            progress={summary}
          />
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr]">
        <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-1">
          <WalkthroughSetupProvider setup={setup}>
            <StepBody
              step={step}
              blocks={step.blocks}
              index={stepIndex}
              count={steps.length}
              walkthroughSlug={walkthrough.slug}
              checklistState={checklistState}
              canSave={Boolean(auth.user)}
            />
          </WalkthroughSetupProvider>

          {isLastStep ? (
            <section className="bg-card rounded-xl border p-card">
              <h2 className="font-heading text-lg font-semibold">
                {summary.complete ? "That is the whole build. Well done." : "Nearly there"}
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                {summary.complete
                  ? "You have a project that exists on the internet. Keep going with a collection, or browse the directory for what to add next."
                  : `${summary.total - summary.done} task${summary.total - summary.done === 1 ? "" : "s"} still unticked. Go back through the steps and finish them off.`}
              </p>
              {/*
                Share sits on the last step only: a link shared from step 3
                sends the next person into the middle of a build.
              */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span className="font-heading mr-1 font-bold">Share this build</span>
                <ShareChips url={`${siteUrl}/walkthroughs/${walkthrough.slug}`} title={walkthrough.title} />
              </div>
            </section>
          ) : null}

          {/* Action bar */}
          <div className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-card-sm">
            <div className="flex items-center gap-2">
              <AppreciateButton
                target={target}
                count={appreciation.count}
                mine={appreciation.mine}
                returnTo={returnTo}
                variant="pill"
              />
              {auth.user ? (
                /*
                  Explicit save rather than writing on every page view: paging
                  through to look should not overwrite the step you reached.
                */
                <form action={saveStepAction}>
                  <input type="hidden" name="walkthrough_slug" value={walkthrough.slug} />
                  <input type="hidden" name="step_index" value={stepIndex} />
                  <button type="submit" className={savePill}>
                    <IconBookmark aria-hidden className="size-4" />
                    Save my place here
                  </button>
                </form>
              ) : (
                // Signed out, the same pill leads to sign-in and back here.
                <Link href={`/login?redirectTo=${encodeURIComponent(returnTo)}`} className={savePill}>
                  <IconBookmark aria-hidden className="size-4" />
                  Save my place here
                </Link>
              )}
            </div>
            {isLastStep ? (
              <div className="flex flex-wrap gap-2">
                <Link href="/tools" className={buttonVariants({ variant: "outline", size: "lg", className: "rounded-chip" })}>
                  Explore the directory
                </Link>
                <Link href="/collections" className={buttonVariants({ size: "lg", className: "rounded-chip" })}>
                  Browse collections
                  <IconArrowRight aria-hidden />
                </Link>
              </div>
            ) : (
              <Link
                href={walkthroughHref(walkthrough.slug, stepIndex + 1)}
                rel="next"
                className={buttonVariants({ size: "lg", className: "rounded-chip" })}
              >
                Next step: {steps[stepIndex + 1].title}
                <IconArrowRight aria-hidden />
              </Link>
            )}
          </div>

        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {checklists.length ? (
            <section className="bg-card flex flex-col gap-gutter rounded-xl border p-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-semibold">Step {stepIndex + 1} checklist</h2>
                <span className="bg-secondary text-secondary-foreground rounded-chip px-2 py-0.5 text-xs font-medium tabular-nums">
                  {current.done} of {current.total}
                </span>
              </div>
              <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                <div
                  className="bg-primary h-full transition-all"
                  style={{ width: `${current.total ? Math.round((current.done / current.total) * 100) : 0}%` }}
                />
              </div>
              {checklists.map((block, i) => renderBlock(block, `${step.key}-check-${i}`))}
            </section>
          ) : null}

          {tools.length ? (
            <section className="bg-card flex flex-col gap-gutter rounded-xl border p-card">
              <div>
                <h2 className="font-heading text-lg font-semibold">Tools used in this build</h2>
                <p className="text-muted-foreground text-sm">Linked to each directory entry.</p>
              </div>
              <ul className="grid grid-cols-2 gap-2">
                {tools.map((tool, i, all) => {
                  const view = toolView(tool);
                  const ToolIcon = CATEGORY_ICONS[tool.category];
                  return (
                    <li key={view.id} className={i === all.length - 1 && all.length % 2 ? "col-span-2" : undefined}>
                      <Link
                        href={view.href}
                        className="bg-muted/40 dark:bg-muted hover:border-primary flex h-full flex-col gap-1 rounded-lg border p-3 transition-colors"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground truncate text-xs">{view.eyebrow}</span>
                          <span className="bg-card text-primary flex size-7 shrink-0 items-center justify-center rounded-md border">
                            <ToolIcon aria-hidden className="size-4" />
                          </span>
                        </span>
                        <span className="font-heading truncate font-semibold">{view.title}</span>
                        {view.badges?.map((badge) => (
                          <span
                            key={badge}
                            className={cn("w-fit rounded-chip px-2 py-0.5 text-xs font-medium capitalize", pricingTone(badge))}
                          >
                            {badge}
                          </span>
                        ))}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </aside>

        {/*
          One thread for the whole build, on every step: the person with a
          question is the one stuck on step three. After the sidebar in the
          source so phones get checklist and tools first; on desktop the grid
          puts it back under the step.
        */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <CommentThread target={target} returnTo={returnTo} comments={comments} signedIn={Boolean(auth.user)} card />
        </div>
      </div>
    </main>
  );
}

/** Each pricing tier gets its own colour, so the sidebar reads at a glance. */
// Text is mixed 15% towards the foreground: the plain colour on its own tint falls under 4.5:1.
function pricingTone(tier: string): string {
  const t = tier.toLowerCase();
  if (t.includes("open")) return "bg-primary/10 text-[color-mix(in_oklab,var(--primary)_85%,var(--foreground))]";
  if (t.includes("freemium")) return "bg-success/15 text-[color-mix(in_oklab,var(--success)_85%,var(--foreground))]";
  if (t.includes("free")) return "bg-teal-500/15 text-teal-800 dark:text-teal-300";
  if (t.includes("paid")) return "bg-amber-500/15 text-amber-800 dark:text-amber-300";
  return "bg-muted text-muted-foreground";
}
