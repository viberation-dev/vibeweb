import {
  IconApps,
  IconCode,
  IconPlugConnected,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";

import { EcosystemGrid } from "@/components/features/tools/EcosystemGrid";
import { toolCategoryLabel } from "@/lib/tool-categories";
import { groupByCategory, sortLinks, type ToolLink } from "@/lib/tool-links";
import { cn } from "@/lib/utils";

/**
 * The Apps & integrations tab (VIB-109 data, 2026-12 redesign layout): the
 * vendor's own apps and the editors and builders that run it side by side,
 * then the "Pairs well with" ecosystem with category filters, then what
 * links here from the other end. Empty sections are not rendered.
 */
export function ToolLinks({
  name,
  madeBy,
  outgoing,
  incoming,
}: {
  name: string;
  /** The vendor, for "Official Anthropic Apps". */
  madeBy?: string;
  outgoing: readonly ToolLink[];
  incoming: readonly ToolLink[];
}) {
  const official = sortLinks(
    outgoing.filter((link) => link.kind === "official"),
  );
  const runsIn = sortLinks(outgoing.filter((link) => link.kind === "runs_in"));
  const pairs = groupByCategory(
    outgoing.filter((link) => link.kind === "pairs_with"),
  );
  const worksWith = sortLinks(incoming);
  const total = outgoing.length + incoming.length;

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold md:text-[1.375rem] md:leading-7">
            Where {name} runs best
          </h2>
          <p className="text-muted-foreground text-[0.8125rem] md:text-sm">
            Official apps, the editors and builders that run it, and what pairs
            well with it.
          </p>
        </div>
        <span className="bg-primary/10 text-primary-ink rounded-chip px-3 py-1 text-[0.6875rem] font-medium tabular-nums">
          {total} ecosystem {total === 1 ? "integration" : "integrations"}
        </span>
      </div>

      {official.length || runsIn.length ? (
        <div className="grid grid-cols-1 gap-gutter lg:grid-cols-12">
          {official.length ? (
            <Panel
              icon={IconApps}
              title={madeBy ? `Official ${madeBy} Apps` : "Official Apps"}
              subtitle="First-party surfaces"
              count={official.length}
              noun="app"
              solid
              className={runsIn.length ? "lg:col-span-5" : "lg:col-span-12"}
            >
              <ul className="divide-border flex flex-col divide-y">
                {official.map((link) => (
                  <li key={link.tool.slug}>
                    <Link
                      href={`/tools/${link.tool.slug}`}
                      className="group flex items-center justify-between gap-2 py-2"
                    >
                      <LinkText link={link} />
                      <span className="bg-secondary text-muted-foreground shrink-0 rounded-sm px-2 py-0.5 text-[0.6875rem] leading-4 font-medium">
                        {toolCategoryLabel(link.tool.category)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          {runsIn.length ? (
            <Panel
              icon={IconCode}
              title="IDEs & App Builders"
              subtitle={`Use ${name} inside your daily tools`}
              count={runsIn.length}
              noun="tool"
              className={official.length ? "lg:col-span-7" : "lg:col-span-12"}
            >
              <ul className="grid grid-cols-2 gap-1 sm:gap-2 md:grid-cols-3">
                {runsIn.map((link) => (
                  <li key={link.tool.slug}>
                    <Tile link={link} />
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      ) : null}

      {pairs.length ? <EcosystemGrid groups={pairs} /> : null}

      {worksWith.length ? (
        <Panel
          icon={IconPlugConnected}
          title="Works with"
          subtitle={`Tools that list ${name} as something they run or pair with`}
          count={worksWith.length}
          noun="tool"
        >
          <ul className="grid grid-cols-2 gap-1 sm:gap-2 md:grid-cols-3">
            {worksWith.map((link) => (
              <li key={link.tool.slug}>
                <Tile link={link} />
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </div>
  );
}

function Panel({
  icon: Icon,
  title,
  subtitle,
  count,
  noun,
  solid,
  className,
  children,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  count: number;
  noun: string;
  /** A filled icon plate, for the lead panel. */
  solid?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "bg-card border-border flex min-w-0 flex-col gap-2 md:gap-gutter-sm rounded-2xl border p-card-sm md:p-card",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg",
              solid
                ? "bg-primary text-primary-foreground"
                : "bg-primary/10 text-primary-ink",
            )}
          >
            <Icon aria-hidden className="size-5" />
          </span>
          <div>
            <h3 className="font-heading font-semibold md:text-lg md:leading-6">{title}</h3>
            <p className="text-muted-foreground text-[0.8125rem]">{subtitle}</p>
          </div>
        </div>
        <span className="bg-secondary text-muted-foreground shrink-0 rounded-sm px-2 py-0.5 text-[0.6875rem] leading-4 font-medium tabular-nums">
          {count} {count === 1 ? noun : `${noun}s`}
        </span>
      </div>
      {children}
    </section>
  );
}

function LinkText({ link }: { link: ToolLink }) {
  return (
    <span className="min-w-0">
      <span className="group-hover:text-primary block text-xs font-medium transition-colors">
        {link.tool.name}
      </span>
      {link.note ? (
        <span className="text-muted-foreground block text-[0.8125rem] leading-[1.125rem] first-letter:uppercase">
          {link.note}
        </span>
      ) : null}
    </span>
  );
}

function Tile({ link }: { link: ToolLink }) {
  return (
    <Link
      href={`/tools/${link.tool.slug}`}
      className="group bg-secondary border-border hover:border-primary block h-full rounded-xl border p-2 transition-colors md:p-3"
    >
      <LinkText link={link} />
    </Link>
  );
}
