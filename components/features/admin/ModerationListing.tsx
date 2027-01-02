"use client";

import { IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { chipButtonClass, contentCardClass } from "@/components/features/admin/content-styles";
import { pillTab } from "@/components/features/admin/MediaParts";
import { moderate } from "@/components/features/admin/moderate";
import { ModerationStatusBadge } from "@/components/features/admin/ModerationShell";
import { Input } from "@/components/ui/input";
import {
  filterModeration,
  moderationHref,
  type ModerationItem,
  type ModerationKind,
  type ModerationStatus,
} from "@/lib/moderation";
import { submissionHref } from "@/lib/submissions";
import { cn } from "@/lib/utils";
import type { ModerationDecision } from "@/lib/validation/moderation";

const QUEUES = [
  { value: "all", label: "All queues" },
  { value: "submission", label: "Submissions" },
  { value: "comment", label: "Comments" },
  { value: "testimonial", label: "Testimonials" },
] as const;

export function ModerationListing({
  items,
  initialQueue,
}: {
  items: ModerationItem[];
  /** From `?queue=`, which links from other screens set. */
  initialQueue: ModerationKind | "all";
}) {
  const [queue, setQueue] = useState(initialQueue);
  const [status, setStatus] = useState<ModerationStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const visible = filterModeration(items, queue, status, query);

  function decide(input: ModerationDecision, done: string) {
    startTransition(async () => {
      const { error } = await moderate(input);
      setMessage(error ? { text: error, error: true } : { text: done, error: false });
    });
  }

  return (
    <section aria-label="Moderation queues" className={cn(contentCardClass, "flex flex-col gap-4")}>
      <div role="group" aria-label="Queue" className="flex flex-wrap gap-1 border-b pb-3">
        {QUEUES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={queue === value}
            onClick={() => setQueue(value)}
            className={pillTab(queue === value)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <IconSearch
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, author, quote, or comment..."
            aria-label="Search the moderation queues"
            className="h-9 rounded-chip pl-10"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as ModerationStatus | "all")}
          aria-label="Filter by status"
          className="border-input bg-secondary focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-chip border px-3 text-xs font-medium outline-none focus-visible:ring-3"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved / Visible</option>
          <option value="hidden">Hidden / Rejected</option>
        </select>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[11px] tabular-nums">
          Showing {visible.length} of {items.length} items
        </span>
        <span>Select any item to open in Inspector Studio</span>
      </div>

      <p
        role="status"
        className={message ? cn("text-sm", message.error && "text-destructive-ink") : "sr-only"}
      >
        {message?.text}
      </p>

      {visible.length ? (
        <ul className="flex flex-col gap-2">
          {visible.map((item) => (
            <li
              key={`${item.kind}-${item.id}`}
              className="bg-secondary/40 hover:border-primary relative flex flex-col justify-between gap-3 rounded-xl border p-3 transition-colors sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="text-primary font-mono text-[11px]">{item.kindLabel}</span>
                  <ModerationStatusBadge item={item} />
                </p>
                <Link
                  href={moderationHref(item)}
                  prefetch={false}
                  // The link covers the row; the buttons sit above it.
                  className="font-heading mt-1 block font-semibold break-words after:absolute after:inset-0 after:rounded-xl"
                >
                  {item.title}
                </Link>
                <p className="text-muted-foreground line-clamp-2 text-sm break-words">{item.body}</p>
                <p className="text-muted-foreground mt-1 truncate font-mono text-[11px]">{item.meta}</p>
              </div>
              <RowActions item={item} pending={pending} decide={decide} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {items.length ? "Nothing matches. Clear the search or pick another filter." : "Nothing here yet."}
        </p>
      )}
    </section>
  );
}

const approveClass = cn(chipButtonClass, "text-success-ink hover:border-success");
const hideClass = cn(chipButtonClass, "text-muted-foreground hover:text-destructive-ink hover:border-destructive");

function RowActions({
  item,
  pending,
  decide,
}: {
  item: ModerationItem;
  pending: boolean;
  decide: (input: ModerationDecision, done: string) => void;
}) {
  // Always set on a submission. The default only satisfies the other kinds, which ignore it.
  const { kind, submissionKind = "tool", id, title, status } = item;
  // Listed: from here on it is a tool, and /admin/tools manages it.
  if (kind === "submission" && status === "approved") return null;

  return (
    <div className="relative z-10 flex shrink-0 gap-1">
      {kind !== "submission" ? (
        <button
          type="button"
          disabled={pending || status === "approved"}
          aria-label={`Approve ${title}`}
          onClick={() => decide({ kind, id, decision: "approve" }, `Approved "${title}".`)}
          className={approveClass}
        >
          Approve
        </button>
      ) : status === "pending" ? (
        <Link href={submissionHref({ kind: submissionKind, id })} aria-label={`Approve ${title}`} className={approveClass}>
          Approve
        </Link>
      ) : (
        <button
          type="button"
          disabled={pending}
          aria-label={`Reopen ${title}`}
          onClick={() => decide({ kind, submissionKind, id, decision: "reopen" }, `"${title}" is waiting for review again.`)}
          className={chipButtonClass}
        >
          Reopen
        </button>
      )}
      <button
        type="button"
        // A draft quote is not on the site, so there is nothing to hide.
        disabled={pending || (kind === "testimonial" ? status !== "approved" : status === "hidden")}
        aria-label={`Hide ${title}`}
        onClick={() =>
          decide(
            { kind, submissionKind, id, decision: "hide" },
            kind === "testimonial"
              ? `"${title}" is off the site and back to pending.`
              : `${kind === "submission" ? "Rejected" : "Hid"} "${title}".`,
          )
        }
        className={hideClass}
      >
        Hide
      </button>
    </div>
  );
}
