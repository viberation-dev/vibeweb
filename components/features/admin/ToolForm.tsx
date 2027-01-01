"use client";

import { IconCheck } from "@tabler/icons-react";
import Link from "next/link";
import { useActionState } from "react";

import type { ToolFormState } from "@/app/(site)/admin/tools/actions";
import { Button, ButtonIcon, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Tag } from "@/lib/queries/tags";
import type { Tool } from "@/lib/queries/tools";
import { formatModelBestFor } from "@/lib/model-facts";
import { dateLabel } from "@/lib/whats-new";
import { SKILL_AGENTS, SKILL_CATEGORIES } from "@/lib/skill-taxonomy";
import { BADGE_LABELS, TOOL_BADGES } from "@/lib/tool-badges";
import { TOOL_CATEGORIES } from "@/lib/tool-categories";
import { PRICING_TIERS } from "@/lib/tool-facts";
import { TOOL_PLATFORMS } from "@/lib/tool-platforms";
import { ROLE_LEVELS } from "@/lib/role-level";
import { keepTyped } from "@/lib/keep-typed";

type Props = {
  /** Null when creating. Its presence is what makes this an edit form. */
  tool: Tool | null;
  action: (state: ToolFormState, formData: FormData) => Promise<ToolFormState>;
  /** Every use case, alphabetical. */
  useCases: Tag[];
  /** Ids of the use cases this tool already has. */
  selectedUseCases: string[];
  /** What a new tool's description opens with. */
  starter?: string | null;
  /** What a new tool's fields open with, from a submitted skill. */
  prefill?: Partial<Tool>;
  /** The submission this listing answers, marked approved on save. */
  submissionId?: string;
};

/** Native selects, same as ProfileForm: keyboard and screen-reader behaviour for free. */
const selectClass =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border px-3 py-1 text-base md:text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3";

export function ToolForm({
  tool,
  action,
  useCases,
  selectedUseCases,
  starter,
  prefill,
  submissionId,
}: Props) {
  const initial = tool ?? prefill;
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} onSubmit={keepTyped(formAction)} className="space-y-6">
      {submissionId ? <input type="hidden" name="submission_id" value={submissionId} /> : null}
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={initial?.name ?? ""} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug">Slug</Label>
        <Input id="slug" name="slug" defaultValue={initial?.slug ?? ""} required />
        <p className="text-muted-foreground text-sm">
          The URL: <code>/tools/{initial?.slug ?? "your-slug"}</code>, and the
          outbound redirect <code>/go/{initial?.slug ?? "your-slug"}</code>.
          Changing it breaks existing links.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            name="category"
            defaultValue={initial?.category ?? "tools"}
            className={selectClass}
          >
            {TOOL_CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pricing_tier">Pricing</Label>
          <select
            id="pricing_tier"
            name="pricing_tier"
            defaultValue={initial?.pricing_tier ?? ""}
            className={selectClass}
          >
            <option value="">Not set</option>
            {PRICING_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>
          <p className="text-muted-foreground text-sm">
            Drives the Free-tier filter and the fact shown on the tool page.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="best_for">Best for</Label>
        <select
          id="best_for"
          name="best_for"
          defaultValue={initial?.best_for ?? ""}
          className={selectClass}
        >
          <option value="">Not stated</option>
          {ROLE_LEVELS.map((level) => (
            <option key={level.value} value={level.value}>
              {level.label}
            </option>
          ))}
        </select>
        <p className="text-muted-foreground text-sm">
          The audience row on the tool page. Leave unstated rather than
          guessing.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Platform</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {TOOL_PLATFORMS.map((platform) => (
            <label
              key={platform.value}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                name="platform"
                value={platform.value}
                defaultChecked={
                  initial?.platform?.includes(platform.value) ?? false
                }
                className="border-input size-4 shrink-0 rounded border"
              />
              {platform.label}
            </label>
          ))}
        </div>
        <p className="text-muted-foreground text-sm">
          Where it runs. Tick nothing if you are not sure — an empty row is
          better than a wrong one.
        </p>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Use cases</legend>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {useCases.map((useCase) => (
            <label key={useCase.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="use_case"
                value={useCase.id}
                defaultChecked={selectedUseCases.includes(useCase.id)}
                className="border-input size-4 shrink-0 rounded border"
              />
              {useCase.name}
            </label>
          ))}
        </div>
        <p className="text-muted-foreground text-sm">
          What it is for. Drives the Use case filter on /tools and /skills.
        </p>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="tagline">Tagline</Label>
        <Input id="tagline" name="tagline" defaultValue={initial?.tagline ?? ""} />
        <p className="text-muted-foreground text-sm">
          One line, shown on the card.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          name="description"
          defaultValue={tool ? (tool.description ?? "") : (starter ?? "")}
          rows={10}
          className={`${selectClass} h-auto leading-relaxed`}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="outbound_url">Outbound URL</Label>
        <Input
          id="outbound_url"
          name="outbound_url"
          type="url"
          inputMode="url"
          defaultValue={initial?.outbound_url ?? ""}
          placeholder="https://example.com"
        />
        <p className="text-muted-foreground text-sm">
          Where <code>/go/[slug]</code> sends visitors. Leave blank until there
          is one.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="openrouter_family">OpenRouter family</Label>
          <Input
            id="openrouter_family"
            name="openrouter_family"
            defaultValue={initial?.openrouter_family ?? ""}
            placeholder="anthropic/claude"
            spellCheck={false}
            autoCapitalize="none"
          />
          <p className="text-muted-foreground text-sm">
            Models only. Every OpenRouter model whose ID starts with this is
            listed on the page, newest first — new releases appear by
            themselves. Blank for everything else.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="openrouter_id">Featured model</Label>
          <Input
            id="openrouter_id"
            name="openrouter_id"
            defaultValue={initial?.openrouter_id ?? ""}
            placeholder="anthropic/claude-sonnet-5"
            spellCheck={false}
            autoCapitalize="none"
          />
          <p className="text-muted-foreground text-sm">
            Optional: the model shown first, from the part after{" "}
            <code>openrouter.ai/</code> in its URL. Blank means the newest in
            the family.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="model_best_for">Model best-for lines</Label>
        <textarea
          id="model_best_for"
          name="model_best_for"
          defaultValue={formatModelBestFor(initial?.model_best_for)}
          rows={5}
          spellCheck={false}
          placeholder={
            "anthropic/claude-sonnet-5 = Daily full-stack coding and agent loops"
          }
          className={`${selectClass} h-auto font-mono leading-relaxed`}
        />
        <p className="text-muted-foreground text-sm">
          Models only. One line per model: its OpenRouter ID, an equals sign,
          then what it is best for (up to 80 characters). Shown on the model
          cards; a model without a line gets its tier&apos;s line.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="skills_sh_source">skills.sh source</Label>
        <Input
          id="skills_sh_source"
          name="skills_sh_source"
          defaultValue={initial?.skills_sh_source ?? ""}
          placeholder="anthropics/skills/frontend-design"
          spellCheck={false}
          autoCapitalize="none"
        />
        <p className="text-muted-foreground text-sm">
          Skills only. The part after <code>skills.sh/</code> in the
          skill&apos;s URL, for live installs, security audits and files. Use
          just <code>owner/repo</code> for a pack of skills. Blank for
          everything else.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="github_repo">GitHub repository</Label>
        <Input
          id="github_repo"
          name="github_repo"
          defaultValue={initial?.github_repo ?? ""}
          placeholder="cline/cline"
          spellCheck={false}
          autoCapitalize="none"
        />
        <p className="text-muted-foreground text-sm">
          Open-source tools only, as <code>owner/repo</code>, for the live star
          count on comparisons. Blank if the outbound link is already the
          repository.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="skill_category">Skill category</Label>
        <select
          id="skill_category"
          name="skill_category"
          defaultValue={initial?.skill_category ?? ""}
          className={selectClass}
        >
          <option value="">Not filed</option>
          {SKILL_CATEGORIES.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </select>
        <p className="text-muted-foreground text-sm">
          Skills only. Which tile it sits under on /skills.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Doesn&apos;t work in</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {SKILL_AGENTS.map((agent) => (
            <label key={agent.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="skill_agents_excluded"
                value={agent.id}
                defaultChecked={
                  initial?.skill_agents_excluded?.includes(agent.id) ?? false
                }
                className="border-input size-4 shrink-0 rounded border"
              />
              {agent.label}
            </label>
          ))}
        </div>
        <p className="text-muted-foreground text-sm">
          Skills only. Every skill is listed for every agent unless ticked here,
          for example one that needs a terminal will not run in ChatGPT.
        </p>
      </fieldset>

      <div className="flex items-start gap-3">
        <input
          id="is_affiliate"
          name="is_affiliate"
          type="checkbox"
          defaultChecked={initial?.is_affiliate ?? false}
          className="border-input mt-0.5 size-4 shrink-0 rounded border"
        />
        <div className="space-y-1">
          <Label htmlFor="is_affiliate">Affiliate link</Label>
          <p className="text-muted-foreground text-sm">
            Adds <code>rel=&quot;sponsored&quot;</code> and the visible
            disclosure. Only tick it when the link actually is paid.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3">
        <input
          id="editor_pick"
          name="editor_pick"
          type="checkbox"
          defaultChecked={initial?.editor_pick ?? false}
          className="border-input mt-0.5 size-4 shrink-0 rounded border"
        />
        <div className="space-y-1">
          <Label htmlFor="editor_pick">Editor&apos;s pick</Label>
          <p className="text-muted-foreground text-sm">
            Shows in the Editor&apos;s picks row at the top of its category. The
            row holds three, so keep it to the best three per category.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="badge">Card badge</Label>
        <select
          id="badge"
          name="badge"
          defaultValue={initial?.badge ?? ""}
          className={selectClass}
        >
          <option value="">None</option>
          {TOOL_BADGES.map((value) => (
            <option key={value} value={value}>
              {BADGE_LABELS[value]}
            </option>
          ))}
        </select>
        <p className="text-muted-foreground text-sm">
          Shown on the card in the directory. Whether badges come from here,
          from the view counts, or from both is set in{" "}
          <Link href="/admin/settings/badges" className="underline">
            site settings
          </Link>
          .
        </p>
      </div>

      {/* Create has nothing to announce: ticking it would stamp revised_at on a brand-new row. */}
      {tool ? (
        <>
          {/*
           * Unticked on every load, even when `revised_at` is already set: ticking
           * means "announce this edit, now", not "this row was revised before".
           */}
          <div className="flex items-start gap-3">
            <input
              id="announce_revision"
              name="announce_revision"
              type="checkbox"
              className="border-input mt-0.5 size-4 shrink-0 rounded border"
            />
            <div className="space-y-1">
              <Label htmlFor="announce_revision">Announce this change</Label>
              <p className="text-muted-foreground text-sm">
                Puts it in What&rsquo;s new, dated today. Leave unticked for a
                typo, a tag change or anything a reader would not care about.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="revision_note">What changed</Label>
            <Input
              id="revision_note"
              name="revision_note"
              defaultValue=""
              placeholder="Added Opus 5.5 pricing"
            />
            <p className="text-muted-foreground text-sm">
              Used only when Announce this change is ticked.
            </p>
          </div>

          {/*
           * Only when there is something to take back (VIB-232). Its own
           * control, not an unticked announce box: unticking means "this edit
           * is not worth announcing" and must leave an earlier announcement
           * alone, which is why the two cannot be the same checkbox.
           */}
          {tool.revised_at ? (
            <div className="flex items-start gap-3">
              <input
                id="clear_announcement"
                name="clear_announcement"
                type="checkbox"
                className="border-input mt-0.5 size-4 shrink-0 rounded border"
              />
              <div className="min-w-0 space-y-1">
                <Label htmlFor="clear_announcement">
                  Clear the announcement
                </Label>
                <p className="text-muted-foreground text-sm break-words">
                  Takes it out of What&rsquo;s new. Announced{" "}
                  {dateLabel(tool.revised_at)}: &ldquo;{tool.revision_note}
                  &rdquo;.
                </p>
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="pill" size="pill-sm" disabled={pending}>
          <ButtonIcon size="sm">
            <IconCheck />
          </ButtonIcon>
          {pending ? "Saving…" : tool ? "Save changes" : "Create tool"}
        </Button>
        <Link
          href="/admin/tools"
          className={buttonVariants({ variant: "ghost" })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
