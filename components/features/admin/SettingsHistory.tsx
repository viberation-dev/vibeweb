import { settingsCardClass } from "@/components/features/admin/settings-styles";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { RestoreForm } from "./RestoreForm";

type Props = {
  title: string;
  description: string;
  entries: {
    id: number;
    summary: string;
    actor_name: string;
    created_at: string;
    /** Asked before this one is restored, when it needs a second thought. */
    warning?: string;
  }[];
  restoreAction: (formData: FormData) => Promise<void>;
};

const WHEN = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/**
 * The last changes to one settings area, newest first (VIB-247).
 *
 * Restore puts the settings back to how that save left them, and
 * is recorded as a change of its own, so restoring is never a way to lose
 * history.
 */
export function SettingsHistory({ title, description, entries, restoreAction }: Props) {
  return (
    <section className={cn(settingsCardClass, "space-y-4")}>
      <div>
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          {title}
        </h2>
        <p className="text-muted-foreground text-sm">
          {description}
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
                <RestoreForm id={entry.id} warning={entry.warning} action={restoreAction} />
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
