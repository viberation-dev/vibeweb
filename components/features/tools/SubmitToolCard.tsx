"use client";

import { IconCircleCheck, IconPlus, IconX } from "@tabler/icons-react";
import { useActionState, useRef } from "react";

import {
  submitToolAction,
  type SubmitToolState,
} from "@/app/(site)/tools/actions";
import { buttonVariants } from "@/components/ui/button";
import { keepTyped } from "@/lib/keep-typed";
import { cn } from "@/lib/utils";
import {
  LISTING_CRITERIA,
  SUGGESTION_PRICING,
} from "@/lib/validation/tool-suggestion";

const field =
  "border-border bg-background focus-visible:border-primary focus-visible:ring-primary/15 w-full rounded-xl border px-3 py-2 text-sm outline-none focus-visible:ring-2";
const label = "text-muted-foreground text-xs font-medium";

const DIALOG_ID = "submit-tool-dialog";

/**
 * The grid's last cell, after the sample (2026-12 listing redesign).
 */
export function SubmitToolCard({
  categories,
  className,
}: {
  /** Category labels for the select. */
  categories: string[];
  className?: string;
}) {
  return (
    <article
      // /about links here.
      id="submit-tool"
      className={cn(
        "scroll-mt-24 bg-secondary border-border flex h-full flex-col justify-between gap-gutter rounded-2xl border border-dashed p-card sm:flex-row sm:items-center",
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h3 className="font-heading text-base font-semibold">
          Missing a tool you rely on?
        </h3>
        <p className="text-muted-foreground text-sm">
          Suggest an AI tool or open-source skill. We read every suggestion,
          and the ones we add are tagged and listed here.
        </p>
      </div>
      <SubmitToolButton
        categories={categories}
        className="bg-card border-border hover:border-primary inline-flex shrink-0 items-center justify-center gap-1 rounded-chip border px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors"
      >
        <IconPlus aria-hidden className="size-4.5" />
        Submit a tool
      </SubmitToolButton>
    </article>
  );
}

/**
 * Opens the dialog of the SubmitToolButton on the same page. For a mention in
 * running text, where a <dialog> cannot go.
 */
export function SubmitToolLink({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        const dialog = document.getElementById(DIALOG_ID);
        if (dialog instanceof HTMLDialogElement) dialog.showModal();
      }}
      className={className}
    >
      {children}
    </button>
  );
}

/**
 * A button and the "Submit a tool" dialog it opens. Native <dialog>: Escape,
 * focus and the backdrop come free. The suggestion waits on /admin/submissions.
 */
export function SubmitToolButton({
  categories,
  className,
  children,
}: {
  /** Category labels for the select. */
  categories: string[];
  className?: string;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState<SubmitToolState, FormData>(
    submitToolAction,
    {},
  );

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={className}
      >
        {children}
      </button>

      <dialog
        ref={dialog}
        id={DIALOG_ID}
        aria-labelledby="submit-tool-title"
        // Click on the backdrop closes it: the backdrop is the dialog itself.
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="bg-card text-foreground border-border m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border p-0 shadow-xl backdrop:bg-black/40"
      >
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2
                id="submit-tool-title"
                className="font-heading text-xl font-semibold"
              >
                Submit an AI tool
              </h2>
              <p className="text-muted-foreground text-sm">
                We review every suggestion. Tools we add are tagged by category
                and pricing model.
              </p>
              <p className="text-muted-foreground text-sm">{LISTING_CRITERIA}</p>
            </div>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="text-muted-foreground hover:text-foreground rounded-chip p-1"
            >
              <IconX aria-hidden className="size-5" />
            </button>
          </div>

          {state.sent ? (
            <div className="flex flex-col gap-4">
              <p
                role="status"
                className="bg-success/15 text-success-ink flex items-center gap-2 rounded-xl p-3 text-sm font-medium"
              >
                <IconCircleCheck aria-hidden className="size-5 shrink-0" />
                Thanks, {state.sent} is on its way to us for review.
              </p>
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                className={buttonVariants({
                  className: "self-end rounded-chip px-5",
                })}
              >
                Done
              </button>
            </div>
          ) : (
            <form
              action={formAction}
              onSubmit={keepTyped(formAction)}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1.5">
                <span className={label}>Tool name</span>
                <input
                  name="name"
                  required
                  maxLength={100}
                  placeholder="e.g. Cursor, PostHog AI, v0"
                  className={field}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Website or GitHub link</span>
                <input
                  name="url"
                  type="url"
                  required
                  maxLength={500}
                  placeholder="https://"
                  className={field}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className={label}>Category</span>
                  <select name="category" defaultValue="" className={field}>
                    <option value="">Not sure</option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={label}>Pricing model</span>
                  <select
                    name="pricing"
                    defaultValue={SUGGESTION_PRICING[0]}
                    className={field}
                  >
                    {SUGGESTION_PRICING.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className={label}>What does it do?</span>
                <input
                  name="description"
                  required
                  minLength={10}
                  maxLength={300}
                  placeholder="One clear sentence for AI builders"
                  className={field}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Your email (optional, for a reply)</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={field}
                />
              </label>

              {/* Honeypot, as on the feedback form: only a bot fills it. */}
              <div className="absolute left-[-9999px]" aria-hidden="true">
                <label htmlFor="submit-tool-company">Company</label>
                <input
                  id="submit-tool-company"
                  name="company"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {state.error ? (
                <p role="alert" className="text-destructive text-sm">
                  {state.error}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => dialog.current?.close()}
                  className={buttonVariants({
                    variant: "outline",
                    className: "rounded-chip px-4",
                  })}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className={buttonVariants({ className: "rounded-chip px-5" })}
                >
                  {pending ? "Sending…" : "Submit for review"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
