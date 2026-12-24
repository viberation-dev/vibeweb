import {
  IconApps,
  IconCode,
  IconPlugConnected,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";

import { EcosystemGrid } from "@/components/features/tools/EcosystemGrid";
import { ToolIcon } from "@/components/features/tools/ToolIcon";
import { toolCategoryLabel } from "@/lib/tool-categories";
import { groupByCategory, sortLinks, type ToolLink } from "@/lib/tool-links";

/**
 * The Apps & integrations tab (VIB-109 data, 2026-12 redesign layout): the
 * vendor's own apps and the editors and builders that run it side by side,
 * then the "Pairs well with" ecosystem with category filters, then what
 * links here from the other end. Empty sections are not rendered.
 */
export function ToolLinks({
  name,
  outgoing,
  incoming,
}: {
  name: string;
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
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">
            Where {name} runs best
          </h2>
          <p className="text-muted-foreground text-sm">
            Official apps, the editors and builders that run it, and what pairs
            well with it.
          </p>
        </div>
        <span className="bg-primary/10 text-primary rounded-chip px-3 py-1 text-xs font-medium tabular-nums">
          {total} {total === 1 ? "integration" : "integrations"}
        </span>
      </div>

      {official.length || runsIn.length ? (
        <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-2">
          {official.length ? (
            <Panel
              icon={IconApps}
              title="Official apps"
              subtitle="First-party surfaces"
              count={official.length}
              noun="app"
            >
              <ul className="flex flex-col gap-2">
                {official.map((link) => (
                  <li key={link.tool.slug}>
                    <Row
                      link={link}
                      badge={toolCategoryLabel(link.tool.category)}
                    />
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          {runsIn.length ? (
            <Panel
              icon={IconCode}
              title="IDEs & app builders"
              subtitle={`Use ${name} inside your daily tools`}
              count={runsIn.length}
              noun="tool"
            >
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {runsIn.map((link) => (
                  <li key={link.tool.slug}>
                    <Row link={link} />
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
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {worksWith.map((link) => (
              <li key={link.tool.slug}>
                <Row link={link} />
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
  children,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  count: number;
  noun: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-card border-border flex flex-col gap-gutter rounded-2xl border p-card-md md:p-card">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
            <Icon aria-hidden className="size-5" />
          </span>
          <div>
            <h3 className="font-heading font-semibold">{title}</h3>
            <p className="text-muted-foreground text-xs">{subtitle}</p>
          </div>
        </div>
        <span className="bg-secondary text-muted-foreground shrink-0 rounded-sm px-2 py-0.5 text-xs font-medium tabular-nums">
          {count} {count === 1 ? noun : `${noun}s`}
        </span>
      </div>
      {children}
    </section>
  );
}

function Row({ link, badge }: { link: ToolLink; badge?: string }) {
  return (
    <Link
      href={`/tools/${link.tool.slug}`}
      className="bg-secondary border-border hover:border-primary flex h-full items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors"
    >
      <span className="bg-card text-primary flex size-8 shrink-0 items-center justify-center rounded-lg has-[img]:bg-white">
        <ToolIcon tool={link.tool} className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {link.tool.name}
        </span>
        {link.note ? (
          <span className="text-muted-foreground block truncate text-xs">
            {link.note}
          </span>
        ) : null}
      </span>
      {badge ? (
        <span className="bg-card text-muted-foreground shrink-0 rounded-sm px-2 py-0.5 text-xs">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}
