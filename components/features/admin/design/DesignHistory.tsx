import { settingsCardClass } from "@/components/features/admin/settings-styles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DesignHistoryEntry } from "@/lib/queries/settings";
import { cn } from "@/lib/utils";

type Props = {
  entries: DesignHistoryEntry[];
  restoreAction: (formData: FormData) => Promise<void>;
};

const WHEN = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/**
 * The last design changes, newest first (VIB-247).
 *
 * Restore puts the colours and defaults back to how that save left them, and
 * is recorded as a change of its own, so restoring is never a way to lose
 * history.
 */
export function DesignHistory({ entries, restoreAction }: Props) {
  return (
    <section className={cn(settingsCardClass, "space-y-4")}>
      <div>
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          Design history
        </h2>
        <p className="text-muted-foreground text-sm">
          Every saved change to the design. Restore returns the site to how
          that change left it.
        </p>
      </div>

      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm">No changes yet.</p>
      ) : (
        <ol className="space-y-1.5">
          {entries.map((entry, index) => (
            <li
              key={entry.id}
              className="bg-secondary/60 flex items-center justify-between gap-4 rounded-2xl border px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium break-words">{entry.summary}</p>
                <p className="text-muted-foreground text-xs">
                  {entry.actor_name} · {WHEN.format(new Date(entry.created_at))} UTC
                </p>
              </div>
              {index === 0 ? (
                <Badge variant="outline" className="text-success">
                  Current
                </Badge>
              ) : (
                <form action={restoreAction} className="shrink-0">
                  <input type="hidden" name="id" value={entry.id} />
                  <Button
                    type="submit"
                    variant="outline"
                    size="xs"
                    className="text-primary rounded-full px-2.5"
                  >
                    Restore
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
