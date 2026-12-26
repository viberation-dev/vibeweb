"use client";

import { useActionState, useEffect, useRef } from "react";

import { subscribeAction, type NewsletterFormState } from "@/app/(site)/actions";
import { keepTyped } from "@/lib/keep-typed";

/**
 * The visitor footer's email capture. Rendered only when VIB-91's flag is on.
 * Drawn for the footer's dark ground, so everything is built on currentColor.
 */
export function NewsletterForm() {
  const [state, formAction, pending] = useActionState<NewsletterFormState, FormData>(
    subscribeAction,
    {},
  );

  // keepTyped skips React's own reset, so empty the form once it has been sent.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.notice) form.current?.reset();
  }, [state]);

  return (
    <form
      ref={form}
      action={formAction}
      onSubmit={keepTyped(formAction)}
      className="flex flex-col gap-2"
    >
      <label
        htmlFor="newsletter-email"
        className="text-highlight font-mono text-[0.6875rem] leading-4 uppercase"
      >
        The newsletter
      </label>
      <p className="mb-1 text-sm opacity-80">
        New guides, walkthroughs and tools, sent to your inbox.
      </p>
      <div className="focus-within:border-highlight focus-within:ring-highlight/40 flex items-center gap-1 rounded-chip border border-current/30 bg-current/10 p-1 pl-4 transition-colors focus-within:ring-3">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          className="h-9 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-current/65 sm:text-sm"
        />
        <button
          type="submit"
          disabled={pending}
          className="bg-highlight text-highlight-foreground hover:bg-highlight-hover focus-visible:outline-highlight h-9 shrink-0 cursor-pointer rounded-chip px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
        >
          {pending ? "Subscribing…" : "Subscribe"}
        </button>
      </div>

      {/*
        Honeypot. Hidden from sight and from screen readers, and skipped by
        tab order, so only a form-filling bot ever puts anything in it.
        aria-hidden + tabIndex rather than display:none, which some bots check.
      */}
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {state.error ? (
        <p role="alert" className="text-highlight text-sm font-medium">
          {state.error}
        </p>
      ) : null}
      {state.notice ? (
        <p role="status" className="text-highlight text-sm font-medium">
          {state.notice}
        </p>
      ) : null}
    </form>
  );
}
