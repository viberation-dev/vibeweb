"use client";

import { useActionState } from "react";

import type { SettingsFormState } from "@/app/(site)/admin/settings/actions";
import { settingsCardClass } from "@/components/features/admin/settings-styles";
import { Button } from "@/components/ui/button";
import { AD_SLOTS, parseAdSlots } from "@/lib/ad-slots";
import { keepTyped } from "@/lib/keep-typed";
import { cn } from "@/lib/utils";

type Props = {
  adSlots: unknown;
  action: (
    state: SettingsFormState,
    formData: FormData,
  ) => Promise<SettingsFormState>;
};

/** On/off switch per hand-placed AdSense unit. Super admins only. */
export function AdSlotsForm({ adSlots, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const stored = parseAdSlots(adSlots);

  return (
    <form
      action={formAction}
      onSubmit={keepTyped(formAction)}
      className={cn(settingsCardClass, "space-y-4")}
    >
      <div>
        <h2 className="font-heading text-xl font-semibold tracking-tight">Ad slots</h2>
        <p className="text-muted-foreground text-sm">
          Ad units placed on the blog and tools pages. Untick one to hide it.
          Auto ads are managed in AdSense, not here.
        </p>
      </div>

      <ul className="space-y-2">
        {AD_SLOTS.map((slot) => (
          <li key={slot.id}>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                name={`ad_slot_${slot.id}`}
                defaultChecked={stored[slot.id] !== false}
                className="size-4"
              />
              {slot.label}
              <span className="text-muted-foreground text-xs">
                {slot.unit === "inArticle" ? "In-article" : "Display"}
              </span>
            </label>
          </li>
        ))}
      </ul>

      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}
      {state.saved && !state.error ? (
        <p role="status" className="text-muted-foreground text-sm">
          Saved.
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save ad slots"}
      </Button>
    </form>
  );
}
