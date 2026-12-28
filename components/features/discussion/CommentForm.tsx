"use client";

import { IconSend } from "@tabler/icons-react";
import { useActionState, useEffect, useRef, useState } from "react";

import { addCommentAction, type CommentFormState } from "@/app/(site)/discussion-actions";
import { Button } from "@/components/ui/button";
import { keepTyped } from "@/lib/keep-typed";
import type { CommentTarget } from "@/lib/queries/comments";

const MAX = 4000;

/**
 * The box you type a comment into (VIB-199).
 *
 * A client component only for the character counter and for clearing itself
 * after a successful post. The form still posts to the Server Action, so it
 * works with JavaScript off — you just lose the counter.
 *
 * Validation here is UX. `commentSchema` on the server is the control, and
 * the check constraint on `comments.body` is the backstop.
 */
export function CommentForm({
  target,
  returnTo,
  parentId,
  placeholder = "Ask a question or share what worked...",
  autoFocus,
  note,
}: {
  target: CommentTarget;
  returnTo: string;
  /** Set on a reply box. Absent means a new top-level comment. */
  parentId?: string;
  placeholder?: string;
  autoFocus?: boolean;
  /** Card layout: muted box, with this note left of the button. */
  note?: React.ReactNode;
}) {
  const [length, setLength] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<CommentFormState | null, FormData>(
    (previous, formData) => addCommentAction(previous ?? {}, formData),
    null,
  );

  // Empty the box once a comment is posted. A refused one stays put.
  useEffect(() => {
    if (state && !state.error) form.current?.reset();
  }, [state]);

  return (
    <form
      ref={form}
      action={formAction}
      onSubmit={keepTyped(formAction)}
      onReset={() => setLength(0)}
      className="grid gap-2.5"
    >
      <input type="hidden" name="target_type" value={target.targetType} />
      <input type="hidden" name="target_id" value={target.targetId} />
      <input type="hidden" name="return_to" value={returnTo} />
      {parentId ? <input type="hidden" name="parent_id" value={parentId} /> : null}

      <textarea
        name="body"
        rows={parentId ? 2 : 3}
        required
        maxLength={MAX}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(event) => setLength(event.target.value.length)}
        className={
          note === undefined
            ? "border-border bg-card focus-visible:ring-ring w-full rounded-xl border p-3.5 text-base sm:text-sm focus-visible:ring-3 focus-visible:outline-none"
            : "border-border bg-muted/50 dark:bg-muted focus-visible:ring-ring w-full rounded-lg border p-3.5 text-sm focus-visible:ring-3 focus-visible:outline-none"
        }
      />

      {state?.error ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}

      <div className={note === undefined ? "flex items-center gap-3" : "flex flex-row-reverse items-center justify-between gap-3"}>
        <Button type="submit" size="sm" disabled={pending} className={note === undefined ? "h-8 rounded-chip px-4" : "shrink-0 rounded-chip"}>
          <IconSend aria-hidden />
          {parentId ? "Reply" : "Post comment"}
        </Button>
        {/*
          Only once it is worth knowing. A counter sitting at 0 / 4000 under
          an empty box tells the reader the limit is the point of the field.
        */}
        {length > MAX * 0.8 ? (
          <span className="text-muted-foreground text-sm">
            {MAX - length} characters left
          </span>
        ) : (
          note
        )}
      </div>
    </form>
  );
}
