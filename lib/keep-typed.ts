import { startTransition, type FormEvent } from "react";

/**
 * onSubmit for a form that also has `action={formAction}`.
 *
 * React resets a form once its action finishes, even when the action returned
 * an error, which threw away everything typed. Sending it from here skips that
 * reset. Keep `action` on the form: it still works before the page hydrates.
 */
export function keepTyped(formAction: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };
}
