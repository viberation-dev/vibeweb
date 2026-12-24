import { IconAlertTriangle, IconBulb, IconExternalLink, IconInfoCircle } from "@tabler/icons-react";
import Link from "next/link";

import { AuditBlock } from "@/components/features/resource/AuditBlock";
import { CardsBlock, ListBlock } from "@/components/features/resource/CardsBlock";
import { CodeChoicesBlock } from "@/components/features/resource/CodeChoicesBlock";
import { FigureBlock } from "@/components/features/resource/FigureBlock";
import { InlineCode } from "@/components/features/resource/InlineCode";
import { VideoBlock } from "@/components/features/resource/VideoBlock";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { PromptBlock } from "@/components/features/walkthroughs/PromptBlock";
import { TabsBlock } from "@/components/features/walkthroughs/TabsBlock";
import { buttonVariants } from "@/components/ui/button";
import { cliConfigTabs } from "@/lib/coding-clis";
import { mcpConnectTabs, mcpInstallTabs } from "@/lib/mcp-clients";
import { skillInstallTabs } from "@/lib/skill-taxonomy";
import { cn } from "@/lib/utils";
import type {
  NestedBlock,
  SharedBlock,
  TabsBlock as TabsBlockData,
} from "@/lib/validation/blocks";

const CALLOUTS = {
  info: { label: "Note", icon: IconInfoCircle, box: "border-primary/30 bg-primary/5", tone: "text-primary" },
  tip: { label: "Tip", icon: IconBulb, box: "bg-muted/50 dark:bg-muted", tone: "text-primary" },
  warning: {
    label: "Careful",
    icon: IconAlertTriangle,
    box: "border-destructive/30 bg-destructive/5 dark:bg-destructive/10",
    tone: "text-[color-mix(in_oklab,var(--destructive)_85%,var(--foreground))]",
  },
} as const;

/**
 * Renders one authored block that needs no surrounding context (VIB-192).
 *
 * Every kind except `checklist`, which needs a walkthrough slug and step to
 * save a tick against and stays in WalkthroughBlocks.tsx. Guides render
 * entirely through here.
 *
 * Imports CopyButton, PromptBlock and TabsBlock from features/walkthroughs/
 * rather than moving them: features/skills/ and features/tools/ already
 * import CopyButton from there, so this matches the existing arrangement
 * instead of churning five files.
 */
export function BlockView({
  block,
  headingId,
}: {
  block: SharedBlock | NestedBlock;
  /**
   * The anchor for a `heading` block, from lib/article-outline (VIB-198).
   *
   * Passed in rather than derived here: two sections can share a title, and
   * only the walk over the whole document knows which one this is. Deriving
   * it locally would point both rail links at the first heading.
   */
  headingId?: string;
}) {
  switch (block.kind) {
    case "text":
      return (
        <p className="whitespace-pre-line">
          <InlineCode text={block.body} />
        </p>
      );

    case "heading": {
      const Tag = block.level === 3 ? "h3" : "h2";
      return (
        <Tag
          id={headingId}
          className={cn(
            "font-heading scroll-mt-24 font-semibold tracking-tight",
            block.level === 3 ? "text-base leading-[22px]" : "text-[22px] leading-7",
          )}
        >
          {block.eyebrow ? (
            <span className="text-primary mb-1 block font-mono text-[11px] leading-4 font-normal tracking-normal">
              {block.eyebrow}
            </span>
          ) : null}
          <InlineCode text={block.title} plain />
          {block.description ? (
            <span className="text-muted-foreground reading-type mt-1 block font-sans font-normal tracking-normal">
              <InlineCode text={block.description} />
            </span>
          ) : null}
        </Tag>
      );
    }

    case "callout": {
      const { label, icon: Icon, box, tone } = CALLOUTS[block.tone];
      // The first paragraph is the point; the rest is detail, a step quieter.
      const [point, ...detail] = block.body.split(/\n{2,}/);
      return (
        <aside className={cn("flex flex-col gap-1 rounded-xl border p-card-sm", box)}>
          <p className={cn("flex items-center gap-1 text-[11px] leading-4 font-medium tracking-wide uppercase", tone)}>
            <Icon aria-hidden className="size-4" />
            {label}
          </p>
          <p className="reading-type text-pretty whitespace-pre-line">
            <InlineCode text={point} />
          </p>
          {detail.map((paragraph, i) => (
            <p key={i} className="article-small text-muted-foreground text-pretty whitespace-pre-line">
              <InlineCode text={paragraph} />
            </p>
          ))}
        </aside>
      );
    }

    case "prompt":
      return (
        <PromptBlock
          label={block.label}
          prompt={block.prompt}
          prompts={block.prompts}
          placeholders={block.placeholders}
          followUp={block.followUp}
        />
      );

    case "code":
      return (
        <div className="bg-card overflow-hidden rounded-xl border">
          <div className="bg-muted/50 dark:bg-muted flex items-center justify-between gap-2 border-b px-3 py-2">
            <p className="text-muted-foreground min-w-0 font-mono text-[11px] leading-4">
              {block.title ? `${block.language} · ${block.title}` : block.language}
            </p>
            <CopyButton text={block.code} className="h-6 rounded-chip px-3 text-[11px]" />
          </div>
          <pre className="article-code overflow-x-auto p-3">
            <code>{block.code}</code>
          </pre>
          {block.expected ? (
            <div className="bg-muted/30 border-t px-3 py-2">
              <p className="text-muted-foreground font-mono text-[11px] leading-4 uppercase">What you should see</p>
              <pre className="article-code whitespace-pre-wrap">
                <code>{block.expected}</code>
              </pre>
            </div>
          ) : null}
        </div>
      );

    case "code_choices":
      return <CodeChoicesBlock {...block} />;

    case "cards":
      return <CardsBlock {...block} />;

    case "list":
      return <ListBlock {...block} />;

    case "figure":
      return <FigureBlock block={block} />;

    case "video":
      return <VideoBlock {...block} />;

    case "audit":
      return <AuditBlock {...block} />;

    case "links":
      return (
        <ul className="flex flex-wrap gap-2">
          {block.links.map((link) => (
            <li key={link.href} className="max-w-full">
              {link.href.startsWith("/") ? (
                <Link
                  href={link.href}
                  className={buttonVariants({ variant: "outline", size: "sm", className: "h-auto max-w-full py-1.5 whitespace-normal" })}
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  {link.label}
                  <IconExternalLink aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      );

    case "tabs":
      return <Tabs block={block} />;

    /*
     * Generated install tabs (VIB-217). Expanded here rather than in the
     * schema so the facts come from MCP_CLIENTS at render time: a vendor
     * moving a config path is one edit there, with no migration to rewrite
     * the guides that mention it.
     */
    case "mcp_install":
      return (
        <Tabs
          block={mcpInstallTabs({
            server: block.server,
            command: block.command,
            label: block.label,
            clients: block.clients,
          })}
        />
      );

    /* Per-agent skill install, from SKILL_AGENTS (VIB-225). */
    case "skill_install":
      return (
        <Tabs
          block={skillInstallTabs({
            owner: block.owner,
            repo: block.repo,
            skill: block.skill,
            label: block.label,
            agents: block.agents,
          })}
        />
      );

    /* Where each CLI keeps its config, from CODING_CLIS (VIB-221). */
    case "cli_config":
      return <Tabs block={cliConfigTabs({ label: block.label, clis: block.clis })} />;

    /* The same, for a server you connect to by URL rather than run (VIB-218). */
    case "mcp_connect":
      return (
        <Tabs
          block={mcpConnectTabs({
            server: block.server,
            url: block.url,
            label: block.label,
            clients: block.clients,
          })}
        />
      );
  }
}

function Tabs({ block }: { block: TabsBlockData }) {
  return (
    <TabsBlock
      label={block.label}
      detect={block.detect}
      tabs={block.tabs.map((tab) => ({
        key: tab.key,
        title: tab.title,
        content: tab.blocks.map((inner, i) => <BlockView key={i} block={inner} />),
      }))}
    />
  );
}
