import type { ReactNode } from "react";

import { BlockView } from "@/components/features/resource/BlockView";
import { FigureBlock } from "@/components/features/resource/FigureBlock";
import { FigureZoom } from "@/components/features/resource/FigureZoom";
import { InlineCode } from "@/components/features/resource/InlineCode";
import { timecode, type ArticleSection } from "@/lib/article-layout";
import { cn } from "@/lib/utils";
import type { GuideBlock } from "@/lib/validation/guide";

/** Prose keeps a readable line; everything else takes the full column. */
const PROSE = new Set<GuideBlock["kind"]>(["text", "heading", "list", "callout", "code", "code_choices", "links"]);

/**
 * A structured guide's body, one `<section>` per level-2 heading.
 *
 * The heading's id sits on the heading itself, where the "On this page" list
 * watches for it.
 */
export function ArticleBody({
  sections,
  ids,
}: {
  sections: ArticleSection[];
  /** Anchors for the level-3 headings inside a section. */
  ids: Map<GuideBlock, string>;
}) {
  return sections.map((section, s) => {
    const { heading, blocks } = section;
    const media = heading ? blocks[0] : undefined;
    return (
      <section key={section.id ?? s} className="flex flex-col gap-3">
        {heading ? <SectionHeading section={section} /> : null}
        {blocks.map((block, i) => (
          <div key={i} className={cn("min-w-0", PROSE.has(block.kind) && "max-w-prose", i > 0 && block.kind === "heading" && "mt-3")}>
            {block.kind === "text" ? (
              <Prose body={block.body} lead={!heading} />
            ) : block.kind === "figure" ? (
              <FigureBlock block={block} priority={s === 0 && i === 0} showZoom={block !== media} />
            ) : (
              <BlockView block={block} headingId={ids.get(block)} />
            )}
          </div>
        ))}
      </section>
    );
  });
}

/**
 * The opening paragraphs are a size up, and the very first is full-strength;
 * the rest of the piece reads quieter than its headings.
 */
export function Prose({
  body,
  lead,
  continued = false,
}: {
  body: string;
  lead: boolean;
  /** The second half of a split piece: its first paragraph is not the opening. */
  continued?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {body.split(/\n{2,}/).map((paragraph, i) => (
        <p
          key={i}
          className={cn(
            "text-pretty whitespace-pre-line",
            lead ? "article-lead" : "reading-type",
            !(lead && i === 0 && !continued) && "text-muted-foreground",
          )}
        >
          <InlineCode text={paragraph} />
        </p>
      ))}
    </div>
  );
}

function SectionHeading({ section: { heading, id, blocks } }: { section: ArticleSection }) {
  if (!heading) return null;
  const first = blocks[0];

  // A section that opens on a video or a diagram carries its fact or control up here.
  let aside: ReactNode = null;
  if (first?.kind === "video") {
    aside = (
      <span className="text-muted-foreground max-sm:text-primary font-mono text-[11px] leading-4 tabular-nums max-sm:order-first">
        {timecode(first.duration)} · Screencast
      </span>
    );
  } else if (first?.kind === "figure" && first.title) {
    aside = <FigureZoom src={first.src} alt={first.alt} title={first.title} />;
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="flex max-w-full flex-col gap-1">
        {heading.eyebrow ? (
          <span className="text-primary font-mono text-[11px] leading-4">{heading.eyebrow}</span>
        ) : null}
        <h2
          id={id ?? undefined}
          className="font-heading scroll-mt-24 text-lg leading-6 font-semibold tracking-tight text-balance sm:text-[22px] sm:leading-7"
        >
          <InlineCode text={heading.title} plain />
        </h2>
        {heading.description ? (
          <p className={cn("text-muted-foreground max-w-prose text-pretty", aside ? "article-small" : "reading-type")}>
            <InlineCode text={heading.description} />
          </p>
        ) : null}
      </div>
      {aside}
    </div>
  );
}
