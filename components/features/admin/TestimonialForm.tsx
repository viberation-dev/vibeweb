"use client";

import { IconCheck, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";

import {
  deleteTestimonialAction,
  type TestimonialFormState,
} from "@/app/(site)/admin/testimonials/actions";
import { BodyEditor } from "@/components/features/admin/BodyEditor";
import { useLeaveWarning } from "@/components/features/admin/EditorParts";
import { chipButtonClass, contentCardClass, contentFieldClass } from "@/components/features/admin/content-styles";
import { DeleteDialog } from "@/components/features/admin/DeleteDialog";
import { pillTab, type MediaItem } from "@/components/features/admin/MediaParts";
import { Initials, VisibilityBadge } from "@/components/features/admin/TestimonialListing";
import { QuoteText } from "@/components/features/resource/QuoteText";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cleanHtml, htmlToText, textToHtml } from "@/lib/content-html";
import { keepTyped } from "@/lib/keep-typed";
import type { Testimonial } from "@/lib/queries/testimonials";
import { SPEAKING_AS } from "@/lib/testimonials";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "quote", label: "Quote & Author" },
  { id: "consent", label: "Consent & Visibility" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** The [[blank]] keeps this from being published as if someone had said it. */
const SAMPLE =
  "<p>[[Their exact words]], with the part that matters most in <strong>bold</strong> or <mark>highlighted</mark>.</p>";

const NO_LEVEL = "Not tied to a level";
const hintClass = "text-muted-foreground text-sm";

export function TestimonialForm({
  testimonial,
  action,
  media,
}: {
  /** Null when creating. Its presence is what makes this an edit form. */
  testimonial: Testimonial | null;
  action: (state: TestimonialFormState, formData: FormData) => Promise<TestimonialFormState>;
  media: MediaItem[];
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [tab, setTab] = useState<TabId>("quote");
  const [html, setHtml] = useState(
    () => testimonial?.quote_html ?? textToHtml(testimonial?.quote ?? "", false),
  );
  const [name, setName] = useState(testimonial?.author_name ?? "");
  const [location, setLocation] = useState(testimonial?.location ?? "");
  const [initials, setInitials] = useState(testimonial?.initials ?? "");
  const [speakingAs, setSpeakingAs] = useState(testimonial?.speaking_as ?? "");
  const [order, setOrder] = useState(String(testimonial?.sort_order ?? 0));
  const [published, setPublished] = useState(testimonial?.published ?? false);
  const [edited, setEdited] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDelete] = useTransition();
  useLeaveWarning(edited && !pending && !deleting);

  const clean = cleanHtml(html);
  const author = name.trim() || "Author name";

  /** The browser cannot point at a field in a closed tab, so open the first one's tab. */
  function showInvalid(event: FormEvent<HTMLFormElement>) {
    const first = event.currentTarget.querySelector("input:invalid, select:invalid");
    const panel = first?.closest<HTMLElement>("[data-tab]")?.dataset.tab as TabId | undefined;
    if (panel) flushSync(() => setTab(panel));
  }

  return (
    <section
      aria-label={testimonial ? "Edit testimonial" : "New testimonial"}
      className={contentCardClass}
    >
      <header className="flex items-start justify-between gap-3 border-b pb-4">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold break-words">
            {testimonial ? `Edit ${testimonial.author_name}` : "New testimonial"}
          </h2>
          <p className={hintClass}>
            {testimonial
              ? `Updating quote #${testimonial.sort_order} · Consent ${testimonial.consent_at.slice(0, 10)}`
              : "Add a consented quote with its source and consent date."}
          </p>
        </div>
        <button
          type="button"
          disabled={!edited}
          // A reload is a full reset; the browser asks first, as for any unsaved page.
          onClick={() => window.location.reload()}
          className={cn(chipButtonClass, "bg-secondary text-muted-foreground")}
        >
          Reset
        </button>
      </header>

      <form
        action={formAction}
        onSubmit={keepTyped(formAction)}
        onInput={() => setEdited(true)}
        onInvalidCapture={showInvalid}
        className="grid items-start gap-6 pt-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      >
        <div className="flex min-w-0 flex-col gap-4">
          <div role="group" aria-label="Form sections" className="flex flex-wrap gap-1 border-b pb-3">
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={pillTab(tab === id)}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Both stay mounted: a closed tab's fields are still saved. */}
          <div data-tab="quote" hidden={tab !== "quote"} className="space-y-4">
            <BodyEditor
              value={html}
              onChange={(next) => {
                setHtml(next);
                setEdited(true);
              }}
              title={name}
              label="Quote"
              noun="quote"
              hint="Their words, not a paraphrase. The homepage adds the quote marks."
              sample={SAMPLE}
              paneClassName="min-h-[180px] max-h-[360px] overflow-y-auto"
              media={media}
            />
            <input type="hidden" name="quote_html" value={html} />

            <div className="grid items-start gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="author_name">Name</Label>
                <Input
                  id="author_name"
                  name="author_name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Maya Lin"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  name="location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Austin, TX"
                  aria-describedby="location-hint"
                />
                <p id="location-hint" className={hintClass}>
                  Optional. Leave it blank rather than guessing.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="initials">Initials</Label>
                <Input
                  id="initials"
                  name="initials"
                  maxLength={3}
                  value={initials}
                  onChange={(event) => setInitials(event.target.value)}
                  placeholder="Auto"
                  className="font-mono"
                  aria-describedby="initials-hint"
                />
                <p id="initials-hint" className={hintClass}>
                  For the avatar. Blank derives them from the name. Set it for names where that
                  guesses wrong.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="speaking_as">Speaking as</Label>
                <select
                  id="speaking_as"
                  name="speaking_as"
                  value={speakingAs}
                  onChange={(event) => setSpeakingAs(event.target.value)}
                  className={cn(contentFieldClass, "h-10")}
                >
                  <option value="">{NO_LEVEL}</option>
                  {SPEAKING_AS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div data-tab="consent" hidden={tab !== "consent"} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="source_url">Source</Label>
              <Input
                id="source_url"
                name="source_url"
                type="url"
                defaultValue={testimonial?.source_url ?? ""}
                placeholder="https://..."
                className="font-mono"
                aria-describedby="source-hint"
              />
              <p id="source-hint" className={hintClass}>
                Where they said it: a post, an email thread, a call recording. Not shown to
                visitors; it is what makes this checkable in a year.
              </p>
            </div>

            <div className="bg-secondary/60 space-y-1.5 rounded-xl border p-3">
              <Label htmlFor="consent_at">Consent given on</Label>
              <Input
                id="consent_at"
                name="consent_at"
                type="date"
                defaultValue={testimonial?.consent_at.slice(0, 10) ?? ""}
                required
                className="bg-card max-w-xs font-mono"
                aria-describedby="consent-hint"
              />
              <p id="consent-hint" className={hintClass}>
                When this person agreed to be quoted by name on the site. Required: this is a real
                person&rsquo;s words on a page that carries affiliate links, and &ldquo;did they
                agree?&rdquo; should not rest on memory.
              </p>
            </div>

            <div className="grid items-start gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sort_order">Order</Label>
                <Input
                  id="sort_order"
                  name="sort_order"
                  type="number"
                  min={0}
                  step={1}
                  value={order}
                  onChange={(event) => setOrder(event.target.value)}
                  required
                  className="font-mono"
                  aria-describedby="order-hint"
                />
                <p id="order-hint" className={hintClass}>
                  Lowest first. The homepage shows the first three published.
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Visibility</span>
                <label className="bg-secondary/60 flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm">
                  <input
                    name="published"
                    type="checkbox"
                    checked={published}
                    onChange={(event) => setPublished(event.target.checked)}
                    aria-describedby="published-hint"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  Published: publicly visible on the homepage
                </label>
                <p id="published-hint" className={hintClass}>
                  Unpublished quotes are staff-only, by RLS as well as by this flag.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24">
          <div className="bg-secondary/60 space-y-3 rounded-2xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium">Live homepage card</span>
              <VisibilityBadge published={published} />
            </div>
            <div className="bg-card space-y-3 rounded-xl border p-3">
              <div className="max-h-96 overflow-y-auto text-sm leading-relaxed text-pretty">
                {htmlToText(clean) ? (
                  <QuoteText quote="" html={clean} />
                ) : (
                  <p className="text-muted-foreground">Your formatted quote will appear here.</p>
                )}
              </div>
              <div className="flex items-center gap-2 border-t pt-3">
                <Initials name={author} initials={initials} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{author}</p>
                  <p className="text-muted-foreground truncate font-mono text-[11px]">
                    {location.trim() || speakingAs || NO_LEVEL} · #{order || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {state.error ? (
            <p role="alert" className="text-destructive-ink text-sm">
              {state.error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <Button type="submit" className="flex-1 rounded-chip px-4" disabled={pending || deleting}>
              <IconCheck aria-hidden />
              {pending ? "Saving…" : testimonial ? "Save changes" : "Add testimonial"}
            </Button>
            <Link
              href="/admin/testimonials"
              className={buttonVariants({ variant: "secondary", className: "rounded-chip px-4" })}
            >
              Cancel
            </Link>
          </div>
          {testimonial ? (
            <button
              type="button"
              disabled={pending || deleting}
              onClick={() => setConfirming(true)}
              className={cn(chipButtonClass, "text-destructive-ink hover:border-destructive self-start")}
            >
              <IconTrash aria-hidden />
              {deleting ? "Deleting…" : "Delete testimonial"}
            </button>
          ) : null}
        </div>
      </form>

      {testimonial && confirming ? (
        <DeleteDialog
          title="Delete this testimonial?"
          onDelete={() => startDelete(() => deleteTestimonialAction(testimonial.id))}
          onClose={() => setConfirming(false)}
        >
          <span className="text-foreground font-medium break-words">{testimonial.author_name}</span>
          &rsquo;s quote will be deleted for good, which is right when they have withdrawn it. To take
          it off the site for now, unpublish it instead.
        </DeleteDialog>
      ) : null}
    </section>
  );
}
