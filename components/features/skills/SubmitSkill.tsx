"use client";

import { IconCircleCheck, IconSend } from "@tabler/icons-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import {
  submitSkillAction,
  type SubmitSkillState,
} from "@/app/(site)/skills/submit/actions";
import { SkillCategoryIcon } from "@/components/features/skills/SkillCategoryIcon";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { keepTyped } from "@/lib/keep-typed";
import {
  SKILL_AGENTS,
  SKILL_CATEGORIES,
  skillAgentLabel,
  skillCategoryLabel,
  toSkillAgent,
  toSkillCategory,
  type SkillAgentId,
} from "@/lib/skill-taxonomy";
import { SKILL_LICENSES } from "@/lib/validation/skill-submission";

const CARD = "bg-card border-border min-w-0 rounded-2xl border p-card-sm md:p-card";
const FIELD = "flex min-w-0 flex-col gap-2";
const BOX =
  "border-input bg-secondary placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 w-full min-w-0 rounded-xl border px-3.5 text-base outline-none focus-visible:ring-3 md:text-sm";
const PILL = "rounded-chip px-6 max-sm:w-full";

const DEFAULT_AGENTS: SkillAgentId[] = ["claude-code", "codex", "cursor"];

const EXAMPLE = {
  name: "Tailwind Token Guard",
  description:
    "Catches arbitrary hex values and hardcoded pixel spacing so UI output stays locked to your DESIGN.md tokens.",
};

const CHECKS = [
  "Valid YAML frontmatter and declared allowed-tools",
  "No unpinned curl or npx scripts, or hidden network calls",
  "OSI-approved open-source license",
];

type Preview = {
  name: string;
  description: string;
  category: (typeof SKILL_CATEGORIES)[number]["value"];
  license: string;
  agents: SkillAgentId[];
};

function readPreview(form: HTMLFormElement): Preview {
  const data = new FormData(form);
  return {
    name: String(data.get("name")).trim(),
    description: String(data.get("description")).trim(),
    category: toSkillCategory(String(data.get("category"))) ?? SKILL_CATEGORIES[0].value,
    license: String(data.get("license")),
    agents: data.getAll("agents").flatMap((id) => toSkillAgent(String(id)) ?? []),
  };
}

/** The submit form and, beside it, the card the skill would get on /skills. */
export function SubmitSkill() {
  const [state, formAction, pending] = useActionState<SubmitSkillState, FormData>(
    submitSkillAction,
    {},
  );
  const [preview, setPreview] = useState<Preview>({
    name: "",
    description: "",
    category: SKILL_CATEGORIES[0].value,
    license: SKILL_LICENSES[0],
    agents: DEFAULT_AGENTS,
  });

  return (
    <div className="grid items-start gap-gutter lg:grid-cols-12 lg:gap-gutter-xl">
      <section aria-label="Skill submission form" className="min-w-0 lg:col-span-7">
        {state.sent ? (
          <Sent name={state.sent.name} staff={state.sent.staff} />
        ) : (
          <form
            action={formAction}
            onSubmit={keepTyped(formAction)}
            onChange={(event) => setPreview(readPreview(event.currentTarget))}
            className={`${CARD} relative flex flex-col gap-4`}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className={FIELD}>
                <Label htmlFor="skill-name">Skill name</Label>
                <Input
                  id="skill-name"
                  name="name"
                  required
                  maxLength={100}
                  placeholder="e.g. Tailwind Token Guard"
                  className="bg-secondary"
                />
              </div>
              <div className={FIELD}>
                <Label htmlFor="skill-url">Repository or SKILL.md URL</Label>
                <Input
                  id="skill-url"
                  name="url"
                  type="url"
                  required
                  maxLength={500}
                  placeholder="https://github.com/org/skill"
                  className="bg-secondary font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className={FIELD}>
                <Label htmlFor="skill-category">Category</Label>
                <select id="skill-category" name="category" className={`${BOX} h-11`}>
                  {SKILL_CATEGORIES.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={FIELD}>
                <Label htmlFor="skill-license">Open-source license</Label>
                <select id="skill-license" name="license" className={`${BOX} h-11`}>
                  {SKILL_LICENSES.map((license) => (
                    <option key={license}>{license}</option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm leading-none font-medium">Works in</legend>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:flex-wrap">
                {SKILL_AGENTS.map(({ id, label }) => (
                  <label key={id} className="inline-flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      name="agents"
                      value={id}
                      defaultChecked={DEFAULT_AGENTS.includes(id)}
                      className="accent-primary size-4 shrink-0"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className={FIELD}>
              <Label htmlFor="skill-description">One-line description</Label>
              <Input
                id="skill-description"
                name="description"
                required
                minLength={10}
                maxLength={300}
                aria-describedby="skill-description-hint"
                placeholder="What does this skill help the agent do reliably?"
                className="bg-secondary"
              />
              <p id="skill-description-hint" className="text-muted-foreground text-xs">
                Shown on the card in the Skills directory.
              </p>
            </div>

            <div className={FIELD}>
              <Label htmlFor="skill-manifest">
                SKILL.md frontmatter and allowed-tools (optional)
              </Label>
              <textarea
                id="skill-manifest"
                name="manifest"
                rows={4}
                maxLength={8000}
                spellCheck={false}
                placeholder={
                  "---\nname: tailwind-token-guard\nallowed-tools: [Read, Grep, Glob]\n---"
                }
                className={`${BOX} py-2.5 font-mono leading-relaxed md:text-xs`}
              />
            </div>

            <div className={FIELD}>
              <Label htmlFor="skill-email">Maintainer email (optional)</Label>
              <Input
                id="skill-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="bg-secondary"
              />
            </div>

            {/* Honeypot: only a bot fills it. */}
            <div className="absolute left-[-9999px]" aria-hidden="true">
              <label htmlFor="skill-company">Company</label>
              <input id="skill-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            {state.error ? (
              <p role="alert" className="text-destructive-ink text-sm">
                {state.error}
              </p>
            ) : null}

            <div className="border-border flex flex-wrap items-center gap-2 border-t pt-4">
              <button
                type="submit"
                disabled={pending}
                className={buttonVariants({ size: "lg", className: PILL })}
              >
                <IconSend aria-hidden />
                {pending ? "Sending…" : "Submit skill for review"}
              </button>
              <Link
                href="/skills"
                className={buttonVariants({ size: "lg", variant: "secondary", className: PILL })}
              >
                Cancel
              </Link>
            </div>
          </form>
        )}
      </section>

      <aside
        aria-label="Live skill card preview"
        className={`${CARD} flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <h2 className="text-muted-foreground font-medium">Live skill card preview</h2>
          <span className="text-primary font-mono text-[0.6875rem]">/skills</span>
        </div>

        <PreviewCard preview={preview} />

        <div className="border-border flex flex-col gap-2 border-t pt-4">
          <h2 className="text-xs font-medium">What we check before listing</h2>
          <ul className="text-muted-foreground flex flex-col gap-1.5 text-sm">
            {CHECKS.map((check) => (
              <li key={check} className="flex items-start gap-1.5">
                <IconCircleCheck aria-hidden className="text-success mt-0.5 size-4 shrink-0" />
                {check}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

/**
 * SkillCard's top half, with example text until something is typed. Not
 * SkillCard itself: that needs a saved tool to link, install and bookmark.
 */
function PreviewCard({ preview }: { preview: Preview }) {
  return (
    <div className="bg-secondary border-border flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-card border-border text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
            <SkillCategoryIcon category={preview.category} className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="font-heading line-clamp-2 text-base leading-snug font-semibold break-words tracking-tight">
              {preview.name || EXAMPLE.name}
            </p>
            <p className="text-muted-foreground font-mono text-[0.6875rem] leading-4">
              {preview.license} · New
            </p>
          </div>
        </div>
        <span className="bg-card border-border text-muted-foreground shrink-0 rounded-chip border px-2 py-0.5 text-[0.6875rem] leading-4 font-medium">
          {skillCategoryLabel(preview.category)}
        </span>
      </div>
      <p className="text-muted-foreground text-sm leading-relaxed text-pretty break-words">
        {preview.description || EXAMPLE.description}
      </p>
      <ul aria-label="Works in" className="flex flex-wrap gap-1">
        {preview.agents.map((agent) => (
          <li
            key={agent}
            className="bg-card text-muted-foreground rounded-md px-2 py-0.5 font-mono text-[0.6875rem] leading-4"
          >
            {skillAgentLabel(agent)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Sent({ name, staff }: { name: string; staff: boolean }) {
  return (
    <div className={`${CARD} flex flex-col gap-5`}>
      <div role="status" className="flex items-start gap-3">
        <span className="bg-success/15 text-success-ink flex size-11 shrink-0 items-center justify-center rounded-full">
          <IconCircleCheck aria-hidden className="size-6" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-heading text-xl font-semibold tracking-tight">
            Your skill is in the review queue
          </h2>
          <p className="text-muted-foreground text-sm break-words">
            Thanks for sending “{name}”. We&apos;ll check the permissions its
            SKILL.md asks for before we list it.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/skills" className={buttonVariants({ size: "lg", className: PILL })}>
          Back to Skills directory
        </Link>
        {staff ? (
          <Link
            href="/admin/submissions"
            className={buttonVariants({ size: "lg", variant: "secondary", className: PILL })}
          >
            View in admin queue
          </Link>
        ) : null}
      </div>
    </div>
  );
}
