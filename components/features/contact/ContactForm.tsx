"use client";

import { IconCircleCheck, IconSend } from "@tabler/icons-react";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  submitContactAction,
  type ContactFormState,
} from "@/app/(site)/contact/actions";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { keepTyped } from "@/lib/keep-typed";
import { LEGAL_CONTACT_EMAIL } from "@/lib/legal";
import { CONTACT_TOPICS, needsReply, topicId } from "@/lib/validation/contact";
import type { FeedbackKind } from "@/lib/validation/feedback";

const FIELD = "flex flex-col gap-2";

const OPTIONAL = (
  <span className="text-muted-foreground font-normal">(optional)</span>
);

/** A real click, so the radio's onChange runs. */
function pickTopic(id: string) {
  const radio = document.getElementById(id);
  if (radio instanceof HTMLInputElement && radio.name === "kind") radio.click();
}

/** Jumps up to the form with a topic picked. For links on the contact page. */
export function TopicLink({
  topic,
  className,
  children,
}: {
  topic: FeedbackKind;
  className?: string;
  children: ReactNode;
}) {
  const id = topicId(topic);
  // On click, not on hashchange: a second click leaves the hash as it was.
  return (
    <a href={`#${id}`} onClick={() => pickTopic(id)} className={className}>
      {children}
    </a>
  );
}

/** The contact page's form, in the homepage workbench's frame. */
export function ContactForm() {
  const [state, formAction, pending] = useActionState<ContactFormState, FormData>(
    submitContactAction,
    {},
  );

  // keepTyped skips React's own reset, so empty the form once it has been sent.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.notice) form.current?.reset();
  }, [state]);

  // Only decides whether an address is required. The radios hold the value.
  const [emailRequired, setEmailRequired] = useState(false);

  // Arriving from another page on a link like /contact#topic-correction.
  useEffect(() => pickTopic(window.location.hash.slice(1)), []);

  return (
    <div
      className="bg-card border-border relative min-w-0 overflow-hidden rounded-2xl border"
    >
      <div className="bg-secondary border-border flex items-center justify-between gap-2 border-b px-4 py-3 font-mono text-[0.6875rem] leading-4">
        <div aria-hidden className="flex items-center gap-1.5">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="bg-muted-foreground/40 size-2 rounded-full sm:size-2.5"
            />
          ))}
          <span className="text-muted-foreground ml-1.5">contact</span>
        </div>
        <h2 className="text-primary uppercase">New message</h2>
      </div>

      <form
        ref={form}
        action={formAction}
        onSubmit={keepTyped(formAction)}
        // Back to the first topic, which needs no address.
        onReset={() => setEmailRequired(false)}
        className="flex flex-col gap-4 p-card-sm md:p-card"
      >
        <fieldset className="relative">
          <legend className="mb-2 text-sm leading-none font-medium">
            What&apos;s this about?
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {CONTACT_TOPICS.map(({ value, label }, i) => (
              <label
                key={value}
                className="bg-secondary border-border text-muted-foreground hover:border-primary has-checked:bg-primary has-checked:border-primary has-checked:text-primary-foreground has-focus-visible:ring-ring/50 cursor-pointer rounded-chip border px-3 py-1.5 text-xs font-medium transition-colors has-focus-visible:ring-3"
              >
                <input
                  id={topicId(value)}
                  type="radio"
                  name="kind"
                  value={value}
                  defaultChecked={i === 0}
                  onChange={() => setEmailRequired(needsReply(value))}
                  // top-0 so a link to any topic stops in the same place, with the
                  // margin clearing the sticky header and the frame's title bar.
                  className="sr-only top-0 scroll-mt-42"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className={FIELD}>
            <Label htmlFor="contact-name">Your name {OPTIONAL}</Label>
            <Input
              id="contact-name"
              name="name"
              maxLength={100}
              autoComplete="name"
              placeholder="Maya Chen"
              className="bg-secondary"
            />
          </div>
          <div className={FIELD}>
            <Label htmlFor="contact-email">
              Email address {emailRequired ? null : OPTIONAL}
            </Label>
            <Input
              id="contact-email"
              name="email"
              type="email"
              required={emailRequired}
              autoComplete="email"
              placeholder="you@example.com"
              className="bg-secondary"
            />
          </div>
        </div>

        <div className={FIELD}>
          <Label htmlFor="contact-url">
            Tool or page link {OPTIONAL}
          </Label>
          <Input
            id="contact-url"
            name="url"
            type="url"
            maxLength={500}
            placeholder="https://"
            className="bg-secondary font-mono"
          />
        </div>

        <div className={FIELD}>
          <Label htmlFor="contact-message">Message</Label>
          <textarea
            id="contact-message"
            name="message"
            required
            minLength={10}
            maxLength={4000}
            rows={5}
            placeholder="What happened, what you expected, or what you'd like to know"
            className="border-input bg-secondary placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 w-full rounded-xl border px-3.5 py-2.5 text-base leading-relaxed outline-none focus-visible:ring-3 md:text-sm"
          />
        </div>

        {/* Honeypot: only a bot fills it. */}
        <div className="absolute left-[-9999px]" aria-hidden="true">
          <label htmlFor="contact-company">Company</label>
          <input
            id="contact-company"
            name="company"
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <div className="border-border flex flex-col-reverse items-center gap-3 sm:flex-row sm:justify-between sm:border-t sm:pt-4">
          <p className="text-muted-foreground text-xs">
            Prefer email?{" "}
            <a
              href={`mailto:${LEGAL_CONTACT_EMAIL}`}
              className="text-foreground font-semibold underline-offset-4 hover:underline"
            >
              {LEGAL_CONTACT_EMAIL}
            </a>
          </p>
          <button
            type="submit"
            disabled={pending}
            className={buttonVariants({
              size: "lg",
              className: "rounded-chip px-6 font-semibold max-sm:w-full",
            })}
          >
            {pending ? "Sending…" : "Send message"}
            <IconSend aria-hidden />
          </button>
        </div>

        {state.error ? (
          <p role="alert" className="text-destructive-ink text-sm">
            {state.error}
          </p>
        ) : null}

        {state.notice ? (
          <p
            role="status"
            className="bg-success/15 text-success-ink flex items-center gap-2 rounded-xl p-3 text-sm font-medium"
          >
            <IconCircleCheck aria-hidden className="size-5 shrink-0" />
            {state.notice}
          </p>
        ) : null}
      </form>
    </div>
  );
}
