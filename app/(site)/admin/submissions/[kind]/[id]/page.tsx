import { IconAlertTriangle, IconArrowLeft, IconCircleCheck } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { chipButtonClass, contentCardClass } from "@/components/features/admin/content-styles";
import { SubmissionBadges } from "@/components/features/admin/SubmissionBadges";
import { SubmissionShell } from "@/components/features/admin/SubmissionShell";
import { SubmissionStudio } from "@/components/features/admin/SubmissionStudio";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { isSuperAdmin } from "@/lib/app-role";
import { slugifyHeading } from "@/lib/article-outline";
import { textToHtml } from "@/lib/content-html";
import { getRepoFacts } from "@/lib/integrations/github";
import { createClient } from "@/lib/integrations/supabase/server";
import { loadMediaItems } from "@/lib/media-items";
import { listContentTemplates } from "@/lib/queries/content-templates";
import { listSubmissions } from "@/lib/queries/submissions";
import { getToolById, listToolLinkTargets } from "@/lib/queries/tools";
import { githubRepoFromUrl } from "@/lib/skill-facts";
import { SKILL_AGENTS, SKILL_CATEGORIES } from "@/lib/skill-taxonomy";
import { requireStaff } from "@/lib/staff";
import { submissionCategoryLabel } from "@/lib/submission-category";
import {
  submissionChecks,
  submissionHref,
  suggestedPricing,
  SUBMISSION_KINDS,
  type Submission,
} from "@/lib/submissions";
import { timeAgo } from "@/lib/time-ago";
import { TOOL_CATEGORIES } from "@/lib/tool-categories";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Review a submission" };

const params = z.object({ kind: z.enum(SUBMISSION_KINDS), id: z.uuid() });

/** The Review Studio: one submission, edited and checked before it is listed. */
export default async function ReviewSubmissionPage({
  params: rawParams,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const parsed = params.safeParse(await rawParams);
  if (!parsed.success) notFound();
  const { kind, id } = parsed.data;
  const staff = await requireStaff(submissionHref(parsed.data));

  const client = await createClient();
  // The frame counts them all, so this one is already in the list.
  const items = await listSubmissions(client);
  const submission = items.find((item) => item.kind === kind && item.id === id);
  if (!submission) notFound();

  return (
    <SubmissionShell current={submission} items={items}>
      <section
        aria-label="Review studio"
        className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12"
      >
        <div className={cn(contentCardClass, "flex flex-col gap-4 lg:col-span-8")}>
          <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <SubmissionBadges kind={kind} status={submission.status} />
                <Badge variant="secondary">{submissionCategoryLabel(submission)}</Badge>
              </div>
              <h2 className="font-heading mt-2 text-2xl font-semibold tracking-tight break-words">
                {submission.name}
              </h2>
              <p className="text-muted-foreground font-mono text-[11px] break-all">
                Submitted {timeAgo(submission.createdAt)} · {submission.email ?? "No email given"}
              </p>
            </div>
            <Link href="/admin/submissions" className={chipButtonClass}>
              <IconArrowLeft aria-hidden />
              Back to listing
            </Link>
          </header>
          {submission.status === "approved" ? (
            <Approved submission={submission} />
          ) : (
            <Studio submission={submission} canManageTemplates={isSuperAdmin(staff.app_role)} />
          )}
        </div>
        <Details submission={submission} />
      </section>
    </SubmissionShell>
  );
}

async function Studio({
  submission,
  canManageTemplates,
}: {
  submission: Submission;
  canManageTemplates: boolean;
}) {
  const client = await createClient();
  const [templates, media] = await Promise.all([listContentTemplates(client), loadMediaItems(client)]);

  return (
    <SubmissionStudio
      key={submission.id}
      submission={submission}
      initialHtml={textToHtml(submission.description, false)}
      initialSlug={slugifyHeading(submission.name)}
      initialPricing={suggestedPricing(submission)}
      // Skills are always filed under Skills; what varies is the skill category.
      categories={
        submission.kind === "skill" ? SKILL_CATEGORIES : TOOL_CATEGORIES.filter(({ value }) => value !== "skills")
      }
      templates={templates
        .filter(({ types }) => types.includes("tools"))
        .map(({ id, name, types, body }) => ({ id, name, types, html: textToHtml(body, false) }))}
      canManageTemplates={canManageTemplates}
      media={media}
    />
  );
}

/** An approved submission is a listing now, and that is where it is edited. */
async function Approved({ submission }: { submission: Submission }) {
  const tool = submission.toolId ? await getToolById(await createClient(), submission.toolId) : null;
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm">
        {tool
          ? `Listed at /tools/${tool.slug}. Platforms, use cases and everything else are set on the listing.`
          : "This was approved, but its listing has since been deleted."}
      </p>
      <p className="text-muted-foreground text-sm break-words whitespace-pre-line">{submission.description}</p>
      {submission.note ? (
        <p className="bg-secondary/60 rounded-xl border p-3 text-sm break-words whitespace-pre-line">
          {submission.note}
        </p>
      ) : null}
      {tool ? (
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/tools/${tool.id}`} className={buttonVariants({ className: "rounded-chip px-5" })}>
            Finish the listing
          </Link>
          <Link
            href={`/tools/${tool.slug}`}
            className={buttonVariants({ variant: "outline", className: "rounded-chip px-4" })}
          >
            View page
          </Link>
        </div>
      ) : null}
    </div>
  );
}

async function Details({ submission }: { submission: Submission }) {
  const { kind, url, terms, agents, status } = submission;
  const rows = [
    { label: kind === "skill" ? "License" : "Pricing", value: terms },
    ...(agents.length
      ? [
          {
            label: "Works in",
            value: SKILL_AGENTS.filter((agent) => agents.includes(agent.id))
              .map((agent) => agent.label)
              .join(", "),
          },
        ]
      : []),
  ];

  return (
    <aside aria-label="Submission details and checks" className="lg:sticky lg:top-24 lg:col-span-4">
      <div className={cn(contentCardClass, "flex flex-col gap-4")}>
        <h3 className="font-heading text-lg font-semibold tracking-tight">Submission details</h3>
        <dl className="bg-secondary/40 flex flex-col gap-2 rounded-xl border p-3 text-sm">
          <div>
            <dt className="text-muted-foreground text-xs">Link</dt>
            <dd>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-primary break-all hover:underline"
              >
                {url}
              </a>
            </dd>
          </div>
          {rows.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
        {/* Once listed, every duplicate check would find the listing itself. */}
        {status === "approved" ? null : <Checks submission={submission} />}
      </div>
    </aside>
  );
}

async function Checks({ submission }: { submission: Submission }) {
  const repo = githubRepoFromUrl(submission.url);
  const [listed, facts] = await Promise.all([
    listToolLinkTargets(await createClient()),
    repo ? getRepoFacts(repo.owner, repo.repo) : null,
  ]);
  const checks = submissionChecks(submission, slugifyHeading(submission.name), listed, facts);

  return (
    <div>
      <h4 className="mb-2 text-xs font-medium">Pre-flight checks</h4>
      <ul className="flex flex-col gap-1.5 text-sm">
        {checks.map(({ ok, text, href }) => (
          <li key={text} className="flex items-start gap-1.5">
            {ok ? (
              <IconCircleCheck aria-label="Passed:" className="text-success mt-0.5 size-4 shrink-0" />
            ) : (
              <IconAlertTriangle aria-label="Look at this:" className="text-destructive-ink mt-0.5 size-4 shrink-0" />
            )}
            <span className="min-w-0 break-words">
              {href ? (
                <Link href={href} className="underline underline-offset-2">
                  {text}
                </Link>
              ) : (
                text
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground mt-3 text-xs">
        Open the link yourself before approving. These checks don&apos;t visit it.
      </p>
    </div>
  );
}
