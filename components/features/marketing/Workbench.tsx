import { IconArrowUpRight } from "@tabler/icons-react";
import Link from "next/link";

import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { Tab, Tabs, TabsList, TabsPanel } from "@/components/ui/tabs";
import { WORKBENCH } from "@/lib/landing";
import type { Tool } from "@/lib/queries/tools";
import type { Walkthrough } from "@/lib/queries/walkthroughs";

/**
 * The hero's right column: one tab per walkthrough, each showing the tools
 * that suit it and the real first prompt, ready to copy.
 *
 * The prompt is read from the walkthrough, so it cannot drift from what step
 * 1 says. The box shows its opening; Copy takes all of it.
 */
export function Workbench({
  walkthroughs,
  tools,
}: {
  walkthroughs: Walkthrough[];
  tools: Map<string, Tool>;
}) {
  const tabs = WORKBENCH.flatMap((tab) => {
    const walkthrough = walkthroughs.find((w) => w.slug === tab.walkthrough);
    const prompt = walkthrough?.steps[0].blocks.find(
      (block) => block.kind === "prompt",
    )?.prompt;
    return walkthrough && prompt ? [{ ...tab, walkthrough, prompt }] : [];
  });
  if (!tabs.length) return null;

  return (
    <Tabs
      defaultValue={tabs[0].tab}
      className="bg-card border-border min-w-0 overflow-hidden rounded-2xl border"
    >
      <div className="bg-secondary border-border flex flex-col justify-between gap-2 border-b px-4 py-3 sm:flex-row sm:items-center">
        <div aria-hidden className="flex items-center gap-1.5">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="bg-muted-foreground/40 size-2 rounded-full sm:size-2.5"
            />
          ))}
          <span className="text-muted-foreground ml-1.5 font-mono text-[0.6875rem]">
            workbench
          </span>
        </div>
        <TabsList
          aria-label="Preview a walkthrough"
          className="bg-card border-border grid grid-cols-3 gap-0.5 rounded-chip border p-0.5"
        >
          {tabs.map(({ tab }) => (
            <Tab
              key={tab}
              value={tab}
              className="text-muted-foreground hover:text-foreground data-active:bg-primary data-active:text-primary-foreground focus-visible:ring-ring cursor-pointer rounded-chip px-3 py-1 text-[0.6875rem] leading-4 font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              {tab}
            </Tab>
          ))}
        </TabsList>
      </div>

      {tabs.map(({ tab, walkthrough, prompt, tools: picks, outcome }) => (
        <TabsPanel
          key={tab}
          value={tab}
          className="flex flex-col gap-3 p-card-sm md:gap-4 md:p-card"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-primary font-mono text-[0.6875rem] leading-4 uppercase">
                Free walkthrough
              </p>
              <h2 className="font-heading text-lg leading-snug font-semibold tracking-tight">
                {walkthrough.title}
              </h2>
            </div>
            <Link
              href={`/walkthroughs/${walkthrough.slug}`}
              className="bg-highlight text-highlight-foreground hover:bg-highlight-hover inline-flex shrink-0 items-center gap-1 rounded-chip px-3 py-1 text-xs font-medium transition-colors"
            >
              Open
              <span className="sr-only">{walkthrough.title}</span>
              <IconArrowUpRight aria-hidden className="size-3.5" />
            </Link>
          </div>

          <ul className="grid gap-1.5 sm:grid-cols-3 sm:gap-2">
            {picks.map(({ slug, role }) => {
              const tool = tools.get(slug);
              return tool ? (
                <li key={slug}>
                  <Link
                    href={`/tools/${slug}`}
                    className="bg-secondary border-border hover:border-primary flex h-full items-center gap-2 rounded-xl border px-3 py-2 transition-colors sm:flex-wrap sm:py-3"
                  >
                    <span className="text-primary flex size-5 items-center justify-center rounded-sm has-[img]:bg-white">
                      <ToolIcon tool={tool} className="size-4" />
                    </span>
                    <span className="font-heading font-semibold sm:order-last sm:w-full">
                      {tool.name}
                    </span>
                    <span className="text-muted-foreground ml-auto font-mono text-[0.6875rem]">
                      {role}
                    </span>
                  </Link>
                </li>
              ) : null;
            })}
          </ul>

          <div className="bg-foreground text-background dark:bg-background dark:text-foreground flex flex-col gap-2 rounded-xl p-3 md:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-highlight font-mono text-[0.6875rem] leading-4 uppercase">
                Step 1 prompt
              </p>
              <CopyButton
                text={prompt}
                className="dark:bg-foreground/10 dark:hover:bg-foreground/20 h-6 rounded-chip border-transparent bg-current/10 text-[0.6875rem] text-inherit hover:bg-current/20 hover:text-inherit dark:border-transparent"
              />
            </div>
            <p className="line-clamp-5 h-[6.75rem] font-mono text-[0.8125rem] leading-[1.35rem] whitespace-pre-line opacity-90">
              {prompt}
            </p>
          </div>

          <p className="border-border text-muted-foreground border-t pt-2.5 text-[0.8125rem]">
            {outcome}
          </p>
        </TabsPanel>
      ))}
    </Tabs>
  );
}
