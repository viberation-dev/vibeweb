"use client";

import { IconDeviceFloppy, IconSearch } from "@tabler/icons-react";
import { useActionState, useState } from "react";

import type { SettingsFormState } from "@/app/(site)/admin/settings/actions";
import { SaveStatus } from "@/components/features/admin/SaveStatus";
import { SettingsShell } from "@/components/features/admin/SettingsShell";
import { settingsCardClass } from "@/components/features/admin/settings-styles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AD_SLOTS, isAdSlotOn } from "@/lib/ad-slots";
import { keepTyped } from "@/lib/keep-typed";
import type { SiteSettings } from "@/lib/queries/settings";
import { type BadgeMode } from "@/lib/tool-badges";
import { cn } from "@/lib/utils";

type SaveAction = (
  state: SettingsFormState,
  formData: FormData,
) => Promise<SettingsFormState>;

type Props = {
  settings: SiteSettings;
  saveBadges: SaveAction;
  saveAdSlots: SaveAction;
};

/** What each mode does, in the words a reader would use. */
const MODE_COPY: Record<BadgeMode, { label: string; short: string; help: string }> = {
  both: {
    label: "Both, a staff badge wins",
    short: "Both (staff wins)",
    help: "A tool with a badge set shows that one; every other tool falls back to the numbers below.",
  },
  staff: {
    label: "Staff picks only",
    short: "Staff picks",
    help: "Only the badge set on each tool in the tools editor. Nothing is badged automatically.",
  },
  derived: {
    label: "From the numbers only",
    short: "Numbers",
    help: "Ignores the per-tool badge. New comes from when a tool was added, Popular from its view count.",
  },
};

const UNIT_LABELS = { display: "Display", inArticle: "In-article" } as const;

/** The form values this area starts from, as the fields hold them. */
const valuesOf = (settings: SiteSettings) => ({
  mode: settings.tool_badge_mode,
  days: String(settings.badge_new_days),
  views: String(settings.badge_popular_views),
  slots: AD_SLOTS.filter(({ id }) => isAdSlotOn(settings.ad_slots, id)).map(({ id }) => id as string),
});

function FormResult({ state, unsaved }: { state: SettingsFormState; unsaved: boolean }) {
  if (state.error) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {state.error}
      </p>
    );
  }
  return state.saved && !unsaved ? (
    <p role="status" className="text-muted-foreground text-sm">
      Saved.
    </p>
  ) : null;
}

/** The Badges & Ad Slots area. Each card saves on its own. */
export function BadgesWorkspace({ settings, saveBadges, saveAdSlots }: Props) {
  const saved = valuesOf(settings);
  const [draft, setDraft] = useState(saved);
  const [query, setQuery] = useState("");
  const [badgeState, badgeAction, badgesPending] = useActionState(saveBadges, {});
  const [slotState, slotAction, slotsPending] = useActionState(saveAdSlots, {});

  const badgesUnsaved =
    draft.mode !== saved.mode || draft.days !== saved.days || draft.views !== saved.views;
  const slotsUnsaved = [...draft.slots].sort().join() !== [...saved.slots].sort().join();
  const unsaved = badgesUnsaved || slotsUnsaved;
  const pending = badgesPending || slotsPending;

  const copy = MODE_COPY[draft.mode as BadgeMode] ?? MODE_COPY.staff;
  const needle = query.trim().toLowerCase();
  const matches = (slot: (typeof AD_SLOTS)[number]) =>
    `${slot.label} ${UNIT_LABELS[slot.unit]}`.toLowerCase().includes(needle);

  return (
    <SettingsShell
      area="badges"
      description="Card badges and ad placements. Changes apply as soon as they are saved."
      unsaved={unsaved}
      status={<SaveStatus pending={pending} unsaved={unsaved} />}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem] @6xl:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="min-w-0 space-y-6">
          <form
            action={badgeAction}
            onSubmit={keepTyped(badgeAction)}
            className={cn(settingsCardClass, "@container space-y-5")}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-semibold tracking-tight">
                  Card badges and thresholds
                </h2>
                <p className="text-muted-foreground text-sm">
                  How Staff pick, New and Popular badges appear across the directory.
                </p>
              </div>
              <Badge variant="secondary">Live once saved</Badge>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tool_badge_mode">Where card badges come from</Label>
              <select
                id="tool_badge_mode"
                name="tool_badge_mode"
                value={draft.mode}
                aria-describedby="tool_badge_mode-hint"
                onChange={(event) => setDraft({ ...draft, mode: event.target.value })}
                className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3"
              >
                {(Object.keys(MODE_COPY) as BadgeMode[]).map((mode) => (
                  <option key={mode} value={mode}>
                    {MODE_COPY[mode].label}
                  </option>
                ))}
              </select>
              <p
                id="tool_badge_mode-hint"
                className="bg-secondary/40 text-muted-foreground rounded-xl border px-3 py-2.5 text-sm text-pretty"
              >
                <strong className="text-foreground font-semibold">{copy.label}:</strong> {copy.help}
              </p>
            </div>

            <div className="grid gap-3 @lg:grid-cols-2">
              <div className="bg-secondary/40 space-y-2 rounded-xl border p-3">
                <Label htmlFor="badge_new_days">&quot;New&quot; for how many days</Label>
                <Input
                  id="badge_new_days"
                  name="badge_new_days"
                  type="number"
                  min={1}
                  max={365}
                  value={draft.days}
                  onChange={(event) => setDraft({ ...draft, days: event.target.value })}
                  required
                />
                <p className="text-muted-foreground text-sm">Counted from when the tool was added.</p>
              </div>
              <div className="bg-secondary/40 space-y-2 rounded-xl border p-3">
                <Label htmlFor="badge_popular_views">&quot;Popular&quot; from this many views</Label>
                <Input
                  id="badge_popular_views"
                  name="badge_popular_views"
                  type="number"
                  min={1}
                  value={draft.views}
                  onChange={(event) => setDraft({ ...draft, views: event.target.value })}
                  required
                />
                <p className="text-muted-foreground text-sm">
                  Popular wins when a tool qualifies for both.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <FormResult state={badgeState} unsaved={badgesUnsaved} />
              <Button
                type="submit"
                className="rounded-chip px-5"
                disabled={!badgesUnsaved || badgesPending}
              >
                <IconDeviceFloppy aria-hidden />
                {badgesPending ? "Saving…" : "Save badges"}
              </Button>
            </div>
          </form>

          <form
            action={slotAction}
            onSubmit={keepTyped(slotAction)}
            className={cn(settingsCardClass, "@container space-y-5")}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 basis-56">
                <h2 className="font-heading text-xl font-semibold tracking-tight">Ad slots</h2>
                <p className="text-muted-foreground text-sm">
                  Ad units placed on the blog and tools pages. Untick one to hide it. Auto ads are
                  managed in AdSense, not here.
                </p>
              </div>
              <Badge variant="outline" className="tabular-nums">
                {draft.slots.length} of {AD_SLOTS.length} active
              </Badge>
            </div>

            <ul className="grid gap-2 @lg:grid-cols-2">
              {AD_SLOTS.map((slot) => (
                // Filtered out is hidden, not removed: a missing box would save as off.
                <li key={slot.id} hidden={!matches(slot)}>
                  <label className="bg-secondary/40 hover:border-primary flex h-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-colors">
                    <input
                      type="checkbox"
                      name={`ad_slot_${slot.id}`}
                      checked={draft.slots.includes(slot.id)}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          slots: event.target.checked
                            ? [...draft.slots, slot.id]
                            : draft.slots.filter((id) => id !== slot.id),
                        })
                      }
                      className="accent-primary size-4 shrink-0"
                    />
                    <span className="min-w-0 flex-1 font-medium">{slot.label}</span>
                    <Badge variant="outline">{UNIT_LABELS[slot.unit]}</Badge>
                  </label>
                </li>
              ))}
            </ul>
            {AD_SLOTS.some(matches) ? null : (
              <p role="status" className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
                No ad slot matches that filter.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3">
              <FormResult state={slotState} unsaved={slotsUnsaved} />
              <Button
                type="submit"
                className="rounded-chip px-5"
                disabled={!slotsUnsaved || slotsPending}
              >
                <IconDeviceFloppy aria-hidden />
                {slotsPending ? "Saving…" : "Save ad slots"}
              </Button>
            </div>
          </form>
        </div>

        <aside
          aria-labelledby="filter-placements"
          className={cn(settingsCardClass, "space-y-4 @4xl:sticky @4xl:top-20")}
        >
          <div>
            <h2 id="filter-placements" className="font-heading text-lg font-semibold tracking-tight">
              Filter placements
            </h2>
            <p className="text-muted-foreground text-sm">Narrow the ad slots by page or type.</p>
          </div>
          <div className="relative">
            <IconSearch
              aria-hidden
              className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Filter ad slots"
              placeholder="Try blog, tool or display"
              className="pl-9"
            />
          </div>
          <dl className="space-y-2 border-t pt-4 text-sm">
            {[
              ["Badge mode", copy.short],
              ["Thresholds", `${draft.days || "?"}d · ${draft.views || "?"} views`],
              ["Active ad slots", `${draft.slots.length} / ${AD_SLOTS.length}`],
            ].map(([term, value]) => (
              <div key={term} className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </SettingsShell>
  );
}
