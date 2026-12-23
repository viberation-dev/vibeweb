import type { OutlineEntry } from "./article-outline.ts";
import type { BlockOf, SharedBlock } from "./validation/blocks.ts";

/**
 * How a structured guide's flat block list becomes the article page.
 *
 * Alias-free imports: article-layout.test.ts runs under
 * `node --experimental-strip-types`.
 */

export type ArticleSection = {
  /** Null only for what comes before the first heading. */
  heading: BlockOf<"heading"> | null;
  id: string | null;
  blocks: SharedBlock[];
};

export type ArticleLink = BlockOf<"links">["links"][number];

/**
 * Splits a guide into its level-2 sections, and lifts a closing links block
 * out of the last one: at the end of a guide, links are "Related guides".
 *
 * `outline` is the whole outline in document order, so the nth heading block
 * takes the nth entry's id. Level-3 headings stay inside their section and
 * come back in `ids`.
 */
export function layoutArticle(blocks: SharedBlock[], outline: OutlineEntry[]) {
  const last = blocks.at(-1);
  const related: ArticleLink[] = last?.kind === "links" ? last.links : [];
  const body = related.length ? blocks.slice(0, -1) : blocks;

  const sections: ArticleSection[] = [];
  /** The anchor for each heading block. */
  const ids = new Map<SharedBlock, string>();
  let heading = 0;

  for (const block of body) {
    if (block.kind === "heading") {
      const id = outline[heading++]?.id;
      if (id) ids.set(block, id);
      if (block.level === 2) {
        sections.push({ heading: block, id: id ?? null, blocks: [] });
        continue;
      }
    }
    if (!sections.length) sections.push({ heading: null, id: null, blocks: [] });
    sections.at(-1)!.blocks.push(block);
  }
  return { sections, related, ids };
}

export type IncludedItem = {
  kind: "video" | "diagram" | "audit" | "prompts" | "install";
  label: string;
  detail: string;
  /** The section it sits in. */
  id: string;
};

/** "1:05" as "01:05", the way a player shows it. */
export function timecode(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
}

const count = (n: number) => `${n} ${n === 1 ? "prompt" : "prompts"}`;

/**
 * "Included in this guide": the things in it a reader can use, not read.
 *
 * Prompts and install steps are listed once each, however many blocks hold
 * them, linking to the first.
 */
export function includedMedia(sections: ArticleSection[]): IncludedItem[] {
  const items: IncludedItem[] = [];
  let prompts: IncludedItem | null = null;
  let promptCount = 0;

  for (const { id, blocks } of sections) {
    if (!id) continue;
    for (const block of blocks) {
      switch (block.kind) {
        case "video":
          items.push({ kind: "video", label: "Screencast", detail: timecode(block.duration), id });
          break;
        case "figure":
          if (block.title) items.push({ kind: "diagram", label: block.title, detail: "Zoomable", id });
          break;
        case "audit":
          items.push({ kind: "audit", label: block.label, detail: count(block.prompts.length), id });
          break;
        case "prompt":
          promptCount += block.prompts?.length ?? 1;
          if (!prompts) items.push((prompts = { kind: "prompts", label: "Prompts to copy", detail: "", id }));
          break;
        case "mcp_install":
        case "mcp_connect":
        case "skill_install":
          if (!items.some((item) => item.kind === "install")) {
            items.push({ kind: "install", label: "Install steps", detail: "Per tool", id });
          }
          break;
      }
    }
  }
  if (prompts) prompts.detail = count(promptCount);
  return items;
}

/** The audit builder's prompt, with the text its ticked boxes add. */
export function auditPrompt(
  { prompt, inserts = [] }: BlockOf<"audit">["prompts"][number],
  ticked: ReadonlySet<string>,
): string {
  return inserts.reduce(
    (text, { slot, when, body }) =>
      text.replaceAll(slot, () => (when.every((key) => ticked.has(key)) ? body : "")),
    prompt,
  );
}

/** What kind of page a related link opens, when it is not a guide we can look up. */
export function linkKind(href: string): string {
  if (!href.startsWith("/")) {
    try {
      return new URL(href).hostname.replace(/^www\./, "");
    } catch {
      return "Link";
    }
  }
  const section = href.split(/[/?#]/)[1];
  return (
    { tools: "Directory", skills: "Skills", walkthroughs: "Walkthrough", collections: "Collection", compare: "Comparison", blog: "Blog" }[
      section
    ] ?? "Guide"
  );
}
