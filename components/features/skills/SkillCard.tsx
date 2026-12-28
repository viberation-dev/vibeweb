import { IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";

import { BookmarkButton } from "@/components/features/bookmarks/BookmarkButton";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import type { Tool } from "@/lib/queries/tools";
import { installCommand, parseSkillSource } from "@/lib/skill-facts";
import { agentsFor, skillAgentLabel, skillCategoryLabel } from "@/lib/skill-taxonomy";

/** Agents named on a card before the rest fold into a count. */
const SHOWN_AGENTS = 3;

/** One skill on /skills: what it is, where it runs, and its install command to copy. */
export function SkillCard({
  tool,
  line,
  bookmarked,
}: {
  tool: Tool;
  /** "MIT · 176K stars"; empty when nothing is known. */
  line: string;
  bookmarked: boolean;
}) {
  const source = parseSkillSource(tool.skills_sh_source);
  const agents = agentsFor(tool.skill_agents_excluded).map(skillAgentLabel);
  const more = agents.slice(SHOWN_AGENTS);

  return (
    <article className="bg-card border-border hover:border-muted-foreground/40 focus-within:ring-ring relative flex h-full flex-col justify-between gap-gutter rounded-2xl border p-card-sm transition-colors focus-within:ring-2 md:p-card">
      <div className="flex flex-col gap-3">
        <header className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className="bg-secondary border-border text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border has-[img]:bg-white">
              <ToolIcon tool={tool} className="size-5" />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-base leading-snug font-semibold tracking-tight">
                {/* ::after covers the card, so all of it is clickable. */}
                <Link
                  href={`/tools/${tool.slug}`}
                  className="hover:text-primary line-clamp-2 outline-none after:absolute after:inset-0"
                >
                  {tool.name}
                </Link>
              </h3>
              {line ? (
                <p className="text-muted-foreground font-mono text-[0.6875rem] leading-4 tabular-nums">{line}</p>
              ) : null}
            </div>
          </div>
          {tool.skill_category ? (
            <span className="bg-secondary text-muted-foreground shrink-0 rounded-chip px-2 py-0.5 text-[0.6875rem] leading-4 font-medium">
              {skillCategoryLabel(tool.skill_category)}
            </span>
          ) : null}
        </header>

        {tool.tagline ? (
          <p className="text-muted-foreground text-sm leading-relaxed text-pretty">{tool.tagline}</p>
        ) : null}

        <ul aria-label="Works in" className="flex flex-wrap items-center gap-1">
          {agents.slice(0, SHOWN_AGENTS).map((agent) => (
            <li key={agent} className={chip}>
              {agent}
            </li>
          ))}
          {more.length ? (
            <li className={chip} title={more.join(", ")}>
              +{more.length}
              <span className="sr-only"> more: {more.join(", ")}</span>
            </li>
          ) : null}
        </ul>
      </div>

      {/* z-10 lifts the controls above the link that covers the card. */}
      <footer className="border-border flex items-center justify-between gap-2 border-t pt-3">
        <div className="relative z-10 flex items-center gap-1">
          {source ? (
            <CopyButton
              text={installCommand(source)}
              label="Copy install"
              className="bg-secondary hover:border-primary rounded-chip px-3 text-xs"
            />
          ) : null}
          <BookmarkButton
            targetType="tool"
            targetId={tool.id}
            bookmarked={bookmarked}
            returnTo="/skills"
            iconOnly
            itemName={tool.name}
          />
        </div>
        <span aria-hidden className="text-primary inline-flex shrink-0 items-center gap-1 text-xs font-medium">
          {source?.skill ? "Inspect SKILL.md" : "View details"}
          <IconArrowRight className="size-4" />
        </span>
      </footer>
    </article>
  );
}

const chip = "bg-secondary text-muted-foreground rounded-md px-2 py-0.5 font-mono text-[0.6875rem] leading-4";
