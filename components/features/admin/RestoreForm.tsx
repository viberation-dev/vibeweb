"use client";

import { Button } from "@/components/ui/button";

type Props = {
  id: number;
  warning?: string;
  action: (formData: FormData) => Promise<void>;
};

/** The Restore button on one history entry. */
export function RestoreForm({ id, warning, action }: Props) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (warning && !window.confirm(warning)) event.preventDefault();
      }}
      className="shrink-0"
    >
      <input type="hidden" name="id" value={id} />
      <Button
        type="submit"
        variant="outline"
        size="xs"
        className="text-primary rounded-chip px-2.5"
      >
        Restore
      </Button>
    </form>
  );
}
