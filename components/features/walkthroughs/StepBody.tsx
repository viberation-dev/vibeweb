import {
  IconAlertTriangle,
  IconBulb,
  IconChevronDown,
  IconFileText,
  IconFolder,
  IconInfoCircle,
} from "@tabler/icons-react";
import Link from "next/link";

import { PromptBlock } from "@/components/features/walkthroughs/PromptBlock";
import { PromptWorkbench } from "@/components/features/walkthroughs/PromptWorkbench";
import { WalkthroughBlockView } from "@/components/features/walkthroughs/WalkthroughBlocks";
import { cn } from "@/lib/utils";
import type { ChecklistState, WalkthroughBlock, WalkthroughStep } from "@/lib/validation/walkthrough";

type Props = {
  step: WalkthroughStep;
  blocks: WalkthroughBlock[];
  index: number;
  count: number;
  walkthroughSlug: string;
  checklistState: ChecklistState;
  canSave: boolean;
};

type PromptData = Extract<WalkthroughBlock, { kind: "prompt" }>;

type Kicker = { title: string; body: string };

type Section =
  | { kind: "card"; blocks: WalkthroughBlock[] }
  | { kind: "prompt"; block: PromptData; note?: { title: string; body: string }; followUp?: PromptData }
  | { kind: "callout"; block: Extract<WalkthroughBlock, { kind: "callout" }> };

/*
 * A text block that opens with a short title line ("How the spec folder
 * works", "After the AI answers") is a reference note: it folds shut under
 * that title so the step reads as intro, then prompt.
 */
function noteTitle(block: WalkthroughBlock): { title: string; body: string } | null {
  return block.kind === "text" ? splitTitle(block.body) : null;
}

/** Splits off a first paragraph that reads as a heading, if there is one. */
function splitTitle(text: string): { title: string; body: string } | null {
  const [first, ...rest] = text.split("\n\n");
  if (!rest.length || first.length > 48 || /[.!?]$/.test(first)) return null;
  return { title: first.replace(/:$/, ""), body: rest.join("\n\n") };
}

/*
 * The file a step produces, read from its checklist ("Saved the brief as
 * brief.md"). ponytail: label scan; add an `output` field to the step schema
 * if a step ever names a file its checklist does not.
 */
function outputFile(blocks: WalkthroughBlock[]): string | null {
  for (const block of blocks) {
    if (block.kind !== "checklist") continue;
    for (const task of block.tasks) {
      const match = task.label.match(/\b[\w-]+\.(?:md|html|json|txt|css|js)\b/);
      if (match) return match[0];
    }
  }
  return null;
}

const CALLOUT = {
  info: { label: "Note", icon: IconInfoCircle, tone: "border-primary/30 bg-primary/5 text-primary" },
  tip: { label: "Tip", icon: IconBulb, tone: "border-success/30 bg-success/10 text-success" },
  warning: {
    label: "Careful",
    icon: IconAlertTriangle,
    tone: "border-destructive/30 bg-destructive/5 text-destructive",
  },
} as const;

/**
 * One step's content, organised like the walkthrough reference: an overview
 * card (title, file chip, prose, folded notes and guide links side by side),
 * each prompt as its own workbench card, and callouts as tinted cards.
 * Authored order is kept; checklists are rendered in the sidebar instead.
 */
export function StepBody({ step, blocks, index, count, walkthroughSlug, checklistState, canSave }: Props) {
  /*
   * A callout that leads straight into a links block ("Never put a site live
   * before? Do Ship your first web project first." + the link) becomes one
   * guide card: its opening sentence is the card's kicker and the rest sits
   * under the first link, so none of the authored words are lost.
   */
  const kickers = new Map<WalkthroughBlock, Kicker>();
  const shown = blocks.filter((b) => b.kind !== "checklist");
  shown.forEach((block, i) => {
    const next = shown[i + 1];
    if (block.kind === "callout" && next?.kind === "links") {
      const title = block.body.match(/^[^.?!]*[.?!]/)?.[0] ?? block.body;
      kickers.set(next, { title, body: block.body.slice(title.length).trim() });
    }
  });

  const sections: Section[] = [];
  for (const block of shown) {
    if (block.kind === "callout" && shown[shown.indexOf(block) + 1]?.kind === "links") continue;
    if (block.kind === "prompt") {
      /*
       * A follow-up prompt joins the prompt before it as stage 2 of one
       * workbench, carrying the "After the AI answers" note between them.
       */
      const last = sections.at(-1);
      const prev = sections.at(-2);
      if (block.followUp && last?.kind === "prompt" && !last.followUp) {
        last.followUp = block;
        continue;
      }
      if (
        block.followUp &&
        last?.kind === "card" &&
        last.blocks.length > 0 &&
        noteTitle(last.blocks.at(-1)!) &&
        prev?.kind === "prompt" &&
        !prev.followUp
      ) {
        prev.note = noteTitle(last.blocks.pop()!)!;
        prev.followUp = block;
        if (!last.blocks.length) sections.pop();
        continue;
      }
      sections.push({ kind: "prompt", block });
    }
    else if (block.kind === "callout") sections.push({ kind: "callout", block });
    else {
      const last = sections.at(-1);
      if (last?.kind === "card") last.blocks.push(block);
      else sections.push({ kind: "card", blocks: [block] });
    }
  }
  // The first card carries the step header, so one must exist and lead.
  if (sections[0]?.kind !== "card") sections.unshift({ kind: "card", blocks: [] });

  const file = outputFile(step.blocks);
  const render = (block: WalkthroughBlock, key: string) => (
    <WalkthroughBlockView
      key={key}
      block={block}
      walkthroughSlug={walkthroughSlug}
      stepIndex={index}
      checklistState={checklistState}
      canSave={canSave}
    />
  );

  return sections.map((section, s) => {
    const key = `${step.key}-${s}`;
    if (section.kind === "prompt") {
      const prompt = (b: PromptData, embedded: boolean) => (
        <PromptBlock
          label={b.label}
          prompt={b.prompt}
          prompts={b.prompts}
          placeholders={b.placeholders}
          followUp={b.followUp}
          embedded={embedded}
        />
      );
      if (!section.followUp) return <div key={key}>{prompt(section.block, false)}</div>;
      return (
        <PromptWorkbench
          key={key}
          stages={[
            { label: "Initial prompt", content: prompt(section.block, true) },
            {
              label: "After the AI answers",
              content: (
                <>
                  {section.note ? (
                    <details className="group bg-muted/50 dark:bg-muted mx-4 mt-4 rounded-lg border p-3 sm:mx-6">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                        <span className="flex items-center gap-1.5">
                          <IconFolder aria-hidden className="text-primary size-4" />
                          {section.note.title}
                        </span>
                        <IconChevronDown aria-hidden className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="mt-3 border-t pt-3 text-sm leading-relaxed whitespace-pre-line">
                        {section.note.body}
                      </p>
                    </details>
                  ) : null}
                  {prompt(section.followUp, true)}
                </>
              ),
            },
          ]}
        />
      );
    }
    if (section.kind === "callout") {
      const c = CALLOUT[section.block.tone];
      // "After the AI answers" and the like head the card in place of "Tip".
      const titled = splitTitle(section.block.body);
      return (
        <aside key={key} className={cn("flex gap-3 rounded-xl border p-4 sm:px-6", c.tone)}>
          <c.icon aria-hidden className="mt-0.5 size-5 shrink-0" />
          <div className="flex min-w-0 flex-col gap-1 break-words">
            <p className="text-xs font-semibold tracking-wide uppercase">{titled?.title ?? c.label}</p>
            <p className="text-foreground text-sm leading-[21px] text-pretty whitespace-pre-line">{titled?.body ?? section.block.body}</p>
          </div>
        </aside>
      );
    }

    // Prose first; folded notes and guide links collect in one row at the end.
    const prose = section.blocks.filter((b) => !noteTitle(b) && b.kind !== "links");
    const side = section.blocks.filter((b) => noteTitle(b) || b.kind === "links");

    return (
      <article key={key} className="bg-card flex flex-col gap-4 rounded-xl border p-6 break-words">
        {s === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs font-medium">
                Step {index + 1} of {count}
              </span>
              <h2 className="font-heading text-2xl font-semibold">{step.title}</h2>
            </div>
            {file ? (
              <span className="bg-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs">
                <IconFileText aria-hidden className="text-primary size-3.5" />
                {file}
              </span>
            ) : null}
          </div>
        ) : null}
        {s === 0 && step.intro ? <p className="reading-type max-w-[68ch] leading-relaxed">{step.intro}</p> : null}

        {prose.length ? (
          <div className="reading-type flex flex-col gap-4">
            {prose.map((block, r) => (
              // Supporting prose reads quieter than the step's lead, as in the reference.
              // Only prose is held to a reading measure; code and tabs use the card.
              <div
                key={r}
                className={cn(
                  "min-w-0",
                  block.kind === "text" && "max-w-[68ch]",
                  (s > 0 || r > 0 || step.intro) && "text-muted-foreground",
                )}
              >
                {render(block, `${key}-${r}`)}
              </div>
            ))}
          </div>
        ) : null}
        {side.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {side.map((block, b) => (
              <SideItem key={b} block={block} kicker={kickers.get(block)} />
            ))}
          </div>
        ) : null}
      </article>
    );
  });
}

function SideItem({ block, kicker }: { block: WalkthroughBlock; kicker?: Kicker }) {
  const note = noteTitle(block);
  if (note) {
    return (
      <details className="group bg-muted/50 dark:bg-muted h-full rounded-lg border p-4 sm:col-span-1 open:sm:col-span-2">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-1.5">
            <IconFolder aria-hidden className="text-primary size-4" />
            {note.title}
          </span>
          <IconChevronDown aria-hidden className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-3 border-t pt-3 text-sm leading-relaxed whitespace-pre-line">{note.body}</p>
      </details>
    );
  }
  if (block.kind !== "links") return null;
  return (
    // `contents`: each link is its own cell in the row of notes and guides.
    <div className="contents">
      {block.links.map((link, i) => {
        const internal = link.href.startsWith("/");
        const lead = i === 0 ? kicker : undefined;
        const [kind, action] = link.href.startsWith("/walkthroughs/")
          ? ["Walkthrough", "Guide"]
          : link.href.startsWith("/tools")
            ? ["Directory", "View"]
            : internal
              ? ["Related guide", "Guide"]
              : ["Website", "Open"];
        const body = (
          <>
            <span className="flex min-w-0 flex-col">
              <span className="text-primary text-xs font-medium">
                {lead?.title ?? kind}
              </span>
              <span className="text-sm">{link.label}</span>
              {lead?.body ? (
                <span className="text-muted-foreground mt-1 text-[13px] leading-[18px]">{lead.body}</span>
              ) : null}
            </span>
            <span className="bg-card text-primary shrink-0 rounded-full border px-3 py-1 text-xs font-medium">
              {action}
            </span>
          </>
        );
        const cls =
          "border-primary/30 bg-primary/5 hover:border-primary flex h-full items-center justify-between gap-3 rounded-lg border p-4 transition-colors";
        return internal ? (
          <Link key={link.href} href={link.href} className={cls}>
            {body}
          </Link>
        ) : (
          <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
            {body}
          </a>
        );
      })}
    </div>
  );
}
