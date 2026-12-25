import { IconArrowUpRight } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { Badge } from "@/components/ui/badge";
import type { Tool } from "@/lib/queries/tools";
import type { ResourceView } from "@/lib/resource-view";

/** One numbered step of a stack: the tool, and the job it does here. */
export function StackStepCard({
  step,
  label,
  role,
  tool,
  view,
  corner,
}: {
  step: number;
  label: string;
  role: string;
  tool: Tool;
  view: ResourceView;
  corner: ReactNode;
}) {
  return (
    <article className="bg-card border-border hover:border-primary flex h-full flex-col gap-3 rounded-2xl border p-card-sm transition-colors md:p-card">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <p className="text-primary font-mono text-xs tracking-wider uppercase">
          Step {step} · {label}
        </p>
        {corner}
      </div>

      <div className="flex items-start gap-3">
        <span className="bg-secondary border-border text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border has-[img]:bg-white">
          <ToolIcon tool={tool} className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-muted-foreground font-mono text-xs uppercase">{view.eyebrow}</p>
          <h3 className="font-heading text-lg leading-snug font-semibold tracking-tight">
            {view.title}
          </h3>
        </div>
        {view.flag ? <Badge variant="highlight">{view.flag}</Badge> : null}
      </div>

      {view.description ? (
        <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
          {view.description}
        </p>
      ) : null}

      <div className="bg-secondary border-border flex flex-col gap-1 rounded-xl border p-3">
        <h4 className="text-xs font-medium">Role in this stack</h4>
        <p className="text-muted-foreground text-[0.8125rem] leading-normal text-pretty">{role}</p>
      </div>

      <footer className="border-border mt-auto flex items-center justify-between gap-2 border-t pt-3">
        {tool.pricing_tier ? (
          <span className="bg-primary/10 text-primary-ink rounded-md px-2 py-0.5 text-xs font-medium">
            {tool.pricing_tier}
          </span>
        ) : (
          <span />
        )}
        <Link
          href={view.href}
          className="text-primary focus-visible:ring-ring inline-flex items-center gap-1 rounded-md py-1 text-xs font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
        >
          Inspect tool
          <span className="sr-only">: {view.title}</span>
          <IconArrowUpRight aria-hidden className="size-4" />
        </Link>
      </footer>
    </article>
  );
}
