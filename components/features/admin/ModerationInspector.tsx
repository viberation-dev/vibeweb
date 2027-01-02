"use client";

import { IconAlertTriangle, IconArrowLeft, IconCircleCheck } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { contentCardClass, contentFieldClass } from "@/components/features/admin/content-styles";
import { moderate } from "@/components/features/admin/moderate";
import { ModerationStatusBadge } from "@/components/features/admin/ModerationShell";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ModerationItem } from "@/lib/moderation";
import { countLabel } from "@/lib/plural";
import { submissionHref } from "@/lib/submissions";
import { cn } from "@/lib/utils";
import type { ModerationDecision } from "@/lib/validation/moderation";

const COPY_LABELS: Record<ModerationItem["kind"], string> = {
  submission: "Submission summary",
  comment: "Comment",
  testimonial: "Testimonial quote",
};

const outlineAction = "bg-secondary/60 w-full rounded-chip";

/** One item in full, with everything staff can do to it. */
export function ModerationInspector({ item, when }: { item: ModerationItem; when: string }) {
  // Always set on a submission. The default only satisfies the other kinds, which ignore it.
  const { kind, submissionKind = "tool", id, status } = item;
  const router = useRouter();
  const [text, setText] = useState(item.body);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  function decide(input: ModerationDecision) {
    setError(null);
    startTransition(async () => {
      const result = await moderate(input);
      if (result.error) setError(result.error);
      else router.push(`/admin/moderation?queue=${kind}`);
    });
  }

  return (
    <section aria-labelledby="inspector-title" className={cn(contentCardClass, "flex flex-col gap-6")}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-primary font-mono text-[11px]">{item.kindLabel}</span>
            <ModerationStatusBadge item={item} />
          </p>
          <h2 id="inspector-title" className="font-heading mt-1 text-xl font-semibold tracking-tight break-words">
            {item.title}
          </h2>
          <p className="text-muted-foreground font-mono text-[11px] break-all">
            {when} · {item.meta}
          </p>
        </div>
        <Link
          href="/admin/moderation"
          className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-chip" })}
        >
          <IconArrowLeft aria-hidden />
          Back to listing
        </Link>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="copy" className="text-sm font-medium">
                {COPY_LABELS[kind]}
              </label>
              <span className="text-muted-foreground font-mono text-[11px]">{countLabel(words, "word")}</span>
            </div>
            <textarea
              id="copy"
              value={text}
              onChange={(event) => setText(event.target.value)}
              // Only a quote is ours to correct. The rest stays as it was sent.
              readOnly={kind !== "testimonial"}
              aria-describedby="copy-note"
              rows={6}
              className={cn(contentFieldClass, "py-2 leading-relaxed")}
            />
            <p id="copy-note" className="text-muted-foreground text-xs">
              {kind === "testimonial"
                ? "Plain text. Their words, not a paraphrase. Changing them here removes any bold or links; use the full editor to keep those."
                : kind === "comment"
                  ? "Comments stay as the reader wrote them. Hide one if it should not be on the site."
                  : "As it was sent. You can change the wording in the Review Studio when you approve it."}
            </p>
          </div>

          <dl className="bg-secondary/60 grid gap-x-4 gap-y-3 rounded-xl border p-4 text-sm sm:grid-cols-2">
            {item.facts.map(({ label, value, href }) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground text-xs">{label}</dt>
                <dd className="break-words">
                  {href ? (
                    <a
                      href={href}
                      {...(href.startsWith("http")
                        ? { target: "_blank", rel: "noopener noreferrer nofollow" }
                        : {})}
                      className="text-primary break-all hover:underline"
                    >
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </dl>

          {item.checks.length ? (
            <div>
              <h3 className="text-sm font-medium">Automated checks</h3>
              <ul className="text-muted-foreground mt-1.5 flex flex-col gap-1 text-sm">
                {item.checks.map(({ ok, text: check }) => (
                  <li key={check} className="flex items-center gap-1.5">
                    {ok ? (
                      <IconCircleCheck aria-label="Passed" className="text-success size-4 shrink-0" />
                    ) : (
                      <IconAlertTriangle aria-label="Look at this" className="text-destructive-ink size-4 shrink-0" />
                    )}
                    {check}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {item.manifest ? (
            <div>
              <h3 className="text-sm font-medium">SKILL.md they pasted</h3>
              <pre className="bg-secondary/60 mt-1.5 max-h-72 overflow-auto rounded-xl border p-3 font-mono text-xs whitespace-pre-wrap">
                {item.manifest}
              </pre>
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-24">
          <div className="bg-secondary/60 rounded-xl border p-4">
            <p className="text-muted-foreground mb-2 text-xs font-medium">Live preview</p>
            <div className="bg-card rounded-xl border p-4">
              <p className="text-sm leading-relaxed break-words whitespace-pre-line">
                {kind === "testimonial" ? <>&ldquo;{text.trim()}&rdquo;</> : text}
              </p>
              <p className="mt-3 border-t pt-3 text-sm font-semibold break-words">{item.title}</p>
            </div>
          </div>

          {error ? (
            <p role="alert" className="text-destructive-ink text-sm">
              {error}
            </p>
          ) : null}

          {kind === "submission" ? (
            status === "pending" ? (
              <>
                <Link
                  href={submissionHref({ kind: submissionKind, id })}
                  className={buttonVariants({ size: "lg", className: "w-full rounded-chip" })}
                >
                  {submissionKind === "skill" ? "Approve to /skills" : "Approve to /tools"}
                </Link>
                <Button
                  variant="outline"
                  size="lg"
                  disabled={pending}
                  onClick={() => decide({ kind, submissionKind, id, decision: "hide" })}
                  className={cn(outlineAction, "text-destructive-ink")}
                >
                  Reject
                </Button>
              </>
            ) : status === "hidden" ? (
              <Button
                size="lg"
                disabled={pending}
                onClick={() => decide({ kind, submissionKind, id, decision: "reopen" })}
                className="w-full rounded-chip"
              >
                Reopen for review
              </Button>
            ) : (
              <Link
                href="/admin/tools"
                className={buttonVariants({ variant: "outline", size: "lg", className: outlineAction })}
              >
                Manage in Tools
              </Link>
            )
          ) : kind === "comment" ? (
            <Button
              size="lg"
              variant={status === "hidden" ? "default" : "outline"}
              disabled={pending}
              onClick={() => decide({ kind, id, decision: status === "hidden" ? "approve" : "hide" })}
              className={status === "hidden" ? "w-full rounded-chip" : cn(outlineAction, "text-destructive-ink")}
            >
              {status === "hidden" ? "Make visible again" : "Hide comment"}
            </Button>
          ) : (
            <>
              {status === "approved" ? null : (
                <Button
                  size="lg"
                  disabled={pending}
                  onClick={() => {
                    // Only when corrected: this page may be older than the saved quote.
                    const quote = text === item.body ? undefined : text;
                    decide({ kind, id, decision: "approve", quote });
                  }}
                  className="w-full rounded-chip"
                >
                  Approve quote
                </Button>
              )}
              <Button
                variant={status === "approved" ? "default" : "outline"}
                size="lg"
                disabled={pending || text === item.body}
                onClick={() => decide({ kind, id, decision: "save", quote: text })}
                className={status === "approved" ? "w-full rounded-chip" : outlineAction}
              >
                Save edited quote
              </Button>
              {status === "approved" ? (
                <Button
                  variant="outline"
                  size="lg"
                  disabled={pending}
                  onClick={() => decide({ kind, id, decision: "hide" })}
                  className={cn(outlineAction, "text-destructive-ink")}
                >
                  Hide
                </Button>
              ) : null}
              <Link
                href={`/admin/testimonials/${id}`}
                className="text-primary text-center text-sm font-medium hover:underline"
              >
                Edit name, order and consent
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
