import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBrandGithub,
  IconCircleCheck,
  IconCircleX,
  IconDeviceLaptop,
  IconEye,
  IconFileCode,
  IconFileText,
  IconListCheck,
  IconMessages,
  IconPencil,
  IconPlugConnected,
  IconShieldQuestion,
  IconTerminal2,
  IconWorld,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { choiceClass, pillClass } from "@/components/features/resource/pill";
import { SkillBody } from "@/components/features/skills/SkillBody";
import { SkillInstall } from "@/components/features/skills/SkillInstall";
import { SkillManifest } from "@/components/features/skills/SkillManifest";
import { SkillSwitcher } from "@/components/features/skills/SkillSwitcher";
import { Fact } from "@/components/features/tools/Fact";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { buttonVariants } from "@/components/ui/button";
import { countLabel } from "@/lib/plural";
import type { Tool } from "@/lib/queries/tools";
import { auditSummary, formatCount, formatDay, type AuditStatus } from "@/lib/skill-facts";
import type { SkillPageFacts } from "@/lib/skill-live";
import {
  isFrontmatterCut,
  parseSkillFrontmatter,
  scriptFiles,
  skillAccess,
  type AccessKind,
} from "@/lib/skill-md";
import {
  agentsFor,
  isCodingAgentsOnly,
  skillAgentLabel,
  skillCategoryLabel,
  skillsHref,
} from "@/lib/skill-taxonomy";
import { cn } from "@/lib/utils";

const STATUS: Record<AuditStatus, { label: string; icon: Icon; text: string; plate: string }> = {
  pass: {
    label: "Passed",
    icon: IconCircleCheck,
    text: "text-success-ink",
    plate: "bg-success/15 text-success-ink",
  },
  warn: {
    label: "Warning",
    icon: IconAlertTriangle,
    text: "text-difficulty-intermediate",
    plate: "bg-difficulty-intermediate-bg text-difficulty-intermediate",
  },
  fail: {
    label: "Failed",
    icon: IconCircleX,
    text: "text-destructive-ink",
    plate: "bg-destructive/10 text-destructive-ink",
  },
};

const ACCESS: Record<AccessKind, { icon: Icon; level: string }> = {
  read: { icon: IconEye, level: "Reads" },
  write: { icon: IconPencil, level: "Edits" },
  run: { icon: IconTerminal2, level: "Runs code" },
  web: { icon: IconWorld, level: "Goes online" },
  other: { icon: IconPlugConnected, level: "Other" },
};

/** Script names listed before the rest fold into a count. */
const SHOWN_SCRIPTS = 3;

const card = "bg-card border-border min-w-0 rounded-2xl border";
const cardTitle = "font-heading text-lg font-semibold tracking-tight";

/**
 * A skill's page (2026-12 redesign): who made it, what it can do, the
 * SKILL.md itself, and an install card beside it.
 *
 * Everything on it is read from the skill, its repository or an independent
 * scanner. A fact nobody published drops its row; it is never filled in.
 */
export function SkillDetail({
  tool,
  facts,
  skills,
  save,
  compareHref,
  visit,
  keyInfo,
  more,
}: {
  tool: Tool;
  /** Null when the row names neither a skills.sh source nor a repository. */
  facts: SkillPageFacts | null;
  /** Every listed skill, for the switcher. */
  skills: ReadonlyArray<{ slug: string; name: string }>;
  save: ReactNode;
  compareHref: string | null;
  /** The tracked link out, with its disclosure when it is an affiliate one. */
  visit: ReactNode;
  keyInfo: ReactNode;
  /** Prompts, guides and similar skills, below the two columns. */
  more: ReactNode;
}) {
  const detail = facts?.detail ?? null;
  const skillMd = detail?.skillMd ?? null;
  const meta = skillMd ? parseSkillFrontmatter(skillMd) : null;
  // The preview can stop before the tool list, and then the page says nothing about it.
  const toolsKnown = skillMd !== null && !isFrontmatterCut(skillMd);
  const audits = facts?.audits ?? [];
  const verdict = auditSummary(audits);
  const repo = facts?.repo;
  const repoFacts = facts?.repoFacts;
  const updated = formatDay(repoFacts?.pushedAt ?? null);
  const audited = formatDay(
    audits
      .map((audit) => audit.auditedAt)
      .filter((day) => day !== null)
      .sort()
      .at(-1) ?? null,
  );
  const version = meta?.version?.replace(/^v/i, "");
  const sourceUrl = facts?.sourceUrl ?? null;
  const access = skillCapabilities(tool, detail, meta, toolsKnown);

  const agents = agentsFor(tool.skill_agents_excluded);

  const jumps = [
    facts?.source ? { href: "#install", label: "Install" } : null,
    access.length ? { href: "#permissions", label: "Permissions" } : null,
    audits.length ? { href: "#checks", label: "Security checks" } : null,
    skillMd ? { href: "#skill-md", label: "SKILL.md" } : null,
    facts ? { href: "#provenance", label: "Source" } : null,
  ].filter((jump) => jump !== null);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 md:gap-6 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/skills"
          className="text-muted-foreground hover:text-primary inline-flex items-center gap-1 text-xs font-medium"
        >
          <IconArrowLeft aria-hidden className="size-4" />
          All skills
        </Link>
        <SkillSwitcher key={tool.slug} current={tool.slug} skills={skills} />
      </div>

      {/*
        Phones get one column in reading order: the skill, install, what it can
        do, the file, then where it came from. From lg the install card and the
        source card are the sticky right column, so their wrapper only exists
        there (`contents` below it).
      */}
      <div className="grid grid-cols-1 items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr]">
        <div className="flex min-w-0 flex-col gap-4 md:gap-6">
          <header className={cn(card, "flex flex-col gap-4 p-card-sm md:p-card")}>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="flex min-w-0 items-start gap-3">
                <span className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl has-[img]:bg-white md:size-12">
                  <ToolIcon tool={tool} className="size-6" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight text-balance md:text-[2rem] md:leading-[2.375rem]">
                      {tool.name}
                    </h1>
                    {version ? (
                      <span className="bg-secondary text-muted-foreground rounded-chip px-2 py-0.5 font-mono text-[0.6875rem] leading-4 tabular-nums">
                        v{version}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground font-mono text-[0.6875rem] leading-4 tabular-nums [overflow-wrap:anywhere]">
                    {[
                      repo ? `${repo.owner}/${repo.repo}` : null,
                      repoFacts?.license,
                      facts?.installs != null ? `${formatCount(facts.installs)} installs` : null,
                      repoFacts ? `${formatCount(repoFacts.stars)} stars` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              {verdict ? (
                <a
                  href="#checks"
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 self-start rounded-chip px-3 py-1 text-xs font-medium underline-offset-4 hover:underline",
                    STATUS[verdict.status].plate,
                  )}
                >
                  {verdict.label}
                </a>
              ) : null}
            </div>

            <p className="text-muted-foreground text-sm text-pretty whitespace-pre-line md:text-base">
              {tool.description ?? tool.tagline}
            </p>

            <ul aria-label="Works in" className="flex flex-wrap items-center gap-1">
              {agents.map((agent) => (
                <li
                  key={agent}
                  className="bg-secondary text-muted-foreground rounded-md px-2 py-0.5 font-mono text-[0.6875rem] leading-4"
                >
                  {skillAgentLabel(agent)}
                </li>
              ))}
            </ul>

            <div className="border-border flex flex-wrap items-center gap-1.5 border-t pt-4">
              {save}
              {compareHref ? (
                <Link href={compareHref} className={pillClass}>
                  Compare
                </Link>
              ) : null}
              {tool.skill_category ? (
                <Link href={skillsHref({ category: tool.skill_category })} className={pillClass}>
                  More in {skillCategoryLabel(tool.skill_category)}
                </Link>
              ) : null}
              {visit}
            </div>
          </header>

          {jumps.length > 1 ? (
            <nav
              aria-label="On this page"
              className="bg-secondary border-border flex flex-wrap items-center gap-1 rounded-2xl border p-2 lg:hidden"
            >
              {jumps.map((jump) => (
                <a key={jump.href} href={jump.href} className={choiceClass(false)}>
                  {jump.label}
                </a>
              ))}
            </nav>
          ) : null}
        </div>

        <aside
          aria-label="Install and source"
          className="contents lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-6"
        >
          {facts?.source && sourceUrl ? (
            <section
              id="install"
              aria-labelledby="install-title"
              className={cn(card, "flex scroll-mt-20 flex-col gap-4 p-card-sm md:p-card")}
            >
              <div className="flex flex-col gap-1">
                <h2 id="install-title" className={cardTitle}>
                  {facts.isPack ? "Install this skill pack" : "Install this skill"}
                </h2>
                {agents.length ? (
                  <p className="text-muted-foreground text-[0.8125rem]">
                    Pick your agent to see how to add it.
                  </p>
                ) : null}
              </div>
              <SkillInstall
                key={tool.slug}
                source={facts.source}
                command={facts.command}
                agentsExcluded={tool.skill_agents_excluded}
                download={
                  facts.hasZip
                    ? { href: `/tools/${tool.slug}/download`, zip: true }
                    : { href: sourceUrl, zip: false }
                }
              />
            </section>
          ) : null}

          {facts ? (
            <section
              id="provenance"
              aria-labelledby="provenance-title"
              className={cn(card, "order-last flex scroll-mt-20 flex-col gap-3 p-card-sm md:p-card lg:order-none")}
            >
              <h2 id="provenance-title" className="font-heading text-base font-semibold">
                Where it comes from
              </h2>
              <dl>
                {repo ? (
                  <Fact
                    label="Repository"
                    value={
                      <a
                        href={`https://github.com/${repo.owner}/${repo.repo}`}
                        target="_blank"
                        rel="noopener"
                        className="[overflow-wrap:anywhere] underline-offset-4 hover:underline"
                      >
                        {repo.owner}/{repo.repo}
                      </a>
                    }
                  />
                ) : null}
                {repoFacts?.license ? <Fact label="Licence" value={repoFacts.license} /> : null}
                {updated ? (
                  <Fact label="Repository updated" value={repoFacts?.archived ? `${updated} (archived)` : updated} />
                ) : null}
                {audited ? <Fact label="Last security check" value={audited} /> : null}
                {verdict ? (
                  <Fact
                    label="Result"
                    value={<span className={STATUS[verdict.status].text}>{verdict.label}</span>}
                  />
                ) : null}
              </dl>
              <Link
                href="/learn/installing-skills-safely"
                className="bg-secondary border-border text-primary-ink hover:border-primary flex items-center justify-between gap-2 rounded-control border px-3 py-2 text-xs font-medium transition-colors"
              >
                How to install skills safely
                <IconArrowRight aria-hidden className="size-4 shrink-0" />
              </Link>
            </section>
          ) : null}
        </aside>

        <div className="flex min-w-0 flex-col gap-4 md:gap-6 lg:col-start-1">
          {access.length ? (
            <section
              id="permissions"
              aria-labelledby="permissions-title"
              className={cn(card, "flex scroll-mt-20 flex-col gap-4 p-card-sm md:p-card")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <h2 id="permissions-title" className={cardTitle}>
                    Permissions and tool access
                  </h2>
                  <p className="text-muted-foreground text-[0.8125rem] text-pretty">
                    {meta?.allowedTools?.length
                      ? "Agents that read this list, such as Claude Code, use these tools without asking you first."
                      : "What the skill's own files say it needs."}
                  </p>
                </div>
                {meta && toolsKnown ? (
                  <span className="bg-secondary text-muted-foreground shrink-0 rounded-chip px-3 py-1 font-mono text-[0.6875rem] leading-4 tabular-nums">
                    {meta.allowedTools?.length ? `${meta.allowedTools.length} listed` : "None listed"}
                  </span>
                ) : null}
              </div>
              <ul className="grid gap-2 md:grid-cols-2 md:gap-3">
                {access.map((item) => (
                  <Tile key={item.title} icon={item.icon} title={item.title} level={item.level}>
                    {item.scope}
                  </Tile>
                ))}
              </ul>
            </section>
          ) : null}

          {audits.length ? (
            <section
              id="checks"
              aria-labelledby="checks-title"
              className={cn(card, "flex scroll-mt-20 flex-col gap-4 p-card-sm md:p-card")}
            >
              <div className="flex flex-col gap-0.5">
                <h2 id="checks-title" className={cardTitle}>
                  Independent security checks
                </h2>
                <p className="text-muted-foreground text-[0.8125rem] text-pretty">
                  Run by outside scanners and published on skills.sh. These are their results, not a
                  Viberation review.
                </p>
              </div>
              <ul className="grid gap-2 md:grid-cols-2 md:gap-3">
                {audits.map((audit) => {
                  const status = STATUS[audit.status];
                  return (
                    <Tile
                      key={audit.provider}
                      icon={status.icon}
                      iconClassName={status.text}
                      title={audit.provider}
                      level={status.label}
                    >
                      {audit.summary}
                    </Tile>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {skillMd && meta ? (
            <section id="skill-md" aria-labelledby="skill-md-title" className={cn(card, "scroll-mt-20 overflow-hidden")}>
              <h2 id="skill-md-title" className="sr-only">
                SKILL.md
              </h2>
              <SkillManifest
                action={
                  <CopyButton
                    text={skillMd}
                    // The page holds a preview, so the button does not claim the whole file.
                    label={detail?.skillMdTruncated ? "Copy this part" : "Copy SKILL.md"}
                    className="bg-card hover:border-primary rounded-chip px-3 text-xs"
                  />
                }
                rendered={<SkillBody text={skillMd} />}
                raw={
                  <pre className="font-mono text-xs leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
                    {skillMd}
                  </pre>
                }
              />
              <footer className="bg-secondary border-border text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-card-sm py-3 text-xs md:px-card">
                <span>
                  {detail?.skillMdTruncated ? "This is the first part of the file." : "This is the whole file."}
                  {detail?.files.length ? ` The skill has ${countLabel(detail.files.length, "file")}.` : ""}
                </span>
                {sourceUrl ? (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener"
                    className="text-primary-ink inline-flex items-center gap-1 font-medium hover:underline"
                  >
                    <IconBrandGithub aria-hidden className="size-4" />
                    {detail?.skillMdTruncated ? "Read the rest on GitHub" : "Open on GitHub"}
                  </a>
                ) : null}
              </footer>
              {detail && detail.files.length > 1 ? (
                <details className="border-border border-t px-card-sm py-3 text-xs md:px-card">
                  <summary className="cursor-pointer font-medium">See every file</summary>
                  <ul className="mt-2 max-h-72 overflow-y-auto">
                    {detail.files.map((file) => (
                      <li key={file.path} className="flex justify-between gap-4 py-0.5">
                        <code className="min-w-0 font-mono break-all">{file.path}</code>
                        <span className="text-muted-foreground shrink-0 tabular-nums">
                          {Math.max(1, Math.round(file.size / 1024))} KB
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </section>
          ) : facts && sourceUrl ? (
            <section className={cn(card, "flex flex-col items-start gap-3 p-card-sm md:p-card")}>
              <h2 className={cardTitle}>{facts.isPack ? "A pack of several skills" : "Read the SKILL.md"}</h2>
              <p className="text-muted-foreground text-sm">
                {facts.isPack
                  ? "Each skill in this pack has its own SKILL.md. Read the ones you plan to use before you install them."
                  : facts.source
                    ? "We could not load this skill's file just now. Read it on GitHub before you install it."
                    : "This skill's file is in its GitHub repository. Read it there before you install it."}
              </p>
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener"
                className={buttonVariants({ variant: "secondary", className: "rounded-chip px-4" })}
              >
                <IconBrandGithub aria-hidden />
                {facts.isPack ? "See the skills on GitHub" : "Open on GitHub"}
              </a>
            </section>
          ) : null}

          {keyInfo}
        </div>
      </div>

      {more}
    </div>
  );
}

/** One fact with its icon, a short level chip and a line of detail. */
function Tile({
  icon: Glyph,
  iconClassName = "text-primary",
  title,
  level,
  children,
}: {
  icon: Icon;
  iconClassName?: string;
  title: string;
  level: string;
  children: ReactNode;
}) {
  return (
    <li className="bg-secondary/60 border-border flex items-start gap-2 rounded-xl border p-3">
      <Glyph aria-hidden className={cn("mt-0.5 size-4.5 shrink-0", iconClassName)} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="font-heading text-[0.9375rem] leading-snug font-semibold">{title}</h3>
          <span className="bg-card border-border text-muted-foreground rounded-chip border px-2 py-0.5 font-mono text-[0.6875rem] leading-4">
            {level}
          </span>
        </div>
        {children ? (
          <p className="text-muted-foreground text-[0.8125rem] leading-snug [overflow-wrap:anywhere]">{children}</p>
        ) : null}
      </div>
    </li>
  );
}

/** What the skill can reach, from its frontmatter, its files and the agents staff ruled out. */
function skillCapabilities(
  tool: Tool,
  detail: SkillPageFacts["detail"],
  meta: ReturnType<typeof parseSkillFrontmatter> | null,
  toolsKnown: boolean,
): { icon: Icon; title: string; level: string; scope: string }[] {
  if (!detail || !meta) return [];
  const scripts = scriptFiles(detail.files);
  const extra = scripts.length - SHOWN_SCRIPTS;

  return [
    ...(meta.allowedTools?.length
      ? skillAccess(meta.allowedTools).map((item) => ({ ...ACCESS[item.kind], title: item.title, scope: item.scope }))
      : toolsKnown
        ? [
            {
              icon: IconShieldQuestion,
              title: "No tool list",
              level: "Your settings",
              scope: "The file asks for no tools up front, so your agent's own permission settings apply.",
            },
          ]
        : []),
    // An empty file list means we could not read it, not that there are no scripts.
    ...(detail.files.length
      ? [
          scripts.length
            ? {
                icon: IconFileCode,
                title: `Includes ${countLabel(scripts.length, "script")}`,
                level: "Can be run",
                scope: scripts.slice(0, SHOWN_SCRIPTS).join(", ") + (extra > 0 ? ` and ${extra} more` : ""),
              }
            : {
                icon: IconFileText,
                title: "No script files found",
                level: "Text only",
                scope: "We found instructions and reference files. Instructions can still ask your agent to run commands.",
              },
        ]
      : []),
    isCodingAgentsOnly(tool.skill_agents_excluded)
      ? {
          icon: IconDeviceLaptop,
          title: "Needs a coding agent",
          level: "Not for chat",
          scope: "It needs a terminal or your files, which some chat apps do not have.",
        }
      : {
          icon: IconMessages,
          title: "Works in chat apps",
          level: "Upload",
          scope: "You can add it to Claude.ai and ChatGPT as well as coding agents.",
        },
    ...(meta.compatibility
      ? [{ icon: IconListCheck, title: "Requirements", level: "From the author", scope: meta.compatibility }]
      : []),
  ];
}
