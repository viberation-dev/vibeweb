"use client";

import { IconUpload } from "@tabler/icons-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import {
  approveSubmissionAction,
  rejectSubmissionAction,
  requestInfoAction,
  type SubmissionActionState,
} from "@/app/(site)/admin/submissions/actions";
import { BodyEditor, type StarterTemplate } from "@/components/features/admin/BodyEditor";
import { contentFieldClass } from "@/components/features/admin/content-styles";
import type { MediaItem } from "@/components/features/admin/MediaParts";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bodyColumns } from "@/lib/content-html";
import type { Submission } from "@/lib/submissions";
import { isThinTool, MIN_TOOL_WORDS } from "@/lib/thin-tools";
import { PRICING_TIERS } from "@/lib/tool-facts";
import { cn } from "@/lib/utils";

/** Everything staff can change about a submission before it is listed. */
export function SubmissionStudio({
  submission,
  initialHtml,
  initialSlug,
  initialPricing,
  categories,
  templates,
  canManageTemplates,
  media,
}: {
  submission: Submission;
  initialHtml: string;
  initialSlug: string;
  initialPricing: string;
  categories: readonly { value: string; label: string }[];
  templates: StarterTemplate[];
  canManageTemplates: boolean;
  media: MediaItem[];
}) {
  const { kind, id, email } = submission;
  const skill = kind === "skill";
  const [html, setHtml] = useState(initialHtml);
  const [slug, setSlug] = useState(initialSlug);
  const [category, setCategory] = useState(submission.category ?? "");
  const [pricing, setPricing] = useState(initialPricing);
  const [note, setNote] = useState(submission.note ?? "");
  const [result, setResult] = useState<SubmissionActionState>({});
  const [pending, startTransition] = useTransition();

  const thin = isThinTool({ description: bodyColumns(html).body });

  function run(action: () => Promise<SubmissionActionState>) {
    setResult({});
    startTransition(async () => {
      try {
        setResult(await action());
      } catch {
        setResult({ error: "That did not go through. Check your connection, then refresh before trying again." });
      }
    });
  }

  function reject() {
    const data = new FormData();
    data.set("kind", kind);
    data.set("id", id);
    data.set("note", note);
    run(() => rejectSubmissionAction(data));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <BodyEditor
          value={html}
          onChange={setHtml}
          title={submission.name}
          label="Pitch and directory description"
          noun="description"
          templates={templates}
          templateType="tools"
          canManageTemplates={canManageTemplates}
          media={media}
        />
        {thin ? (
          <p className="text-muted-foreground text-xs">
            Under {MIN_TOOL_WORDS} words, the page is listed but hidden from Google and shows no ads.
          </p>
        ) : null}
      </div>

      {submission.manifest ? (
        <div className="bg-secondary/40 flex flex-col gap-2 rounded-xl border p-3">
          <h3 className="text-xs font-medium">Declared SKILL.md manifest</h3>
          <pre className="text-muted-foreground max-h-72 overflow-auto font-mono text-[11px] leading-relaxed break-words whitespace-pre-wrap">
            {submission.manifest}
          </pre>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="submission-slug">Directory slug</Label>
          <Input
            id="submission-slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            spellCheck={false}
            autoCapitalize="none"
            aria-describedby="submission-slug-hint"
            className="h-10 font-mono"
          />
          <span id="submission-slug-hint" className="text-muted-foreground truncate font-mono text-[11px]">
            /tools/{slug}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="submission-category">Assign category</Label>
          <select
            id="submission-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={cn(contentFieldClass, "h-10")}
          >
            <option value="">Pick one</option>
            {categories.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="submission-pricing">Pricing</Label>
          <select
            id="submission-pricing"
            value={pricing}
            onChange={(event) => setPricing(event.target.value)}
            className={cn(contentFieldClass, "h-10")}
          >
            <option value="">Not set</option>
            {PRICING_TIERS.map((tier) => (
              <option key={tier}>{tier}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="submission-note">Moderator note</Label>
        <textarea
          id="submission-note"
          rows={3}
          maxLength={2000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="What do you need to know from them?"
          aria-describedby="submission-note-hint"
          className={cn(contentFieldClass, "py-2")}
        />
        <p id="submission-note-hint" className="text-muted-foreground text-xs">
          {email
            ? `Needs info emails this to ${email}. Approve and Reject only keep it here.`
            : "They left no email address, so this is only kept here."}
        </p>
      </div>

      <p role="status" className={cn("text-sm empty:hidden", result.error ? "text-destructive-ink" : "text-success-ink")}>
        {result.error ?? result.done}
      </p>

      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        <Button
          disabled={pending}
          onClick={() => run(() => approveSubmissionAction({ kind, id }, { slug, category, pricing, html, note }))}
          className="rounded-chip px-5"
        >
          <IconUpload aria-hidden />
          {skill ? "Approve to /skills" : "Approve to /tools"}
        </Button>
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => run(() => requestInfoAction({ kind, id }, note))}
          className="rounded-chip px-4"
        >
          Needs info
        </Button>
        <Button
          variant="outline"
          disabled={pending || submission.status === "declined"}
          onClick={reject}
          className="text-destructive-ink rounded-chip px-4"
        >
          Reject
        </Button>
        <Link
          href="/admin/submissions"
          className={buttonVariants({ variant: "ghost", className: "ml-auto rounded-chip px-4" })}
        >
          Cancel
        </Link>
      </div>
    </div>
  );
}
