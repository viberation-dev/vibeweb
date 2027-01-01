"use client";

import { IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";

import { chipButtonClass, contentCardClass } from "@/components/features/admin/content-styles";
import { pillTab } from "@/components/features/admin/MediaParts";
import { SubmissionBadges } from "@/components/features/admin/SubmissionBadges";
import { Input } from "@/components/ui/input";
import { submissionHref, type Submission, type SubmissionKind, type SubmissionStatus } from "@/lib/submissions";
import { cn } from "@/lib/utils";

export type SubmissionRow = Pick<
  Submission,
  "kind" | "id" | "status" | "name" | "url" | "terms" | "description" | "email"
> & { categoryLabel: string };

const STATUSES: { value: SubmissionStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "needs_info", label: "Needs info" },
  { value: "approved", label: "Approved" },
];

export function SubmissionListing({ items }: { items: SubmissionRow[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<SubmissionKind | "all">("all");
  const [status, setStatus] = useState<SubmissionStatus | "all">("all");

  const ofKind = (value: SubmissionKind) => items.filter((item) => item.kind === value).length;
  const kinds = [
    { value: "all" as const, label: `All (${items.length})` },
    { value: "tool" as const, label: `Tools (${ofKind("tool")})` },
    { value: "skill" as const, label: `Skills · SKILL.md (${ofKind("skill")})` },
  ];

  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (item) =>
      (kind === "all" || item.kind === kind) &&
      (status === "all" || item.status === status) &&
      (!q ||
        [item.name, item.url, item.categoryLabel, item.email ?? ""].some((text) => text.toLowerCase().includes(q))),
  );

  return (
    <section aria-label="Submission queue" className={cn(contentCardClass, "flex flex-col gap-3")}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
        <div role="group" aria-label="Kind of submission" className="flex flex-wrap gap-1">
          {kinds.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
              className={cn(
                pillTab(false),
                "border",
                kind === value && "bg-primary/10 text-primary-ink hover:text-primary-ink border-transparent",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Link href="/skills/submit" className="text-primary text-xs font-medium hover:underline">
          Open /skills/submit
        </Link>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="relative flex-1">
          <IconSearch
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tool or skill name, URL, submitter..."
            aria-label="Search submissions"
            className="bg-secondary h-10 rounded-chip pl-10"
          />
        </div>
        <div role="group" aria-label="Status" className="flex flex-wrap gap-1">
          {STATUSES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
              className={cn(pillTab(status === value), "border")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2">
        <span role="status" className="font-mono text-[11px] tabular-nums">
          Showing {shown.length} of {items.length} submissions
        </span>
        {shown.length ? <span className="text-xs">Select a submission to open Review Studio</span> : null}
      </div>

      {shown.length ? (
        <ul className="flex flex-col gap-2">
          {shown.map((item) => (
            <li
              key={`${item.kind}-${item.id}`}
              className="bg-secondary/40 hover:border-primary relative flex flex-col justify-between gap-3 rounded-xl border p-3 transition-colors sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {/* The link covers the whole row, so one tab stop opens it. */}
                  <Link
                    href={submissionHref(item)}
                    className="font-heading focus-visible:after:ring-ring/50 font-semibold break-words outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3"
                  >
                    {item.name}
                  </Link>
                  <SubmissionBadges kind={item.kind} status={item.status} />
                </div>
                <p className="text-muted-foreground mt-1 line-clamp-2 text-sm break-words">{item.description}</p>
                <p className="text-muted-foreground truncate font-mono text-[11px]">
                  {[item.categoryLabel, item.terms, item.url].join(" · ")}
                </p>
              </div>
              <span aria-hidden className={cn(chipButtonClass, "text-primary shrink-0 self-start sm:self-auto")}>
                {item.status === "approved" ? "View" : "Review"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {items.length ? "Nothing matches. Clear the search or pick another filter." : "Nobody has sent anything in yet."}
        </p>
      )}
    </section>
  );
}
